from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':375,'height':810})
    page.set_default_timeout(8000)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/?lesson=6-1-0-3#learn')
    page.click('#steps button:nth-child(4)')
    assert 'שברים' in page.inner_text('#schoolPanel h3')
    page.evaluate("""() => document.querySelectorAll('.stagePractice .q').forEach((q,i)=>{
      [...q.querySelectorAll('.opt')].find(o=>(o.dataset.a===o.dataset.oi)===(i%2===0)).click()
    })""")
    def check(selector):
        results=page.eval_on_selector_all(selector,"""qs=>qs.map(q=>[
        q.querySelector('p b').textContent,q.querySelector('.correct').textContent,
        q.querySelector('.answerGuide > div').textContent])""")
        assert results
        for prompt,right,why in results:
            import re
            assert right in why and all(v in why for v in re.findall(r'\d+',prompt)),(prompt,right,why)
        return len(results)
    count=check('.stagePractice .q')
    page.click('#steps button:nth-child(5)')
    page.click('#startExam')
    page.click('#finishExam')
    count+=check('#examBox .q')
    assert page.evaluate("""() => {
      const q={q:'Choose the correct word: We have lived here ___ 2020.',opts:['for','since'],a:1,why:'2020 היא שנת ההתחלה.'};
      return answerGuide(q).textContent.includes('We have lived here since 2020.');
    }""")
    print(count,'fraction solutions and English completion OK')
