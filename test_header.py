import sys
from playwright.sync_api import sync_playwright

def skip_to_content(page, section):
    before = page.url
    page.focus('.skip')
    page.keyboard.press('Enter')
    assert page.url == before, (before, page.url)
    assert page.locator('#'+section+':focus').count()==1
    page.keyboard.press('Tab')
    assert page.evaluate('(id)=>document.getElementById(id).contains(document.activeElement)',section)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [320, 390, 1280]:
        t=browser.new_page(viewport={'width':width,'height':850})
        t.set_default_timeout(4000)
        t.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
        assert t.locator('.appLogo small').is_visible()
        assert t.evaluate('document.body.scrollWidth') == width
        skip_to_content(t,'landing')
        t.click('#begin')
        skip_to_content(t,'start')
        t.focus("#more")
        t.keyboard.press("Enter")
        t.keyboard.press("Tab")
        assert t.evaluate("document.activeElement.dataset.view")=="progress"
        t.keyboard.press("Escape")
        assert t.evaluate("document.activeElement.id")=="more" and not t.is_visible("#navPanel")
        for view in ['progress','plan','reach','about','contact','pricing','register']:
            if view != "register": t.click("#more")
            t.focus(f'.infoNav [data-view={view}]')
            t.keyboard.press('Enter')
            assert not t.is_visible('#navPanel')
            assert t.locator(f'#{view} h2:focus').count()==1, (view,t.evaluate('document.activeElement.id'))
            assert t.locator('#'+view).is_visible()
        skip_to_content(t,'register')
        t.select_option('#regGrade','6')
        t.select_option('#regLevel','3')
        t.click('#regSubmit')
        t.click('#register a')
        t.reload()
        assert t.input_value('#year')=='6' and t.input_value('#difficulty')=='3'
        print(width,'OK')
