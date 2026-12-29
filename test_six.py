from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in [360,1280]:
        p=b.new_page(viewport={'width':width,'height':800})
        p.set_default_timeout(7000)
        p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/?lesson=6-1-2-3#learn')
        p.wait_for_selector('.diagQ:visible')
        assert 'כיתה ו' in p.inner_text('.probe h4')
        assert 'דגימה' not in p.inner_text('.probe')
        assert p.is_hidden('#schoolPanel > .action')
        assert p.locator('.diagQ:visible .opts').evaluate('e=>e.getBoundingClientRect().bottom <= innerHeight')
        assert p.inner_text('#schoolPanel h3')=='בעיות מילוליות'
        for i in range(6):
            box=p.locator('.diagQ:visible')
            assert box.get_attribute('data-skill')==['שברים','מספרים עשרוניים','אחוזים'][i//2]
            assert len(set(box.locator('.opt').all_text_contents()))==3
            assert p.evaluate('document.body.scrollWidth')==width
            box.locator('.opt').first.click()
        assert p.locator('.probe > details > .answerGuide').count()==6
        assert p.evaluate('state.answered')==0
        p.click('#steps button:nth-child(4)')
        prompts=p.locator('.stagePractice .q p b').all_text_contents()
        assert len(prompts)==8 and any('20%' in q for q in prompts)
        print(width,'grade 6 probe and explanations OK')
        p.close()
