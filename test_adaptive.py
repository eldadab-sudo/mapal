import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 360, 'height': 800})
    page.set_default_timeout(5000)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
    page.click('#begin')
    mode = page.locator('#adaptiveMode')
    assert not mode.is_checked()
    for enabled, correct, cancel, expected in [
        (False, False, False, 2), (True, False, True, 2),
        (True, True, False, 3), (True, False, False, 1), (False, True, False, 2)
    ]:
        mode.set_checked(enabled)
        page.reload()
        if page.is_visible('#begin'):
            page.click('#begin')
        assert mode.is_checked() == enabled
        page.select_option('#year', '1')
        page.select_option('#courses', label='חשבון')
        page.select_option('#difficulty', '2')
        page.locator('#skills button', has_text='חיבור וחיסור').first.click()
        page.evaluate("""correct => document.querySelectorAll('.diagQ').forEach((q,i)=>{
          const answer=['6','8','10','5','7','9'][i];
          [...q.querySelectorAll('.opt')].find(b=>(b.textContent===answer)===correct).click()
        })""", correct)
        if cancel:
            page.click('.diagResult button')
        page.click('#steps button:nth-child(2)')
        assert page.evaluate('sel.level') == expected, page.inner_text('.taskGoal')
        page.click('#back')
    browser.close()
    print('Adaptive opt-in, persistence, override, both directions and opt-out OK')
