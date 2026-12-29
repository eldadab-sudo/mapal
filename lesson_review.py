"""Export each lesson variant with its actual exercises, without option shuffling."""
import json,sys
from playwright.sync_api import sync_playwright

def collect(url):
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        page=browser.new_page()
        page.goto(url,wait_until='domcontentloaded')
        return page.evaluate(r"""()=>{
 const result=[];
 for(let grade=1;grade<=12;grade++)subjectsFor(grade).forEach((s,subject)=>s.topics.forEach((topic,i)=>{
  const band=bandOf(grade);
  Object.assign(sel,{grade,subject,topic:i,level:2});
  const en=enrichOf(s,band);
  const key=lessonKey(s,band);
  const pair=applications.get(key);
  if(!pair||!pair[0]||!pair[1]||!en.example||!topicExplanation(s,band))throw Error('Incomplete lesson '+key);
  const levels=[1,2,3].map(level=>{
   sel.level=level;
   const card=applicationCard(s,band,level,en);
   if(card.querySelectorAll('details').length!==(level===1?2:1))throw Error('Missing support '+key);
   const questions=lessonQuestions(s,band);
   if(questions.length<2||new Set(questions.map(q=>q.q)).size!==questions.length||
      questions.some(q=>!q.q||!q.opts[q.a]||!q.why||new Set(q.opts.map(String)).size!==q.opts.length))
       throw Error('Invalid items '+grade+' '+key);
   return questions.map(({q,a,opts,why})=>[q.replace(/^בנושא\s+[^:]{1,90}:\s*/,''),opts[a],opts.filter((o,j)=>j!==a).sort(),why]);
  });
  result.push({key,pair,grade,band,subject:s.name,topic,exp:topicExplanation(s,band),example:en?.example||'',extra:en?.enrich||'',levels});
 }));
 return result;
}""")
if __name__=='__main__':
    data=collect(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
    json.dump(data,sys.stdout,ensure_ascii=False)
