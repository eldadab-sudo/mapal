"""Browser flow with a simulated approval redirect. No provider network calls."""
import secrets
from unittest.mock import patch
from django.shortcuts import redirect
from django.contrib.auth import get_user_model
from django.test import LiveServerTestCase, override_settings
from playwright.sync_api import sync_playwright

@override_settings(STATIC_URL="/static/",PAYPAL_ID="test",PAYPAL_SECRET="test",PAYPAL_SELLER="test")
class CheckoutBrowser(LiveServerTestCase):
    host="127.0.0.1"
    @patch('billing.views.redirect')
    @patch('billing.views.call')
    @patch('billing.views.lookup_order')
    def test_order(self,lookup,provider,approval):
        import requests
        approval.return_value=redirect('/confirm/?token=ABC')
        password=secrets.token_urlsafe(18)
        get_user_model().objects.create_user("buyer",password=password)
        payment={"id":"capture1","status":"COMPLETED","amount":{"value":"99.00","currency_code":"ILS"}}
        provider.side_effect=[
            {"id":"ABC","links":[{"rel":"payer-action","href":"https://www.sandbox.paypal.com/checkoutnow?token=ABC"}]},
            requests.Timeout()]
        lookup.return_value={"id":"ABC","status":"COMPLETED","purchase_units":[
                {"payee":{"merchant_id":"test"},"payments":{"captures":[payment]}}]}
        from billing.models import TrialOrder
        from django.utils import timezone
        other=get_user_model().objects.create_user("second",password=password)
        TrialOrder.objects.create(user=other,order="second",plan="month",price=99,
                                  capture="second",paid_at=timezone.now())
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
            page=browser.new_context(viewport={"width":360,"height":800}).new_page()
            page.set_default_timeout(15000)
            page.goto(self.live_server_url+'/login/')
            self.assertIn("id_username",page.content(),page.inner_text("body")[:140])
            page.fill('#id_username','buyer')
            page.fill('#id_password',password)
            page.click('button')
            self.assertIn('name="plan"',page.content(),page.inner_text('body')[:160])
            page.select_option('[name=plan]','month')
            page.click('form[action="/checkout/"] button')
            approval.assert_called_once_with('https://www.sandbox.paypal.com/checkoutnow?token=ABC')
            page.wait_for_selector('button[value=capture]')
            stale=page.context.new_page()
            stale.goto(page.url)
            stale.wait_for_selector('button[value=capture]')
            page.click('button[value=capture]')
            page.wait_for_selector('[role=alert]')
            stale.click('button[value=capture]')
            stale.wait_for_selector('[role=alert]')
            stale.goto(self.live_server_url+'/confirm/?token=ABC')
            self.assertFalse(stale.locator('button[value=capture]').count())
            self.assertTrue(stale.is_visible('button[value=lookup]'))
            self.assertEqual(provider.call_count,2)
            stale.close()
            self.assertFalse(page.locator('button[value=capture]').count())
            self.assertEqual(page.evaluate('document.documentElement.scrollWidth'),360)
            page.goto(self.live_server_url+'/')
            self.assertEqual(page.locator('#pendingOrders form').count(),1)
            self.assertIn('99.00',page.inner_text('#pendingOrders'))
            self.assertEqual(page.evaluate('document.documentElement.scrollWidth'),360)
            page.focus('#pendingOrders button')
            page.keyboard.press('Enter')
            page.get_by_text("מנוי הבדיקה עודכן",exact=False).wait_for()
            page.reload()
            page.click('a[href="/"]')
            page.get_by_text('מנוי בדיקה פעיל',exact=True).wait_for()
            self.assertEqual(page.locator('#pendingOrders').count(),0)
            self.assertEqual(provider.call_count,2)
            lookup.assert_called_once_with("ABC")
            page.click("#enterLessons")
            page.wait_for_selector("#year", state="attached")
            page.click("#begin")
            page.wait_for_selector("#year")
            self.assertEqual(page.evaluate("document.documentElement.scrollWidth"),360)
            page.select_option("#year","6")
            session="**/lesson-session/"
            page.route(session,lambda route: route.abort())
            page.evaluate("new BroadcastChannel('mapal-session').postMessage('check')")
            page.wait_for_selector("#sessionRetry[open]")
            page.keyboard.press("Escape")
            self.assertFalse(page.is_visible("#year"))
            page.unroute(session)
            page.route(session,lambda route: route.fulfill(status=503))
            with page.expect_response(session):
                page.click("#sessionRetry button")
            page.wait_for_selector("#sessionRetry button:enabled")
            self.assertFalse(page.is_visible("#year"))
            page.unroute(session)
            page.click("#sessionRetry button")
            page.wait_for_selector("#year")
            self.assertEqual(page.input_value("#year"),"6")
            page.click("#more")
            page.click('#navPanel a[href="/"]')
            page.wait_for_selector("#enterLessons")
            page.goto(self.live_server_url+'/learn/')
            page.evaluate("learningStore.setItem('mapalPlanDone|demo','first')")
            page.route(session,lambda route: route.abort())
            page.evaluate("new BroadcastChannel('mapal-session').postMessage('check')")
            page.wait_for_selector("#sessionRetry[open]")
            page.unroute(session)
            lesson=page
            page=lesson.context.new_page()
            page.goto(self.live_server_url+'/')
            page.click('[action="/logout/"] button')
            lesson.wait_for_url("**/login/**",timeout=6000)
            self.assertEqual(lesson.locator("#year").count(),0)
            self.assertEqual(page.request.get(self.live_server_url+'/lesson-session/').status,403)
            lesson.close()
            for name in ("second","buyer"):
                page.fill('#id_username',name)
                page.fill('#id_password',password)
                page.click('button')
                page.click("#enterLessons")
                page.wait_for_selector("#year",state="attached")
                value=page.evaluate("learningStore.getItem('mapalPlanDone|demo')")
                self.assertEqual(value, None if name=="second" else "first")
                page.evaluate("learningStore.clearPlans()")
                page.goto(self.live_server_url+'/')
                page.click('[action="/logout/"] button')
            browser.close()

    @patch('billing.views.call')
    @patch('billing.views.lookup_order')
    def test_void(self, lookup, charge):
        from billing.models import TrialOrder
        from django.utils import timezone
        password = secrets.token_urlsafe(20)
        owner = get_user_model().objects.create_user("voidbuyer", password=password)
        TrialOrder.objects.create(user=owner, order="VOID1", plan="month", price=99,
                                  capture_requested_at=timezone.now())
        lookup.return_value = {"id":"VOID1", "status":"VOIDED", "purchase_units":[{
            "payee":{"merchant_id":"test"}, "amount":{"currency_code":"ILS","value":"99.00"}}]}
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
            page = browser.new_page(viewport={"width":320,"height":800})
            page.goto(self.live_server_url+'/login/')
            page.fill('#id_username','voidbuyer')
            page.fill('#id_password',password)
            page.click('button')
            page.press('#pendingOrders button','Enter')
            page.get_by_text('ההזמנה בוטלה',exact=False).wait_for()
            page.goto(self.live_server_url+'/confirm/?token=VOID1')
            self.assertIn('ההזמנה בוטלה',page.inner_text('body'))
            self.assertEqual(page.locator('button').count(),0)
            page.click('a[href="/"]')
            page.wait_for_selector('form[action="/logout/"]')
            self.assertEqual(page.locator('#pendingOrders,#enterLessons').count(),0)
            lookup.assert_called_once_with('VOID1')
            charge.assert_not_called()
            browser.close()
