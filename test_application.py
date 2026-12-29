from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page(viewport={'width':375,'height':850})
    t.set_default_timeout(5000)
    t.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
    t.click('#begin')
    errors=[]
    t.on('pageerror',lambda err:errors.append(str(err)))
    for grade,level in [(1,1),(7,2),(12,3)]:
        t.select_option('#year',str(grade))
        t.select_option('#courses','0')
        t.select_option('#difficulty',str(level))
        t.click('#skills button:first-child')
        t.click('#steps button:nth-child(3)')
        t.fill('.application textarea','ניסיון לבדיקה עצמית')
        t.locator('.application > details > summary').last.click()
        assert t.locator('.application details[open] p').is_visible()
        assert t.evaluate('state.answered')==0
        assert t.evaluate('document.body.scrollWidth')==375
        t.click('#back')
    assert not errors,errors
    print('Application cards OK')
