"""Privacy regression: an old lesson must not revive erased progress."""
import sys
from playwright.sync_api import sync_playwright

url=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/').split('#')[0]
join='&' if '?' in url else '?'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':810})
    context.set_default_timeout(9000)
    lesson=context.new_page()
    lesson.goto(url+join+'lesson=6-1-2-3#learn')
    lesson.click('#steps button:nth-child(4)')
    lesson.locator('.stagePractice .q:visible').evaluate('q=>[...q.querySelectorAll(".opt")].find(b=>b.dataset.a===b.dataset.oi).click()')
    assert lesson.evaluate('state.points')==10
    guest=context.new_page()
    guest.goto(url+join+'guest=1#learn')
    guest.select_option('#year','4')
    reset=context.new_page()
    reset.goto(url+'#contact')
    reset.evaluate("localStorage.other='keep'")
    reset.once('dialog',lambda d:d.accept())
    with reset.expect_navigation():
        reset.click('#erase')
    reset.wait_for_selector('#studio')
    lesson.bring_to_front()
    lesson.wait_for_selector('#studio',timeout=6000)
    assert lesson.evaluate('state.points===0 && state.growth.length===0')
    assert lesson.is_hidden('#continueLesson') and lesson.is_hidden('#controls')
    assert guest.input_value('#year')=='4'
    assert reset.evaluate("localStorage.other==='keep' && !localStorage['mapal-progress'] && !localStorage['mapal-route']")
    print('Erase resets other tabs, isolates guest and preserves unrelated storage')
    # Simulate a tab trying to save before the browser delivers its storage event.
    lesson.evaluate("""() => {
        localStorage.setItem('mapal-reset-count','2');
        learningStore.setItem('mapal-progress','stale');
    }""")
    assert guest.evaluate("localStorage.getItem('mapal-progress')===null")
    blocked=browser.new_page()
    blocked.set_default_timeout(7000)
    blocked.add_init_script("""Object.defineProperty(window,'localStorage',{
        get(){throw new DOMException('Blocked','SecurityError')}
    })""")
    blocked.goto(url+'#register')
    blocked.click('#regSubmit')
    assert 'חסומה' in blocked.inner_text('#regStatus')
    blocked.goto(url+join+'guest=1#learn')
    blocked.select_option('#year','6')
    assert blocked.is_visible('#guestNotice')
    print('Stale writes prevented and blocked storage handled')
