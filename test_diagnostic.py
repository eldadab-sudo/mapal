from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':375,'height':820})
 t.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
 t.click('#begin')
 result=t.evaluate("""()=>{
 let count=0,bad={},names=new Set();
 for(let grade=1;grade<=12;grade++)subjectsFor(grade).forEach((s,subject)=>{
 names.add(s.name);
 s.topics.forEach((topic,i)=>{
 for(let level=1;level<=3;level++){
 Object.assign(sel,{grade,subject,topic:i,level});
 const band=bandOf(grade),practice=lessonQuestions(s,band),probe=buildProbe(s,band,grade,i,practice);
 count++;
 if(probe.length!==6||new Set(probe.map(q=>q.q)).size!==6||new Set(probe.map(q=>q.skill)).size<2||
 probe.some(q=>!q.why?.trim()||!q.opts[q.a]||practice.some(x=>x.q===q.q))||sel.topic!==i||sel.level!==level)
 bad[grade+' '+s.name]=[topic,probe.length]
 }
 })
 });return [count,names.size,bad]
 }""")
 print(result)
 assert not result[-1]
 t.evaluate("""()=>{
 Object.assign(sel,{grade:1,subject:0,topic:0,level:2});
 Object.keys(chosen).forEach(k=>chosen[k]=true);renderLesson(false);
 }""")
 assert t.locator('.passage').is_visible()
 for i in range(6):
  assert t.locator('.diagQ:visible').count()==1
  assert not t.locator('.diagResult button').count()
  t.locator('.diagQ:visible button').first.click()
 assert t.locator('.probe details:not(.skillRetry) p').count()==6
 assert t.locator('.probe .diagResult').inner_text().find('מתוך 6')>=0
 assert t.evaluate('state.answered')==0
 assert t.evaluate('document.body.scrollWidth')==375
 print('Reading probe and score isolation OK')
 for grade,name,lang in [(7,'ערבית או צרפתית','צרפתית'),(10,'רוסית וספרדית','ספרדית'),(11,'ערבית וצרפתית','צרפתית')]:
  t.evaluate("""([grade,name])=>{
   Object.assign(sel,{grade,subject:subjectsFor(grade).findIndex(c=>c.name===name),topic:0,level:2});
   renderLesson(false);
  }""",[grade,name])
  t.select_option('.probe select',label=lang)
  assert t.locator('.diagQ').count()==6
  assert t.evaluate("""()=>![...document.querySelectorAll('.diagQ')].some(q=>/[А-яء-ي]/.test(q.textContent))""")
  for _ in range(6):
   t.locator('.diagQ:visible button').first.click()
  assert 'מתוך 6' in t.inner_text('.diagResult')
 t.evaluate("""()=>{
  Object.assign(sel,{grade:10,subject:subjectsFor(10).findIndex(c=>c.name==='פיזיקה'),topic:0,level:2});
  renderLesson(false);
  document.querySelectorAll('.diagQ').forEach(q=>q.querySelector('button').click());
 }""")
 assert 'אין די' in t.inner_text('.diagResult')
 print('Language isolation and evidence threshold OK')
