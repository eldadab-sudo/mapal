from datetime import date,timedelta
import sys
from playwright.sync_api import sync_playwright

url=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/?v=privacy').split('#')[0]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':360,'height':800})
    page.set_default_timeout(6500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def plan():
        page.click('#more')
        page.click('[data-view=plan]')
        page.fill('#planDate',str(date.today()+timedelta(days=21)))
        page.click('#makePlan')
        return page.locator('.planDone').first
    page.goto(url)
    plan().check()
    page.reload()
    assert plan().is_checked()
    snapshot=lambda:page.evaluate('JSON.stringify({...localStorage})')
    before=snapshot()
    page.goto(url+('&' if '?' in url else '?')+'guest=1#learn')
    box=plan()
    assert box.get_attribute('data-topic') in box.get_attribute('aria-label')
    assert 'מצב אורח' in page.inner_text('#planOut [role=status]')
    assert not box.is_checked(), 'Guest can see saved progress'
    box.check()
    assert snapshot()==before
    page.click('#makePlan')
    assert box.is_checked()
    box.uncheck()
    assert snapshot()==before
    box.check()
    page.reload()
    assert not plan().is_checked()
    page.goto(url)
    assert plan().is_checked()
    page.evaluate("""()=>{localStorage['mapalPlanDone|legacy']='{}';
      localStorage['mapalPlanDoneOther']='keep';localStorage['other']='ok'}""")
    page.click('#more')
    page.click('[data-view=contact]')
    page.once('dialog',lambda d:d.accept())
    with page.expect_navigation():
        page.click('#erase')
    page.wait_for_selector('#studio')
    assert page.evaluate("""()=>!Object.keys(localStorage).some(k=>k.startsWith('mapalPlanDone|'))
        && localStorage.other==='ok' && localStorage.mapalPlanDoneOther==='keep'""")
    assert not plan().is_checked()
    assert not errors,errors
    print('Plan persistence, guest isolation, reset and selective erasure OK')
