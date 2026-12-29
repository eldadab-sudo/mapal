from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':340,'height':820})
 t.set_default_timeout(5000)
 t.goto('http://127.0.0.1:8341/')
 t.select_option('#grade','1')
 t.select_option('#subject','0')
 t.select_option('#topic','0')
 t.click('form button')
 t.wait_for_selector('article')
 t.reload()
 assert t.get_attribute('article a','href').endswith('?guest=1&lesson=1-0-0-2&goal=80')
 assert t.evaluate('document.documentElement.scrollWidth')==340
 t.on('dialog',lambda x:x.accept())
 t.click('article button:last-child')
 t.wait_for_selector('article',state='detached')
 print('Browser OK')
