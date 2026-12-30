import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    def page(width):
        t=browser.new_page(viewport={'width':width,'height':900},permissions=['clipboard-read','clipboard-write'])
        t.set_default_timeout(5000)
        return t
    teacher=page(320)
    teacher.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
    teacher.click('[data-view=classroom]')
    teacher.select_option('#tSubject',label='חשבון')
    teacher.select_option('#tTopic',label='חיבור וחיסור')
    teacher.click('#taskBuilder button')
    teacher.reload()
    assert teacher.evaluate('document.body.scrollWidth')==320
    teacher.click('#taskList button:first-of-type')
    teacher.wait_for_selector('#taskList button:text("הועתק")')
    url=teacher.evaluate('navigator.clipboard.readText()')
    assert 'goal=80' in url
    student=page(390)
    student.add_init_script("localStorage.setItem('mapal-auto-level','true')")
    student.goto(url)
    student.click("#taskPersonal")
    assert '80%' in student.inner_text('.taskGoal')
    student.evaluate("""() => document.querySelectorAll('.diagQ').forEach(q=>{
      const options=q.querySelectorAll('.opt');
      const expected=['6','8','10','5','7','9'][Array.from(document.querySelectorAll('.diagQ')).indexOf(q)];
      Array.from(options).find(b=>b.textContent!==expected).click()
    })""")
    score=student.inner_text(".diagResult")
    assert "מעבר לרמה" in score
    student.locator(".skillRetry summary").first.click()
    student.locator(".skillRetry button").first.click()
    assert student.locator(".skillRetry [role=status]").first.inner_text()
    assert score==student.inner_text(".diagResult")
    student.click('.diagResult button')
    assert 'בסיסית' in student.inner_text('.taskGoal')
    student.click('#steps button:nth-child(4)')
    student.evaluate("""() => document.querySelectorAll('.stagePractice .opt').forEach(b=>{if(b.dataset.a===b.dataset.oi)b.click()})""")
    student.click('.coach button:last-child')
    student.wait_for_selector('.coach button:text("הועתק")')
    assert '5/5' in student.evaluate('navigator.clipboard.readText()')
    student.click('#back')
    assert student.locator('#inbox>div').count()==1
    student.goto(url)
    student.click("#taskPersonal")
    assert 'בסיסית' in student.inner_text('.taskGoal')
    assert student.locator('.stagePractice .q[data-done]').count()==5
    print('Teacher assignment, level adjustment and student summary OK')
