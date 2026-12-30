from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=browser.new_page(viewport={'width':360,'height':800})
    t.set_default_timeout(5000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/'
    t.goto(url+('&' if '?' in url else '?')+'lesson=1-1-1-2&goal=80')
    t.click("#taskPersonal")
    t.click('#steps button:nth-child(4)')
    t.click('.stagePractice .q:visible .opt')
    t.click('.pager button:last-child')
    prompt=t.inner_text('.stagePractice .q:visible p b')
    points=t.evaluate("localStorage['mapal-progress']")
    t.reload()
    t.click('#inbox button:first-of-type')
    assert t.inner_text('.stagePractice .q:visible p b')==prompt
    assert '80%' in t.inner_text('.taskGoal')
    assert points==t.evaluate("localStorage['mapal-progress']")
    t.click('.pager button:first-child')
    assert 'שמורה' in t.inner_text('.stagePractice .q:visible .feedback')
    t.click('#back')
    t.click('#continueLesson')
    assert t.locator('.stagePractice .q[data-done]').count()==1
    t.click('#back')
    t.on('dialog',lambda d:d.accept())
    t.click('#inbox button:text("תרגול מחדש")')
    assert t.locator(".stagePractice .q[data-done]").count()==0
    t.click("#back")
    t.click('#inbox button:text("הסרה")')
    t.reload()
    assert t.is_hidden('#inbox')
    assert not errors,errors
    print('Resume, saved answer, score and removal OK')
