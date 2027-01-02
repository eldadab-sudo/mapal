from contextlib import closing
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
    @patch('billing.views.lookup_order')
    def test_verified_void_only(self, lookup, charge):
        from django.utils import timezone
        owner=get_user_model().objects.create_user('voidbuyer')
        self.client.force_login(owner)
        order=TrialOrder.objects.create(user=owner, order='VOID1', plan='day', price=29,
                                        capture_requested_at=timezone.now())
        unit={'amount':{'currency_code':'ILS','value':'29.00'},'payee':{'merchant_id':'SELLER'}}
        result={'purchase_units':[unit], 'status':'VOIDED', 'id':'VOID1'}
        url='/orders/check/'
        for invalid in [dict(result,id='OTHER'),dict(result,status='PENDING'),
                        *[dict(result,purchase_units=[dict(unit,**override)]) for override in (
                            {'payee':{'merchant_id':'OTHER'}},{'amount':{'currency_code':'USD','value':'29.00'}},
                            {'payments':{'captures':[{'status':'PENDING'}]}})]]:
            lookup.return_value=invalid
            self.assertEqual(self.client.post(url,{'order':'VOID1'}).status_code,503)
            self.assertContains(self.client.get('/'),'pendingOrders')
        lookup.return_value=result
        self.assertContains(self.client.post(url,{'order':'VOID1'}),'ההזמנה בוטלה')
        self.assertNotContains(self.client.get('/'),'pendingOrders')
        lookup.reset_mock()
        for action in ('lookup','capture'):
            self.assertNotContains(self.client.post('/confirm/?token=VOID1',{'action':action}),'<button')
        lookup.assert_not_called()
        charge.assert_not_called()
        order.refresh_from_db()
        self.assertIsNone(order.paid_at)
        self.assertIsNone(order.capture)

    @patch('billing.views.call')
    @patch('billing.views.lookup_order')
    def test_pending_orders_are_private_and_never_capture(self, lookup, charge):
        from django.utils import timezone
        owner = get_user_model().objects.create_user('pendingbuyer')
        other = get_user_model().objects.create_user('outsider')
        self.client.force_login(owner)
        for token, user, live in [('OWN',owner,False), ('OTHER',other,False), ('LIVE',owner,True),
                                  ('UNSENT',owner,False)]:
            TrialOrder.objects.create(user=user, order=token, plan='day', price=29, live=live,
                capture_requested_at=None if token=='UNSENT' else timezone.now())
        response = self.client.get('/')
        self.assertEqual([o.order for o in response.context['pending']], ['OWN'])
        lookup.assert_not_called()
        url = '/orders/check/'
        self.assertEqual(self.client.get(url).status_code,405)
        for token in ('OTHER','LIVE','UNSENT'):
            self.assertEqual(self.client.post(url,{'order':token}).status_code,404)
        lookup.assert_not_called()
        lookup.return_value = {'status':'PENDING'}
        self.assertEqual(self.client.post(url,{'order':'OWN','action':'capture'}).status_code,503)
        lookup.assert_called_once_with('OWN')
        charge.assert_not_called()

    @patch('billing.views.call')
    @patch('billing.views.access_token', return_value='test')
    @patch('billing.views.requests.get')
    def test_read_only_recovery(self, get, token, charge):
        owner = get_user_model().objects.create_user('owner')
        self.client.force_login(owner)
        order = TrialOrder.objects.create(user=owner, plan='day', price=29, order='ABC')
        url = '/confirm/?token=ABC'
        data = {'action':'lookup','order':'ABC'}
        other = Client()
        other.force_login(get_user_model().objects.create_user('another'))
        self.assertEqual(other.post(url,data).status_code,404)
        self.assertEqual(self.client.post(url,{'action':'unknown'}).status_code,400)
        get.assert_not_called()
        get.return_value.status_code = 200
        payment = {'id':'PAID','status':'COMPLETED','amount':{'currency_code':'ILS','value':'1.00'}}
        unit = {'payee':{'merchant_id':'SELLER'},'payments':{'captures':[payment]}}
        get.return_value.json.return_value = {'id':'ABC','status':'COMPLETED','purchase_units':[unit]}
        self.assertEqual(self.client.post(url,data).status_code,503)
        order.refresh_from_db()
        self.assertIsNone(order.capture)
        payment['amount']['value']='29.00'
        for _ in range(2):
            self.assertContains(self.client.post(url,data),'מנוי הבדיקה עודכן')
        order.refresh_from_db()
        self.assertEqual(order.capture,'PAID')
        self.assertEqual(get.call_count,2)
        self.assertTrue(get.call_args.args[0].endswith('/orders/ABC'))
        charge.assert_not_called()

    @patch('billing.views.call')
    @patch('billing.views.lookup_order')
    def test_checkout(self,lookup,call):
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
        capture={'action':'capture','order':'ORDER'}
        check={'action':'lookup','order':'ORDER'}
        self.assertEqual(self.client.post(url).status_code,400)
        self.assertEqual(self.client.post(url,{'action':['lookup','capture']}).status_code,400)
        self.assertEqual(call.call_count,1)
        self.assertEqual(self.client.post(url,capture).status_code,503)
        self.assertNotContains(self.client.post(url,capture),'value="capture"')
        self.assertNotContains(self.client.get(url),'value="capture"')
        self.assertEqual(call.call_count,2)
        lookup.assert_not_called()
        lookup.return_value=call.return_value
        payment['amount']['value']='29.00'
        unit['payee']['merchant_id']='OTHER'
        self.assertEqual(self.client.post(url,check).status_code,503)
        self.assertIsNone(TrialOrder.objects.get().capture)
        unit['payee']['merchant_id']='SELLER'
        self.assertEqual(self.client.post(url,check).status_code,200)
        self.assertEqual(TrialOrder.objects.get().capture,'TEST')
        self.client.post(url,capture)
        self.assertEqual(call.call_count,2)
        self.assertEqual(lookup.call_count,2)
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

