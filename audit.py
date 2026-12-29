from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844})
 errors=[]
 t.on("pageerror",lambda e: errors.append(str(e)))
 t.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/',wait_until='domcontentloaded')
 result=t.evaluate("""() => {
 let counts={},bad=[];
 for(let grade=1;grade<=12;grade++)subjectsFor(grade).forEach((s,subject)=>s.topics.forEach((name,topic)=>{
 for(let level=1;level<=3;level++){
 Object.assign(sel,{grade,subject,topic,level});
 let qs=lessonQuestions(s,bandOf(grade)); counts[qs.length]=(counts[qs.length]||0)+1;
 if(firstGradeAddition(s) && (qs.length!==5 || qs.some(q=>q.opts.some(o=>Number(o)>20)))) throw Error("Grade 1 range");
 for(let q of qs){
  const answer=String(q.opts[q.a]),guide=answerGuide(q);
  const reason=guide.querySelector(':scope > div').textContent;
  if(!q.why?.trim()||!q.opts[q.a]||new Set(q.opts.map(String)).size!==q.opts.length||
     !guide.textContent.includes(answer)||!reason.trim()||
     reason!==(itemHelp(q.q,answer).why||q.why.trim()))
    bad.push([grade,name,q]);
 }
 }}));
 Object.keys(chosen).forEach(k=>chosen[k]=true); renderLesson(false);
 return [counts,bad.length,bad.slice(0,4),document.querySelectorAll('.diagQ').length,document.querySelectorAll('.stagePractice .q').length]
 }""")
 print(result)
 assert result[1]==0 and "0" not in result[0]
 t.evaluate("""() => {
 let grade=1,subject=subjectsFor(1).findIndex(s=>s.name==='חשבון');
 Object.assign(sel,{grade,subject,topic:subjectsFor(1)[subject].topics.indexOf('חיבור וחיסור'),level:2});
 renderLesson(false);
 }""")
 assert t.locator('.stagePractice .q').count()==5
 assert '248' not in t.locator('#schoolPanel').text_content()
 t.evaluate("""() => {
 document.querySelectorAll('.diagQ,.checkQ').forEach(q=>q.querySelector('.opt').click());
 }""")
 def record():
  return t.evaluate("""() => Object.values(JSON.parse(localStorage['mapal-topic-mastery-v1']))[0]""")
 assert t.evaluate("localStorage.getItem('mapal-topic-mastery-v1')") is None
 assert t.locator('.application').count()==1
 for i in range(2):
  t.evaluate("""() => {
   document.querySelector('[data-stage-target="practice"]').click();
   document.querySelectorAll('.stagePractice .q .opt').forEach(o=>{if(o.dataset.a===o.dataset.oi)o.click()});
  }""")
  # A new round adds five new prompts. Replaying a prompt must not add a point.
  assert record()['answered']==record()['correct']==5*(i+1), record()
  t.evaluate("""() => recordAnswer(currentCtx,true,document.querySelector('.stagePractice .q p b').textContent)""")
  assert record()['answered']==record()['correct']==5*(i+1), record()
  t.evaluate('renderLesson(false)')
 print('Mastery OK')
 assert not errors, errors
