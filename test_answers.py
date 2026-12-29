import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':360,'height':800})
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(6500)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
    page.click('#begin')
    page.select_option('#year','1')
    page.select_option('#courses',label='חשבון')
    page.locator('#skills button',has_text='חיבור וחיסור').first.click()
    page.evaluate("document.querySelectorAll('.diagQ').forEach(q=>q.querySelector('.opt').click())")
    assert page.locator('.probe > details > .answerGuide').count()==6
    assert page.is_visible('.probe > details > .answerGuide > summary')
    page.locator('.probe > details > .answerGuide > summary').first.click()
    guide=page.locator('.probe .answerGuide[open]')
    assert 10 < len(guide.locator(':scope > div').inner_text()) < 100
    assert not page.locator('.explainBtn').count()
    page.click('#steps button:nth-child(4)')
    seen=set()
    def check_round(selector):
        items=page.locator(selector+' .q p b').all_text_contents()
        assert len(items)==len(set(items))==5 and not seen.intersection(items),items
        seen.update(items)
    for i in range(3):
        check_round('.stagePractice')
        q=page.locator('.stagePractice .q:visible').first
        q.locator('.opt').first.click()
        before=page.evaluate('state.answered')
        q.locator('.answerGuide > summary').click()
        assert q.locator('.correct').inner_text() in q.locator('.answerGuide').inner_text()
        assert page.evaluate('state.answered')==before
        if i<2:
            page.locator('[data-more=practice]').first.click()
    page.click('#steps button:nth-child(5)')
    page.click('#startExam')
    check_round('#examBox')
    page.locator('#examBox .opt').first.click()
    page.click('#finishExam')
    assert page.locator('#examBox .answerGuide').count()==5
    page.locator('#examBox .answerGuide > summary').last.click()
    assert page.locator('#examBox .answerGuide[open]').is_visible()
    assert not errors,errors
    print('Diagnostic, practice and exam explanations, unchanged score and 20 distinct prompts OK')
    browser.close()
