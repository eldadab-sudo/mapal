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
  t.click('#begin')
  banner=t.locator('#welcome').bounding_box()
  for field in ['#year', '#courses']:
   assert banner['y']+banner['height'] <= t.locator(field).bounding_box()['y']
  assert t.locator('#skills button').count()==0
  assert not t.locator('#gradeChoices').count()
  for grade in range(1,13):
   t.select_option('#year',str(grade))
   assert t.is_visible('#courses') and t.input_value('#courses')==''
   assert t.eval_on_selector('#courses','e=>Array.from(e.options).slice(1).map(o=>o.text)')==t.evaluate('(g)=>subjectsFor(g).map(s=>s.name)',grade)
   t.select_option('#courses','0')
   assert t.is_visible('#skills button:first-child')
  t.select_option('#year','1')
  t.click('#courses')
  t.keyboard.press('ArrowDown')
  t.keyboard.press('Enter')
  assert t.input_value('#courses')=='0'
  t.select_option('#courses','')
  assert not t.locator('#skills button').count()
  t.select_option('#courses','0')
  t.click('#skills button:first-child')
  t.click('.diagSkip')
  t.click('#schoolPanel .action')
  t.click('#schoolPanel .action')
  assert t.locator('.stagePractice .q').count()>=5
  t.click(".q:visible .practiceHint summary")
  assert t.inner_text(".q:visible .practiceHint p")
  t.locator('.stagePractice .q:visible').evaluate('q=>[...q.querySelectorAll(".opt")].find(b=>b.dataset.oi!==b.dataset.a).click()')
  t.click('.reflection summary')
  t.fill('.reflection textarea','בדיקה')
  assert t.locator('.stagePractice .q[data-done]').count()==1
  t.click('.pager button:last-child')
  t.click('#goExam')
  t.click('#back')
  t.reload()
  assert t.is_visible("#year") and t.is_visible("#continueLesson")
  assert "קריאה והבנת הנקרא" not in t.inner_text("#studio")
  assert t.is_visible("#courses")
  t.select_option("#courses",label="חשבון")
  for g in range(7,13):
   assert t.locator('#year option:not([hidden]):enabled').count()==13
   t.select_option('#year',str(g))
   assert t.inner_text('#course').startswith('מתמטיקה')
   assert t.is_visible('#skills button:first-child')
   t.select_option('#year','0')
   t.select_option('#courses',label='חשבון')
  t.select_option('#courses',label='פיזיקה')
  t.select_option('#year','1')
  assert t.is_visible('#gradeNotice') and t.input_value('#courses')==''
  t.select_option('#year','0')
  t.select_option('#courses',label='חשבון')
  t.select_option("#year","1")
  assert t.inner_text("#course")=="חשבון"
  assert t.is_visible("#pathSummary")
  t.select_option('#year','12')
  assert not t.locator('#skills button').count()
  t.select_option('#courses','0')
  assert not errors,errors
  assert t.evaluate('document.body.scrollWidth')==w
  print(w,t.locator('#skills button').count(), t.evaluate('document.body.scrollWidth'))
