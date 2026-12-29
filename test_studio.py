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
  assert t.locator('#skills button').count()==0
  t.click('#gradeChoices button:first-child')
  assert not t.locator('#skills button').count()
  t.click('#courses button:first-child')
  t.click('#skills button:first-child')
  t.click('.diagSkip')
  t.click('#schoolPanel .action')
  t.click('#schoolPanel .action')
  assert t.locator('.stagePractice .q').count()>=5
  t.locator('.stagePractice .q:visible').evaluate('q=>[...q.querySelectorAll(".opt")].find(b=>b.dataset.oi!==b.dataset.a).click()')
  t.click('.reflection summary')
  t.fill('.reflection textarea','בדיקה')
  assert t.locator('.stagePractice .q[data-done]').count()==1
  t.click('.pager button:last-child')
  t.click('#goExam')
  t.click('#back')
  t.reload()
  assert t.is_visible("#gradeChoices") and t.is_visible("#continueLesson")
  assert "קריאה והבנת הנקרא" not in t.inner_text("#studio")
  assert t.locator("#courses button").count()==0
  t.select_option('#year','12')
  assert not t.locator('#skills button').count()
  t.click('#courses button:first-child')
  assert not errors,errors
  assert t.evaluate('document.body.scrollWidth')==w
  print(w,t.locator('#skills button').count(), t.evaluate('document.body.scrollWidth'))
