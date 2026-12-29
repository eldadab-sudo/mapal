import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(360,740),(1280,720)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
        page.click('#begin')
        page.select_option('#year','3')
        page.select_option('#courses',label='חשבון')
        page.select_option('#difficulty','3')
        page.locator('#skills button',has_text='בעיות מילוליות').first.click()
        page.click('#steps button:nth-child(4)')
        page.wait_for_timeout(500)
        practice=page.locator('.stagePractice')
        assert practice.locator('.q:visible').count()==1
        assert not practice.locator('.practiceTools[open]').count()
        assert practice.locator('.opts:visible').evaluate('el=>el.getBoundingClientRect().bottom <= innerHeight')
        assert page.evaluate('document.body.scrollWidth')==width
        prompts=practice.locator('.q p b').all_text_contents()
        assert len(prompts)==8 and all('כמה' in q for q in prompts)
        practice.locator('.q:visible .opt').first.click()
        assert practice.locator('progress').evaluate('e=>e.value')==1
        practice.locator('.answerGuide > summary').click()
        practice.locator('.pager button').last.click()
        assert practice.locator('.practiceTitle').inner_text()=='שאלה 2'
        assert not errors,errors
        print(width,'focus, progress and navigation OK')
        page.close()
