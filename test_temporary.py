import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width, blocked in [(320, True), (1280, False)]:
        page = browser.new_page(viewport=dict(width=width,height=800))
        page.set_default_timeout(6000)
        page.goto(url)
        page.evaluate("""localStorage.setItem('mapal-profile',JSON.stringify({grade:4,level:1}))""")
        if blocked:
            page.add_init_script("Storage.prototype.setItem=()=>{throw new DOMException('Blocked','SecurityError')}")
        page.reload()
        page.click('.infoNav [data-view=register]')
        assert page.is_visible('#profileContinue')
        page.select_option('#regGrade','12')
        page.select_option('#regLevel','3')
        assert not page.is_visible('#profileContinue')
        assert 'עדיין לא נשמרה' in page.inner_text('#regStatus')
        assert page.evaluate("document.documentElement.scrollWidth") <= width
        page.focus('#regSubmit')
        page.keyboard.press('Enter')
        if blocked:
            assert page.locator('#temporaryStudy:focus').count()
            assert 'regStatus' in page.get_attribute('#temporaryStudy','aria-describedby')
            assert not page.is_visible('#profileContinue')
            assert 'חסומה' in page.inner_text('#regStatus')
            page.keyboard.press('Enter')
        else:
            assert page.locator('#profileContinue:focus').count()
            page.select_option('#regGrade','4')
            page.click('#temporaryStudy')
        page.wait_for_selector('#guestNotice')
        assert page.url.endswith('?guest=1#learn')
        assert page.input_value('#year')==('12' if blocked else '4')
        assert page.input_value('#difficulty')=='3'
        assert page.evaluate("JSON.parse(localStorage.getItem('mapal-profile'))")==(dict(grade=4,level=1) if blocked else dict(grade=12,level=3))
        page.reload()
        assert page.input_value('#year')=='0'
        print(width,'OK')
