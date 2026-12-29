import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':360,'height':800})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(7000)
    p.goto(url)
    p.evaluate("localStorage['mapal-progress']=JSON.stringify({points:20,correct:2,answered:2})")
    p.goto(url+('&' if '?' in url else '?')+'lesson=6-1-2-3#learn')
    p.click('#steps button:nth-child(4)')
    p.evaluate("""()=>[...document.querySelectorAll('.stagePractice .q')].slice(0,6).forEach((q,i)=>{
     const opt=[...q.querySelectorAll('.opt')].find(o=>(o.dataset.a===o.dataset.oi)===(i===0||i>=3));
     opt.click();opt.click()
    })""")
    assert p.evaluate('state.points')==60,errors
    p.click('#steps button:nth-child(5)')
    p.click('#startExam')
    assert p.locator('#examBox .stuckBtn').count()==0
    p.evaluate("document.querySelector('#examBox .opt').click()")
    assert p.evaluate('state.growth.length')==2
    p.reload()
    p.click('#more')
    p.click('[data-view=progress]')
    p.select_option('#growthTopic','1')
    assert '40 נקודות' in p.inner_text('#growthScore')
    assert 'שיפור' in p.inner_text('#growthBody') and 'עכשיו 3' in p.inner_text('#growthBody')
    assert p.evaluate('document.body.scrollWidth')==360
    for role,word in [('parent','הילד'),('teacher','משימת')]:
        p.select_option('#growthRole',role)
        assert word in p.inner_text('#growthBody')
    p.click('#growthTask')
    assert p.is_visible('#taskBuilder') and p.input_value('#tGrade')=='6'
    assert p.input_value('#tTopic')=='2' and p.input_value('#tLevel')=='3'
    p.click('[data-growth=teacher]')
    assert p.input_value('#growthRole')=='teacher'
    with p.expect_download() as download:
        p.click('#growthDownload')
    text=download.value.path().read_text(encoding='utf-8-sig')
    assert '40 נקודות' in text and 'משימת' in text and 'מבחן' not in text
    p.click('#growthNext')
    p.wait_for_selector('.diagQ:visible')
    assert p.evaluate('sel.grade===6&&sel.topic===2')
    p.goto(url.split('?')[0]+'?guest=1#learn')
    assert p.evaluate('state.points===0 && !state.growth.length')
    assert not errors,errors
    print('Points, trend, separate exam, roles, report, practice and guest OK')
