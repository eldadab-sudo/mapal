from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [390,1280]:
  t=b.new_page(viewport={'width':w,'height':900})
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.set_default_timeout(8000)
  t.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/',wait_until='domcontentloaded')
  t.click('#suggest button')
  t.click('.diagSkip')
  t.click('#schoolPanel .action')
  t.click('#schoolPanel .action')
  t.click('.stagePractice .q:visible .opt')
  t.click('.pager button:last-child')
  t.click('#goExam')
  t.click('#back')
  t.select_option('#year','12')
  assert not errors,errors
  assert t.evaluate('document.body.scrollWidth')==w
  print(w,t.locator('#skills button').count(), t.evaluate('document.body.scrollWidth'))
