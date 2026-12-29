(() => {
 const $=id=>document.getElementById(id), start=$('start'), panel=$('schoolPanel');
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
 const last=read('mapal-route');
 let grade=GRADE_NAMES[last.grade-1]?last.grade:1, subject=last.subject||0, level=LEVELS[last.level]?last.level:2;
 start.setAttribute('aria-label','מסלול הלמידה');
 document.querySelector('.skip').textContent='דילוג למסלול הלמידה';
 document.querySelectorAll('.appTabs button').forEach((b,i)=>b.textContent=['הלמידה שלי','התקדמות','למורים','תוכנית אישית','עזרה ופרטיות'][i]);
 const tabs=document.querySelector('.appTabs');
 const more=document.createElement('button');
 more.id='more';more.textContent='עוד ▾';more.setAttribute('aria-expanded','false');
 tabs.after(more);
 function toggleMenu(open){
  tabs.classList.toggle('expanded',open);
  more.setAttribute('aria-expanded',open);
  more.textContent=open?'סגירה':'עוד ▾';
 }
 more.onclick=()=>toggleMenu(!tabs.classList.contains('expanded'));
 document.addEventListener('click',e=>{if(e.target!==more)toggleMenu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
 start.insertAdjacentHTML('afterbegin',`
 <div id="studio">
  <p class="access">למידה פתוחה ללא הרשמה · ההתקדמות נשמרת בדפדפן הזה · <a href="#contact">פרטיות</a></p><div class="line"><h1>הלמידה שלי</h1><select id="year" aria-label="כיתה">${GRADE_NAMES.map((n,i)=>'<option value="'+(i+1)+'">כיתה '+esc(n)+'</option>').join('')}</select></div>
  <div class="peak"><div id="suggest"></div></div>
  <div class="library">
   <aside><h2>המקצועות שלי</h2><div id="courses"></div></aside>
   <div class="units"><div class="line"><h2 id="course"></h2><select id="difficulty" aria-label="רמת הלימוד"><option value="1">רמה בסיסית</option><option value="2">רמה בינונית</option><option value="3">רמה מתקדמת</option></select></div>
   <input type="search" id="lookup" placeholder="חיפוש נושא בכל המקצועות…" aria-label="חיפוש נושא בכיתה">
   <div id="skills"></div></div>
  </div>
 </div><div id="controls" hidden><button id="back">→ לכל הנושאים</button><button id="copyLesson">העתקת קישור לשיעור</button><span role="status" id="copyStatus"></span><input hidden readonly id="lessonURL" aria-label="קישור לשיעור"><div id="steps"></div></div>`);
 function draw(){
  const subjects=subjectsFor(grade);
  if(!subjects[subject])subject=0;
  const s=subjects[subject], records=read('mapal-topic-mastery-v1');
  $('year').value=grade; $('difficulty').value=level;
  const stat=(c,t)=>records[[grade,c.name,t,level].join('|')];
  const resume=last.grade===grade&&last.subject===subject&&last.level===level&&s.topics[last.topic];
  let i=resume?last.topic:s.topics.findIndex(t=>!stat(s,t)?.answered);
  if(i<0)i=0;
  $('suggest').innerHTML=`<b>${resume?'חוזרים לשיעור':'השיעור הבא'} &nbsp; · &nbsp; ${esc(s.name)}</b><h2>${esc(s.topics[i])}</h2><button class="action">${resume?'חוזרים ללמוד':'מתחילים ללמוד'} &nbsp; ←</button>`;
  $('suggest').querySelector('button').onclick=()=>openTopic(subject,i);
  $('courses').innerHTML=subjects.map((c,j)=>`<button aria-pressed="${j===subject}"><span>${esc(c.icon||'📘')}</span>${esc(c.name)}</button>`).join('');
  $('courses').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{subject=j;$('lookup').value='';draw();$('courses').children[j].focus({preventScroll:true})});
  $('course').textContent=s.name;
  $('lookup').oninput=()=>{
   const q=$('lookup').value.trim(), list=$('skills');
   list.replaceChildren();
   subjects.forEach((c,j)=>c.topics.forEach((t,k)=>{
    if(q?!(c.name+' '+t).includes(q):j!==subject)return;
    const r=stat(c,t), pct=r?.answered?Math.round(100*r.correct/r.answered):0;
    const b=document.createElement('button');
    b.innerHTML=`<span class="num">${k+1}</span><span>${q?esc(c.name)+' · ':''}${esc(t)}<small>${r?.answered?pct+'% הצלחה בתרגול':'טרם תורגל'}</small></span><span class="meter"><i style="width:${pct}%"></i></span><span>‹</span>`;
    b.onclick=()=>openTopic(j,k);list.append(b);
   }));
   if(!list.children.length)list.textContent='לא נמצאו נושאים בכיתה זו. נסו מילה אחרת.';
  }; $('lookup').oninput();
 }
 $('year').onchange=e=>{grade=+e.target.value;subject=0;$('lookup').value='';draw()};
 $('difficulty').onchange=e=>{level=+e.target.value;draw()};
 function openTopic(j,k){
  selDivision=DIVISIONS.findIndex(d=>grade>=d.from&&grade<=d.to);
  Object.assign(sel,{grade,subject:j,topic:k,level});
  Object.keys(chosen).forEach(k=>chosen[k]=true);
  clearLesson();renderLesson(false);
 }
 $('back').onclick=()=>{
  $('studio').hidden=false;$('controls').hidden=panel.hidden=$('exam').hidden=true;
  clearInterval(examTimer);$('lookup').value="";draw();window.scrollTo(0,0);$('year').focus({preventScroll:true});
 };
 const original=window.renderLesson;
 window.renderLesson=function(scroll){
  $('copyStatus').textContent='';$('lessonURL').hidden=true;
  original(scroll);
  if(panel.hidden||!flowComplete())return;
  ({grade,subject,level}=sel);
  Object.assign(last,sel);
  try{localStorage.setItem('mapal-route',JSON.stringify(last))}catch{}
  $('studio').hidden=true;$('controls').hidden=false;
  const explain=panel.querySelector('.stageExplain'),practice=panel.querySelector('.stagePractice');
  const layers=explain.querySelectorAll(':scope > .modelLayer');
  if(layers.length!==2)return;
  const steps=$('steps'), names=['אבחון','הסבר','התנסות','תרגול','מבחן'];
  steps.innerHTML=names.map((n,i)=>`<button data-name="${n}">${i+1} · ${n}</button>`).join('');
  const next=document.createElement('button');
  next.className='action';panel.append(next);
  const s=subjectsFor(grade)[subject];
  panel.querySelector('h3').textContent=s.topics[sel.topic];
  const intro=layers[0].querySelector('.modelCard:has(.diagQ) > p');
  if(intro)intro.textContent='נסו לענות לפני ההסבר. האבחון אינו משפיע על הציון.';
  const questions=[...practice.querySelectorAll('.q')];
  if(questions.length>1){
   const pager=document.createElement('div');
   pager.className='pager';
   pager.innerHTML='<button>→ הקודמת</button><span aria-live="polite"></span><button>הבאה ←</button>';
   questions.at(-1).after(pager);
   const [prev,count,forward]=pager.children;
   function question(n){
    questions.forEach((q,j)=>q.hidden=j!==n);
    count.textContent=(n+1)+' מתוך '+questions.length;
    prev.disabled=n===0;forward.disabled=n===questions.length-1;
    prev.onclick=()=>question(n-1);forward.onclick=()=>question(n+1);
    if(!practice.hidden)questions[n].scrollIntoView({block:'center'});
   }
   question(0);
  }
  function stage(i){
   currentCtx={grade,subject:s.name,level,topic:s.topics[sel.topic]};
   panel.hidden=i===4;
   [...steps.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
   explain.hidden=i>=3;practice.hidden=i!==3;$('exam').hidden=i!==4;
   [...explain.children].forEach(el=>el.hidden=el===layers[0]?i!==0:el===layers[1]?i!==2:i!==1||el.classList.contains('subjectActions'));
   next.hidden=i>=3;next.textContent='המשך ל'+names[i+1]+'  ←';
   next.onclick=()=>stage(i+1);
   window.scrollTo(0,0);steps.children[i].focus({preventScroll:true});
  }
  [...steps.children].forEach((b,i)=>b.onclick=()=>stage(i));
  const skip=panel.querySelector('.diagSkip');
  if(skip)skip.onclick=()=>stage(1);
  panel.querySelector('[data-stage-target="explain"]').onclick=e=>{e.stopPropagation();stage(1)};
  $('goExam').onclick=()=>stage(4);
  stage(0);
 };
 $('erase').onclick=()=>{
  if(!confirm('למחוק לצמיתות את ההתקדמות, השיעור האחרון ונתוני החשבונות והכיתות מגרסאות קודמות בדפדפן הזה לכל המשתמשים בו?'))return;
  try{
   for(const key of ['profile','route','progress','adaptive-v1','topic-mastery-v1','accounts-v1','classroom-v1','session-v1','student-progress-v1'])localStorage.removeItem('mapal-'+key);
   location.replace(location.pathname+'#learn');location.reload();
  }catch{$('eraseStatus').textContent='לא הצלחנו להשלים את המחיקה. בדקו את הגדרות האחסון של הדפדפן.'}
 };
 function lessonURL(){
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('lesson',[sel.grade,sel.subject,sel.topic,sel.level].join('-'));
  return url.href;
 }
 $('copyLesson').onclick=async()=>{
  const url=lessonURL(),field=$('lessonURL');
  try{await navigator.clipboard.writeText(url);$('copyStatus').textContent='הקישור הועתק'}
  catch{field.value=url;field.hidden=false;field.select();$('copyStatus').textContent='העתיקו את הקישור המסומן'}
 };
 function sharedLesson(){
  const value=new URLSearchParams(location.search).get('lesson');
  if(!value)return;
  history.replaceState(null,'',location.pathname+location.hash);
  if(location.hash!=='#learn')return;
  if(/^\d{1,2}-\d{1,3}-\d{1,3}-[123]$/.test(value)){
   const [g,j,k,l]=value.split('-').map(Number);
   if(g>=1&&g<=12&&subjectsFor(g)[j]?.topics[k]){
    grade=g;level=l;subject=j;draw();openTopic(j,k);return;
   }
  }
  $('studio').insertAdjacentHTML('afterbegin','<p role="alert">השיעור בקישור אינו זמין. אפשר לבחור נושא מהרשימה.</p>');
 }
 const profile=read('mapal-profile');
 const registered=GRADE_NAMES[profile.grade-1]&&LEVELS[profile.level];
 $('regGrade').innerHTML=$('year').innerHTML;
 $('regLevel').innerHTML=$('difficulty').innerHTML;
 $('regGrade').value=registered?profile.grade:grade;
 $('regLevel').value=registered?profile.level:level;
 if(registered){
  $('regSubmit').textContent='עדכון הפרופיל';
  $('regStatus').textContent='פרופיל הלמידה שמור בדפדפן הזה.';
  if(!last.grade){grade=profile.grade;level=profile.level}
 }
 $('profile').onsubmit=e=>{
  e.preventDefault();
  const data={grade:+$('regGrade').value,level:+$('regLevel').value};
  try{
   localStorage.setItem('mapal-profile',JSON.stringify(data));
   localStorage.removeItem('mapal-route');
  }catch{
   $('regStatus').textContent='השמירה חסומה בדפדפן. אפשר להמשיך ללמוד ללא הרשמה.';
   return;
  }
  grade=data.grade;level=data.level;subject=0;delete last.grade;
  $('back').click();
  $('regStatus').textContent='הפרופיל נשמר. אפשר לעבור ללמידה.';
  $('regSubmit').textContent='עדכון הפרופיל';
 };
 draw();sharedLesson();
})();

(() => {
 const count=document.getElementById('pupils');
 const output=document.getElementById('annualCost');
 const format=new Intl.NumberFormat('he-IL',{maximumFractionDigits:2});
 function quote(){
  const n=count.valueAsNumber;
  if(!Number.isSafeInteger(n)||n<1||n>Number.MAX_SAFE_INTEGER/60){
   output.value='הזינו מספר תלמידים שלם וחיובי בטווח תקין.';
   return;
  }
  const total=60*Math.min(n,100)+45*Math.max(0,Math.min(n,500)-100)+30*Math.max(0,n-500);
  output.value=format.format(total)+' ₪ לשנה לכל בית הספר · '+format.format(total/n)+' ₪ בממוצע לתלמיד';
 }
 count.addEventListener('input',quote);
 quote();
})();
