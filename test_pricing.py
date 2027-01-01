import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [320, 1280]:
        page = browser.new_page(viewport={'width':width,'height':850})
        page.set_default_timeout(5000)
        page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
        page.click("#more")
        page.click('[data-view=pricing]')
        assert page.locator('.rates strong').all_text_contents()[:3]==['29 ₪','99 ₪','699 ₪']
        page.click("#schoolInquiry")
        assert page.is_visible('.schoolSubPanel')
        assert page.locator('#pupils,.schoolRates').count()==0
        assert page.locator('.schoolSubPanel input,.schoolSubPanel select').count() == 3
        count=page.locator('#schoolStudents')
        for value in ['', '0', '-1', '2.5','1e3']:
            count.fill(value)
            count.press('Enter')
            assert count.get_attribute('aria-invalid')=='true'
            assert page.locator('#schoolStudents:focus').count()
            assert not page.locator('#schoolPreview a[href]').count()
        count.fill('300')
        count.press('Enter')
        assert page.locator('#schoolPreview h4:focus').count()
        assert '300' in page.inner_text('#schoolPreview p:first-of-type')
        assert page.locator('#schoolPreview a[href]').count()==2
        page.fill('#schoolName','בדיקה & <בית>')
        assert not page.locator('#schoolPreview a[href]').count()
        page.click('#schoolJoin button[type=submit]')
        assert 'בדיקה & <בית>' in page.inner_text('#schoolPreview')
        assert '%26' in page.get_attribute('#schoolMail','href')
        assert page.evaluate('document.body.scrollWidth')==width
        print(width,'OK')
