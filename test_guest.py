from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=browser.new_page(viewport={'width':320,'height':800})
    t.set_default_timeout(10000)
    url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/'
    errors=[]
    t.on('pageerror',lambda error:errors.append(str(error)))
    t.goto(url)
    t.evaluate("""()=>{
      localStorage['mapal-profile']=JSON.stringify({grade:6,level:3});
      localStorage['mapal-progress']=JSON.stringify({answered:7,correct:5});
      localStorage['mapal-route']=JSON.stringify({grade:6,subject:0,topic:0,level:3});
    }""")
    snapshot=lambda:t.evaluate('JSON.stringify({...localStorage})')
    original=snapshot()
    t.click('#guestEntry')
    t.wait_for_selector('#guestNotice')
    t.check('#adaptiveMode')
    assert t.input_value('#year')=='0' and t.is_hidden('#continueLesson')
    assert t.evaluate('document.body.scrollWidth')==320
    assert t.evaluate('state.answered')==0
    t.select_option('#year','1')
    t.select_option('#courses','0')
    t.click('#skills button:first-child')
    t.click('#steps button:nth-child(4)')
    t.locator('.stagePractice .q:visible .opt').first.click()
    assert t.evaluate('state.answered')==1
    t.click('#more')
    t.click('[data-view=progress]')
    dialogs, downloads = [], []
    t.on('download',lambda file: downloads.append(file))
    def decide(dialog):
        dialogs.append(dialog.message)
        if len(dialogs)==1:
            dialog.dismiss()
        else:
            dialog.accept()
    t.on('dialog',decide)
    t.click('#growthDownload')
    assert len(dialogs)==1 and 'יישאר' in dialogs[0] and not downloads
    with t.expect_download() as report:
        t.click('#growthDownload')
    assert len(dialogs)==2 and len(downloads)==1
    assert report.value.suggested_filename=='mapal-progress.txt'
    report.value.delete()
    t.remove_listener('dialog',decide)
    assert snapshot()==original
    t.reload()
    assert not t.is_checked('#adaptiveMode')
    assert t.is_visible('#guestNotice') and t.evaluate('state.answered')==0
    t.goto(url.split('?')[0]+'?guest=1&lesson=1-1-1-2&goal=80')
    assert t.is_visible('.taskGoal') and 'guest=1' in t.url
    assert snapshot()==original
    t.click('#endGuest')
    t.wait_for_selector('#guestEntry')
    assert snapshot()==original and t.evaluate('state.answered')==7
    assert not errors,errors
    print('Guest isolation, shared task, reset and exit OK')
