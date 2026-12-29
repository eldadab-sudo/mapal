from playwright.sync_api import sync_playwright
import sys

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    sender = browser.new_page(permissions=['clipboard-read','clipboard-write'])
    sender.set_default_timeout(5000)
    sender.goto(url)
    sender.click('#begin')
    sender.select_option('#year','5')
    sender.select_option('#courses','0')
    sender.select_option('#difficulty','3')
    sender.click('#skills button:nth-child(2)')
    sender.click('#copyLesson')
    sender.wait_for_function("document.querySelector('#copyStatus').textContent.includes('הועתק')")
    link = sender.evaluate('navigator.clipboard.readText()')
    assert link.endswith('?lesson=5-0-1-3'),link
    student = browser.new_page(viewport={'width':390,'height':844})
    student.set_default_timeout(5000)
    student.goto(link)
    student.wait_for_selector('.diagQ')
    assert student.locator('#schoolPanel h3').first.inner_text()==sender.locator('#schoolPanel h3').first.inner_text()
    assert student.evaluate('sel.level')==3
    student.goto(url.split('?')[0]+'?lesson=99-0-0-2')
    student.wait_for_selector('#studio [role=alert]')
    student.click('#more')
    student.click('[data-view=pricing]')
    assert student.locator('#pricing input:not(#pupils)').count()==0
    assert student.is_visible('#pricing h3:text("מידע להורים")')
    student.click('#schoolInquiry')
    student.fill('#schoolName','בדיקת טיוטה')
    student.click('#schoolInquiry')
    assert not student.locator('#schoolJoin').count()
    student.click('#schoolInquiry')
    assert student.input_value('#schoolName')==''
    student.click('#pricing a[href="#contact"]')
    student.wait_for_selector('#schoolJoin',state='detached')
    student.evaluate("localStorage.setItem('other','ok');localStorage.setItem('mapal-progress','{}')")
    student.on('dialog',lambda d:d.accept())
    with student.expect_navigation():
        student.click('#erase')
    student.wait_for_selector('#studio')
    assert student.evaluate("localStorage.other==='ok' && !localStorage['mapal-progress'] && !localStorage['mapal-route']")
    print('Lesson sharing, invalid link, parent page and local reset OK')