@override_settings(LIVE=True, PAYPAL_ID="test", PAYPAL_SECRET="test",
                   PAYPAL_SELLER="SELLER", TERMS_URL="https://example.org/terms")
class LiveIsolation(TestCase):
    @patch('billing.views.call')
    def test_live(self, provider):
        from django.utils import timezone as clock
        from billing.views import api
        self.assertEqual(api(), "https://api-m.paypal.com")
        owner=get_user_model().objects.create_user('parent')
        self.client.force_login(owner)
        TrialOrder.objects.create(order="OLD",capture="TRIAL",price="29.00",
            paid_at=clock.now(),user=owner,plan='day')
        self.assertRedirects(self.client.get('/learn/'),'/')
        self.assertEqual(self.client.get('/confirm/?token=OLD').status_code,404)
        data={'plan':'day','terms':'accepted'}
        with override_settings(TERMS_URL=""):
            self.assertEqual(self.client.post('/checkout/',data).status_code,404)
        self.assertEqual(self.client.post('/checkout/',{'plan':'day'}).status_code,400)
        provider.assert_not_called()
        link='https://www.paypal.com/checkoutnow?token=NEW'
        provider.return_value={'id':'NEW','links':[{'rel':'payer-action','href':link}]}
        self.assertEqual(self.client.post('/checkout/',data).url,link)
        url='/confirm/?token=NEW'
        self.assertContains(self.client.get(url),'אישור חיוב')
        self.assertEqual(self.client.post(url,{'order':'OLD','action':'capture'}).status_code,400)
        payment={'status':'COMPLETED','id':'PAY','amount':{'currency_code':'ILS','value':'29.00'}}
        unit={'payee':{'merchant_id':'SELLER'},'payments':{'captures':[payment]}}
        provider.return_value={'status':'COMPLETED','id':'NEW','purchase_units':[unit]}
        for _ in range(2):
            self.assertContains(self.client.post(url,{'order':'NEW','action':'capture'}),'המנוי עודכן')
        self.assertEqual(provider.call_count,2)
        self.assertContains(self.client.get('/'),'כניסה ללמידה')
        for path in ['/learn/','/learn/studio.js']:
            response = self.client.get(path)
            with closing(response):
                self.assertEqual(response.status_code,200)
                self.assertIn('no-store',response['Cache-Control'])
        self.assertEqual(self.client.get('/learn/settings.py').status_code,404)
        TrialOrder.objects.filter(live=True).update(paid_at=clock.now()-timedelta(days=2))
        self.assertRedirects(self.client.get('/learn/'),'/')

    @patch("billing.management.commands.check_refund.access_token", return_value="dummy")
    @patch("billing.management.commands.check_refund.requests.get")
    def test_refund(self, lookup, token):
        from django.core.management import call_command, CommandError
        from django.utils import timezone as clock
        owner=get_user_model().objects.create_user("refundtest")
        self.client.force_login(owner)
        order=TrialOrder.objects.create(live=True,user=owner,order="PAY1",capture="CAP1",
            price="29.00",plan="day",paid_at=clock.now())
        def verify():
            call_command("check_refund",order.order)
        with override_settings(LIVE=False), self.assertRaises(CommandError):
            verify()
        lookup.assert_not_called()
        capture={"id":"CAP1","status":"PARTIALLY_REFUNDED",
                 "amount":{"currency_code":"ILS","value":"29.00"}}
        unit={"payee":{"merchant_id":"SELLER"},"payments":{"captures":[capture]}}
        lookup.return_value.status_code=200
        lookup.return_value.json.return_value={"id":"PAY1","purchase_units":[unit]}
        verify()
        capture["status"]="REFUNDED"
        unit["payee"]["merchant_id"]="WRONG"
        with self.assertRaises(CommandError):
            verify()
        self.assertContains(self.client.get("/"),"כניסה ללמידה")
        unit["payee"]["merchant_id"]="SELLER"
        verify()
        verify()
        self.assertEqual(lookup.call_count,3)
        self.assertRedirects(self.client.get("/learn/"),"/")
        self.assertContains(self.client.get("/confirm/?token=PAY1"),"החזר מלא")


class RecoveryTests(TestCase):
    def test_rotation_reset_and_replay(self):
        from billing.models import RecoveryCode
        password = secrets.token_urlsafe(24)
        user = get_user_model().objects.create_user("demo", password=password)
        self.client.force_login(user)
        def issue():
            response = self.client.post("/recovery-code/", {"password":password})
            self.assertIn("no-store", response["Cache-Control"])
            return response.context["code"]
        self.client.post("/recovery-code/", {"password":"wrong"})
        self.assertFalse(RecoveryCode.objects.exists())
        old, current = issue(), issue()
        self.assertNotEqual(current, RecoveryCode.objects.get().digest)
        guest = Client()
        def reset(code, value):
            return guest.post("/recover/", {"code":code, "new_password1":value,
                                            "new_password2":value})
        new = secrets.token_urlsafe(24)
        self.assertEqual(reset(old,new).status_code,200)
        self.assertEqual(reset(current,"123").status_code,200)
        self.assertEqual(reset(current,new).status_code,302)
        self.assertEqual(reset(current,password).status_code,200)
        self.assertEqual(self.client.get("/").status_code,302)
        self.assertFalse(RecoveryCode.objects.exists())
        self.assertRedirects(guest.post("/login/",dict(username="demo",password=new)),"/")
