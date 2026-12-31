import secrets
from django.test import TestCase, Client

class PortalTests(TestCase):
    def test_private_signup(self):
        from django.views.debug import SafeExceptionReporterFilter
        password = secrets.token_urlsafe(22)
        for alias in ("050-000-0000", "id_123456789", "alias１２３４５６７８９", "demo@example.invalid"):
            with self.subTest(alias=alias):
                response = self.client.post("/signup/", dict(
                    username=alias, password1=password, password2=password, adult="on"))
                self.assertEqual(response.status_code, 200)
                self.assertIn("username", response.context["form"].errors)
                self.assertFalse(get_user_model().objects.exists())
                fields = SafeExceptionReporterFilter().get_post_parameters(response.wsgi_request)
                for key in ("username", "password1", "password2"):
                    self.assertEqual(fields[key], SafeExceptionReporterFilter.cleansed_substitute)

    def test_signup(self):
        password = secrets.token_urlsafe(22)
        data = dict(username="demo", password1=password,password2=password)
        self.assertEqual(self.client.post("/signup/",data).status_code,200)
        self.assertEqual(self.client.get("/").status_code,302)
        data["adult"]="on"
        self.assertRedirects(self.client.post("/signup/",data),"/")
        self.assertContains(self.client.get("/"),"demo")
        self.assertEqual(Client().get("/").status_code,302)
        self.assertEqual(Client(enforce_csrf_checks=True).post("/signup/",data).status_code,403)
        self.assertEqual(self.client.get("/logout/").status_code,405)
        self.client.post("/logout/")
        self.assertEqual(self.client.get("/").status_code,302)
        self.assertEqual(self.client.post("/signup/",data).status_code,200)
        self.assertRedirects(self.client.post("/login/",dict(username="demo",password=password)),"/")

from django.test import override_settings
from django.contrib.auth import get_user_model
from unittest.mock import patch
from billing.models import TrialOrder

@override_settings(PAYPAL_ID='demo',PAYPAL_SECRET='demo',PAYPAL_SELLER='SELLER')
class CheckoutTests(TestCase):
    @patch('billing.views.call')
    def test_checkout(self,call):
        user=get_user_model().objects.create_user('adult')
        self.client.force_login(user)
        with override_settings(PAYPAL_SECRET=None):
            self.assertEqual(self.client.post('/checkout/',{'plan':'day'}).status_code,404)
        self.assertEqual(self.client.post('/checkout/',{'plan':'invalid'}).status_code,404)
        call.assert_not_called()
        link='https://www.sandbox.paypal.com/checkoutnow?token=ORDER'
        call.return_value={'id':'ORDER','links':[{'href':link,'rel':'payer-action'}]}
        self.assertEqual(self.client.post('/checkout/',{'plan':'day','price':'1'}).url,link)
        self.assertEqual(call.call_args.args[1]['purchase_units'][0]['amount']['value'],'29.00')
        url='/confirm/?token=ORDER'
        other=Client()
        other.force_login(get_user_model().objects.create_user('other'))
        self.assertEqual(other.post(url).status_code,404)
        self.assertEqual(self.client.get(url).status_code,200)
        self.assertEqual(call.call_count,1)
        payment={'status':'COMPLETED','id':'TEST','amount':{'currency_code':'ILS','value':'1.00'}}
        unit={'payee':{'merchant_id':'SELLER'},'payments':{'captures':[payment]}}
        call.return_value={'status':'COMPLETED','id':'ORDER','purchase_units':[unit]}
        self.assertEqual(self.client.post(url).status_code,503)
        payment['amount']['value']='29.00'
        unit['payee']['merchant_id']='OTHER'
        self.assertEqual(self.client.post(url).status_code,503)
        self.assertIsNone(TrialOrder.objects.get().capture)
        unit['payee']['merchant_id']='SELLER'
        self.assertEqual(self.client.post(url).status_code,200)
        self.assertEqual(TrialOrder.objects.get().capture,'TEST')
        self.client.post(url)
        self.assertEqual(call.call_count,4)
        self.assertContains(self.client.get('/'),'מנוי בדיקה פעיל')
        self.assertContains(other.get('/'),'אין מנוי בדיקה פעיל')

from datetime import datetime, timedelta, timezone
from billing.access import extend, sandbox_status

class PeriodTests(TestCase):
    def test_lengths(self):
        start=datetime(2024,1,31,15,tzinfo=timezone.utc)
        leap=start.replace(month=2,day=29)
        self.assertEqual(extend(start,'month'),leap)
        self.assertEqual(extend(leap,'year'),leap.replace(year=2025,day=28))
        self.assertEqual(extend(start,'day')-start,timedelta(hours=24))

    def test_extension_and_expiry(self):
        user=get_user_model().objects.create_user('buyer')
        start=datetime(2026,1,1,tzinfo=timezone.utc)
        def purchase(n,hour,captured=True):
            TrialOrder.objects.create(user=user,order=str(n),plan='day',price=29,
                capture=str(n) if captured else None,paid_at=start+timedelta(hours=hour))
        def status(hour):
            return sandbox_status(user,start+timedelta(hours=hour))
        purchase(1,0)
        purchase(2,3)
        purchase(3,4,False)
        purchase(4,55)
        self.assertTrue(status(47)['active'])
        self.assertFalse(status(48)['active'])
        self.assertEqual(status(56)['expires'],start+timedelta(hours=79))
