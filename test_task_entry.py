import sys
from playwright.sync_api import sync_playwright

url=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/').split('#')[0]
task=url+('&' if '?' in url else '?')+'lesson=1-1-1-2&goal=80'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':320,'height':720})
    p.set_default_timeout(8500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.evaluate("localStorage['mapal-progress']=JSON.stringify({points:40,answered:4,correct:4})")
    storage=lambda:p.evaluate('JSON.stringify({...localStorage})')
    original=storage()
    p.goto(task)
    assert p.is_visible('#taskEntry') and '80%' in p.inner_text('#taskInfo')
    assert p.evaluate("document.activeElement.id==='taskGuest' && taskEntry.scrollWidth<=taskEntry.clientWidth")
    assert storage()==original and p.is_hidden('#controls')
    p.keyboard.press('Escape')
    assert p.is_visible('#begin') and storage()==original
    p.goto(task)
    p.click('#taskGuest')
    p.wait_for_selector('#guestNotice')
    assert '80%' in p.inner_text('.taskGoal') and p.evaluate('state.points')==0
    p.click('#steps button:nth-child(4)')
    p.locator('.stagePractice .q:visible .opt').first.click()
    assert storage()==original
    p.goto(task)
    p.click('#taskPersonal')
    assert p.is_visible('.taskGoal') and p.evaluate('state.points')==40
    p.click('#steps button:nth-child(4)')
    p.locator('.stagePractice .q:visible .opt').first.click()
    before=storage()
    p.goto(task)
    assert p.is_visible('#taskEntry') and storage()==before
    p.click('#taskGuest')
    p.wait_for_selector('#guestNotice')
    assert p.locator('.stagePractice .q[data-done]').count()==0 and storage()==before
    p.goto(task.replace('goal=80','goal=77'))
    assert p.is_visible('#studio [role=alert]') and storage()==before
    assert not errors,errors
    blocked=browser.new_page()
    blocked.set_default_timeout(8500)
    blocked.add_init_script("Storage.prototype.setItem=()=>{throw new DOMException('Blocked','SecurityError')}")
    blocked.goto(task)
    blocked.click('#taskPersonal')
    assert 'חסומה' in blocked.inner_text('#taskMessage')
    blocked.click('#taskGuest')
    blocked.wait_for_selector('#guestNotice')
    assert '80%' in blocked.inner_text('.taskGoal')
    print('Task preview, cancellation, isolation, existing attempt, invalid goal and blocked storage OK')
