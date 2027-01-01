(() => {
 const $=id=>document.getElementById(id), start=$('start'), panel=$('schoolPanel');
 const read=k=>{try{return JSON.parse(learningStore.getItem(k))||{}}catch{return {}}};
 const last=read('mapal-route');
 let grade=0, subject=null, level=LEVELS[last.level]?last.level:2;
 start.setAttribute('aria-label','מסלול הלמידה');
 const more=$('more'), menu=$('navPanel');
 function toggleMenu(open){
  menu.hidden=!open;
  more.setAttribute('aria-expanded',String(open));
 }
 more.onclick=()=>toggleMenu(menu.hidden);
 document.addEventListener('click',e=>{
  if(more.contains(e.target))return;
  const entry=e.target.closest('.infoNav button[data-view]');
  if(menu.contains(e.target)&&!entry)return;
  toggleMenu(false);
  if(entry){
   const section=$(entry.dataset.view);
   const heading=section && $(section.getAttribute('aria-labelledby'));
   if(heading && !section.hidden){
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
   }
  }
 });
 document.addEventListener('focusin',e=>{
  if(!menu.hidden&&!menu.contains(e.target)&&e.target!==more)toggleMenu(false);
 });
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){toggleMenu(false);more.focus()}
 });
 start.insertAdjacentHTML('afterbegin',`
 <div id="studio">
  <p class="access">למידה פתוחה ללא הרשמה · ההתקדמות נשמרת בדפדפן הזה · <a href="#contact">פרטיות</a></p><h1>הלמידה שלי</h1><div class="landingAvatar"><div class="avatarPose pose-guide" role="img" aria-label="מפ״ל מצביע עליך ומכוון אותך בלמידה"></div><p>שלום, אני מפ״ל. בוחרים כיתה ומקצוע, ואני מוביל אתכם לשיעור שמתאים לכם.</p></div>
  <div class="peak" id="welcome"><div id="suggest"><h2>מה נלמד היום?</h2><p>אפשר להתחיל בכיתה או במקצוע.</p></div></div>
  <div class="pick"><select id="year" aria-label="כיתה">${GRADE_NAMES.map((n,i)=>'<option value="'+(i+1)+'">כיתה '+esc(n)+'</option>').join('')}</select><select id="courses" aria-label="בחירת מקצוע"></select></div>
  <p id="gradeNotice" role="status" hidden></p>
  <div class="mission">
   <label><input type="checkbox" id="adaptiveMode" aria-describedby="modeInfo" style="width:22px;height:22px;margin:0 0 0 8px;vertical-align:middle;accent-color:#007566"> התאמת רמה אוטומטית</label>
   <div id="modeInfo" role="status"></div>
  </div>
  <button id="continueLesson" hidden>חזרה לשיעור האחרון ←</button>
  <div id="inbox" hidden></div><div class="library">

   <div class="units"><div class="line"><h2 id="course"></h2><select id="difficulty" aria-label="רמת הלימוד"><option value="1">רמה בסיסית</option><option value="2">רמה בינונית</option><option value="3">רמה מתקדמת</option></select></div>
   <div id="pathSummary" hidden></div>
   <input type="search" id="lookup" placeholder="חיפוש נושא בכל המקצועות…" aria-label="חיפוש נושא בכיתה">
   <div id="skills"></div></div>
  </div>
 </div><div id="controls" hidden><button id="back">→ לכל הנושאים</button><button id="copyLesson">העתקת קישור לשיעור</button><span role="status" id="copyStatus"></span><input hidden readonly id="lessonURL" aria-label="קישור לשיעור"><div id="steps"></div></div>`);
 const mode=$('adaptiveMode');
 mode.checked=read('mapal-auto-level')===true;
 function describeMode(){
  $('modeInfo').textContent=mode.checked?
   'אחרי שאלות הפתיחה, מפ״ל יבחר רמה שמתאימה לכם. בתרגול תוכלו לשנות אותה.':
   'הרמה תישאר כמו שבחרתם. סמנו כאן כדי שמפ״ל יתאים אותה לפי התשובות שלכם.';
 }
 describeMode();
 mode.onchange=()=>{
  describeMode();
  try{learningStore.setItem('mapal-auto-level',JSON.stringify(mode.checked))}
  catch{$('modeInfo').append(' הבחירה תקפה עד לרענון הדף.')}
 };
 const stored=read('mapal-inbox');
 const inbox=Array.isArray(stored)?stored.filter(a=>a&&Number.isInteger(a.grade)&&a.grade>=1&&a.grade<=12&&
  Number.isInteger(a.subject)&&Number.isInteger(a.topic)&&[1,2,3].includes(a.level)&&[60,80,100].includes(a.goal)&&
  subjectsFor(a.grade)[a.subject]?.topics[a.topic]===a.name&&typeof a.name==='string'&&Array.isArray(a.answers)):[];
 let active=null;
 function persist(){
  try{learningStore.setItem('mapal-inbox',JSON.stringify(inbox))}
  catch{$('copyStatus').textContent='השמירה חסומה. השאירו את הדף פתוח כדי לשמור על התרגול.'}
 }
 function resumeTask(a){
  grade=a.grade;level=a.level;subject=a.subject;
  openTopic(subject,a.topic,a.goal,a.assignedLevel||a.level);
 }
 function showInbox(){
  const shelf=$('inbox');shelf.hidden=!inbox.length;
  shelf.replaceChildren();
  if(!inbox.length)return;
  const title=document.createElement('h2');title.textContent='המשימות שקיבלתי';shelf.append(title);
  for(const a of inbox){
   const card=document.createElement('div'),name=document.createElement('strong'),line=document.createElement('span');
   const done=a.answers.filter(Boolean).length,complete=done===a.total;
   name.textContent='כיתה '+GRADE_NAMES[a.grade-1]+' · '+subjectsFor(a.grade)[a.subject].name+' · '+a.name;
   line.textContent='רמה '+LEVELS[a.level]+' · יעד '+a.goal+'% · '+done+' מתוך '+a.total+' שאלות תרגול';
   if(complete)line.textContent+=a.correct*100>=a.goal*a.total?' · היעד הושג':' · כדאי לתרגל שוב';
   const go=document.createElement('button'),remove=document.createElement('button');
   go.textContent=complete?'לסיכום':'להמשך המשימה';go.onclick=()=>resumeTask(a);
   remove.textContent='הסרה';remove.onclick=()=>{
    if(!confirm('להסיר את המשימה ואת התשובות השמורות שלה? הניקוד הכללי יישמר.'))return;
    inbox.splice(inbox.indexOf(a),1);persist();showInbox();
   };
   card.append(name,line,go,remove);
   if(done){
    const retry=document.createElement('button');retry.textContent='תרגול מחדש';
    retry.onclick=()=>{
     if(!confirm('להתחיל ניסיון חדש במקום התרגול השמור במשימה הזו?'))return;
     a.answers=[];a.step=3;a.index=0;resumeTask(a);
    };
    card.append(retry);
   }
   shelf.append(card);
  }
 }
 const catalog=GRADE_NAMES.map((_,i)=>subjectsFor(i+1));
 const names=[...new Set(catalog.flat().map(c=>c.name))].sort((a,b)=>a.localeCompare(b,'he'));
 let pending='';
 function draw(){
  if(grade)pending='';
  $('suggest').querySelector('p').textContent=pending?'עכשיו בוחרים כיתה.':'אפשר להתחיל בכיתה או במקצוע.';
  $('gradeNotice').hidden=true;
  showInbox();
  const subjects=grade?subjectsFor(grade):[];
  if(!subjects[subject])subject=null;
  const s=subjects[subject],records=read('mapal-topic-mastery-v1');
  $('year').value=grade; $('difficulty').value=level;
  $('welcome').hidden=!!grade;
  $('studio').querySelector('.library').hidden=!grade;
  $('studio').querySelector('.library').classList.toggle('choosing',!s);
  const previous=GRADE_NAMES[last.grade-1]&&subjectsFor(last.grade)[last.subject]?.topics[last.topic];
  $('continueLesson').hidden=!previous;
  $('continueLesson').onclick=()=>{
   const task=inbox.find(a=>a.grade===last.grade&&a.subject===last.subject&&a.topic===last.topic&&a.level===last.level&&a.goal===last.goal);
   if(task)resumeTask(task);
   else{grade=last.grade;level=last.level;openTopic(last.subject,last.topic)}
  };
  const stat=(c,t)=>records[[grade,c.name,t,level].join('|')];
  const courses=$('courses');
  courses.replaceChildren(new Option('בחירת מקצוע',''),...(grade?subjects.map((c,j)=>new Option(c.name,j)):names.map(n=>new Option(n,n))));
  courses.value=grade?(subject??''):pending;
  courses.onchange=()=>{
   if(!grade){
    pending=courses.value;
    draw();
    if(pending)$('year').focus();
    return;
   }
   subject=courses.value===''?null:Number(courses.value);
   $('lookup').value='';
   draw();
   if(subject!==null){const lib=document.querySelector('#studio .library');if(lib)lib.scrollIntoView({behavior:'smooth',block:'start'});}
  };
  $('course').tabIndex=-1;
  $('course').textContent=s?s.name:'חיפוש ישיר בכיתה';
  $('difficulty').hidden=!s;
  const summary=$('pathSummary');
  summary.hidden=!s;
  // Once grade+subject are chosen, the next step must dominate the screen:
  // greeting, auto-level card and welcome step aside for the topic list.
  const mission=document.querySelector('#studio .mission');
  if(mission)mission.hidden=!!s;
  const welcome=$('welcome');if(welcome)welcome.hidden=!!s;
  const greet=document.querySelector('#studio .landingAvatar');
  if(greet)greet.style.display=s?'none':'';
  if(s){
   const stats=s.topics.map(t=>stat(s,t));
   const started=stats.filter(r=>r?.answered).length;
   const revisit=stats.findIndex(r=>r?.answered>=3&&r.correct/r.answered<0.8);
   const nextTopic=stats.findIndex(r=>!r?.answered);
   const goTopic=nextTopic>=0?nextTopic:0;
   summary.innerHTML='<strong style="font-size:1.25rem">בחרתם '+esc(s.name)+'. עכשיו מתחילים:</strong>'+
    '<button class="cta" type="button" id="startNow" style="display:block;width:100%;margin:10px 0;font-size:1.2rem;padding:16px">מתחילים ללמוד — '+esc(s.topics[goTopic])+'</button>'+
    '<p style="margin:4px 0">או בוחרים נושא אחר מהרשימה שלמטה.</p>'+
    '<strong>תרגלתם '+started+' מתוך '+stats.length+' נושאים ברמה זו</strong><progress aria-label="נושאים שתורגלו" value="'+started+'" max="'+stats.length+'"></progress>';
   const startNow=$('startNow');if(startNow)startNow.onclick=()=>openTopic(subject,goTopic);
   if(revisit>=0){
    const retry=document.createElement('button');
    retry.textContent='מומלץ לחזור על '+s.topics[revisit]+' ←';
    retry.onclick=()=>openTopic(subject,revisit);
    summary.append(retry);
   }
  }
  $('lookup').placeholder=s?'חיפוש נושא במקצוע…':'חיפוש נושא בכל המקצועות…';
  $('lookup').setAttribute('aria-label',$('lookup').placeholder);
  $('skills').hidden=!s;
  const SYN={'פרבולה':['ריבועית','פרבולה'],'קודקוד':['ריבועית'],'דיסקרימיננטה':['ריבועית'],'שורשים':['ריבועית','משוואה'],'גרף':['פונקציה'],'משוואה ריבועית':['ריבועית'],'פונקציה ריבועית':['ריבועית'],'טריגו':['טריגונומטריה'],'סינוס':['טריגונומטריה'],'קוסינוס':['טריגונומטריה'],'טנגנס':['טריגונומטריה'],'פיתגורס':['גיאומטריה','טריגונומטריה'],'הסתברות':['הסתברות','סטטיסטיקה'],'ממוצע':['סטטיסטיקה'],'חציון':['סטטיסטיקה'],'שברים':['שבר'],'אחוזים':['אחוז'],'משוואות':['משוואה'],'אי שוויון':['אי-שוויון','אי שוויון'],'חזקה':['חזקות'],'שורש':['שורש','חזקות']};
  const termsFor=q=>{const out=[q];Object.keys(SYN).forEach(k=>{if(q.includes(k)||k.includes(q))SYN[k].forEach(v=>{if(!out.includes(v))out.push(v)})});return out};
  $('lookup').oninput=()=>{
   const q=$('lookup').value.trim(), list=$('skills');
   list.hidden=!s&&!q;list.replaceChildren();
   const terms=q?termsFor(q):[];
   const matches=(c,t)=>!q||terms.some(term=>(c.name+' '+t).includes(term));
   const add=(g,c,j,t,k,other)=>{
    const r=g===grade?stat(c,t):null, pct=r?.answered?Math.round(100*r.correct/r.answered):0;
    const b=document.createElement('button');
    b.innerHTML=`<span class="num">${k+1}</span><span>${q?esc(c.name)+' · ':''}${esc(t)}${other?'<small>כיתה '+esc(GRADE_NAMES[g-1])+' · '+esc(c.name)+'</small>':''}<small>${r?.answered?r.correct+' מתוך '+r.answered+' נכונות · '+pct+'%':'טרם תורגל'}</small></span><span class="meter"><i style="width:${pct}%"></i></span><span>‹</span>`;
    b.onclick=()=>{if(g!==grade){grade=g;subject=j;$('lookup').value='';draw()}openTopic(j,k)};list.append(b);
   };
   subjects.forEach((c,j)=>c.topics.forEach((t,k)=>{
    if((s&&j!==subject)||(!s&&!q)||!matches(c,t))return;
    add(grade,c,j,t,k,false);
   }));
   if(q&&!list.children.length){
    catalog.forEach((subs,g0)=>{const g=g0+1;if(g===grade)return;
     subs.forEach((c,j)=>c.topics.forEach((t,k)=>{if(matches(c,t))add(g,c,j,t,k,true)}));
    });
    if(list.children.length){
     const note=document.createElement('p');note.textContent='הנושא נמצא בכיתה אחרת. לחיצה תעביר אותך אליו:';
     list.prepend(note);
    }
   }
   if(!list.children.length)list.textContent='לא נמצאו נושאים לחיפוש הזה. נסו מילה אחרת, למשל שברים.';
  }; $('lookup').oninput();
 }
 // Match subject names across school stages without hiding any grades.
 const families=[
  ['חשבון','מתמטיקה','מתמטיקה 3/4/5 יח״ל'],
  ['עברית ושפה','עברית ולשון'],
  ['ספרות וקריאה','ספרות'],
  ['תנ״ך: תורה, נביאים, כתובים','תנ״ך'],
  ['חינוך אזרחי (אזרחות)','אזרחות'],
  ['גיאוגרפיה','גיאוגרפיה ואדם וסביבה']
 ];
 $('year').onchange=e=>{
  grade=+e.target.value;
  const requested=pending;
  subject=null;
  if(requested&&grade){
   const names=families.find(group=>group.includes(requested))||[requested];
   const match=catalog[grade-1].findIndex(c=>names.includes(c.name));
   if(match>=0)subject=match;
  }
  $('lookup').value='';
  draw();
  if(grade&&requested&&subject===null){
   $('gradeNotice').textContent='המקצוע ״'+requested+'״ אינו מופיע בכיתה זו. בחרו מקצוע מהרשימה של כיתה '+GRADE_NAMES[grade-1]+'.';
   $('gradeNotice').hidden=false;
  }
  if(grade)$('courses').focus({preventScroll:true});
 };
 $('difficulty').onchange=e=>{level=+e.target.value;draw()};
 let target=null,assignedLevel=null;
 function openTopic(j,k,goal=null,assigned=level){
  assignedLevel=assigned;
  target=goal;active=null;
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
  practiceAssignment=!!target;
  try{original(scroll)}finally{practiceAssignment=false}
  if(panel.hidden||!flowComplete())return;
  ({grade,subject,level}=sel);
  Object.assign(last,sel,{goal:target});
  try{learningStore.setItem('mapal-route',JSON.stringify(last))}catch{}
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
  const questions=[...practice.querySelectorAll('.q')];
  let cursor=0,showQuestion=()=>{};
  if(target){
   const name=s.topics[sel.topic];
   active=inbox.find(a=>a.grade===grade&&a.subject===subject&&a.topic===sel.topic&&(a.assignedLevel||a.level)===assignedLevel&&a.goal===target);
   if(!active){
    active={grade,subject,topic:sel.topic,level,assignedLevel,goal:target,name,answers:[]};
    inbox.unshift(active);
   }
   if(active.level!==level){
    active.level=level;active.answers=[];active.index=0;active.step=1;
   }
   active.total=questions.length;
   active.answers=questions.map((q,i)=>{
    const saved=active.answers[i],prompt=q.querySelector('p b').textContent;
    if(!saved||saved.prompt!==prompt)return null;
    const opts=[...q.querySelectorAll('.opt')],picked=opts.find(b=>b.textContent===saved.text);
    if(!picked)return null;
    const right=opts[+picked.dataset.a],fb=q.querySelector('.feedback');
    right.classList.add('correct');
    if(picked!==right)picked.classList.add('wrong');
    q.dataset.done='1';
    fb.className='feedback '+(picked===right?'good':'bad');
    explainChoice(q);
    fb.textContent='תשובה שמורה: '+picked.textContent;
    return saved;
   });
   cursor=Number.isInteger(active.index)&&questions[active.index]?active.index:0;
   questions.forEach((q,i)=>q.addEventListener('click',e=>{
    const b=e.target.closest('.opt');
    if(b&&q.dataset.done&&!active.answers[i]){
     active.answers[i]={prompt:q.querySelector('p b').textContent,text:b.textContent};
     checkpoint(3);
    }
   }));
  }
  function checkpoint(step){
   if(!active)return;
   active.index=cursor;active.step=step===4?3:step;
   active.correct=questions.filter(q=>q.dataset.done&&!q.querySelector('.wrong')).length;
   persist();
  }
  const title=practice.querySelector('.practiceTitle');
  practice.dispatchEvent(new Event("restoreProgress"));
  title.textContent='שאלה 1';
  for(const q of questions){
   const options=[...q.querySelectorAll('.opt')];
   if(options.every(o=>o.textContent.length<=24))q.classList.add('shortOptions');
  }
  if(questions.length>1){
   const pager=document.createElement('div');
   pager.className='pager';
   pager.innerHTML='<button>→ הקודמת</button><span aria-live="polite"></span><button>הבאה ←</button>';
   questions.at(-1).after(pager);
   const [prev,count,forward]=pager.children;
   function question(n){
    cursor=n;checkpoint(3);
    questions.forEach((q,j)=>q.hidden=j!==n);
    title.textContent='שאלה '+(n+1);
    count.textContent=(n+1)+' / '+questions.length;
    count.dir='ltr';
    prev.disabled=n===0;forward.disabled=n===questions.length-1;
    prev.onclick=()=>question(n-1);forward.onclick=()=>question(n+1);
    if(!practice.hidden){
     const prompt=questions[n].querySelector('p');
     prompt.tabIndex=-1;prompt.focus({preventScroll:true});
     title.scrollIntoView({block:'nearest'});
    }
   }
   showQuestion=question;
  }
  let pending=null;
  function change(l,step=1){
   level=l;openTopic(subject,sel.topic,target,assignedLevel);
   $('steps').children[step].click();
  }
  function stage(i){
   if(pending && i>0 && i<4)return change(pending,i);
   if(i===4)pending=null;
   checkpoint(i);
   currentCtx={grade,subject:s.name,level,topic:s.topics[sel.topic]};
   panel.hidden=i===4;
   [...steps.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
   explain.hidden=i>=3;practice.hidden=i!==3;$('exam').hidden=i!==4;
   [...explain.children].forEach(el=>el.hidden=el===layers[0]?i!==0:el===layers[1]?i!==2:i!==1||el.classList.contains('subjectActions'));
   next.hidden=i>=3;next.textContent='המשך ל'+names[i+1]+'  ←';
   next.onclick=()=>stage(i+1);
   steps.children[i].focus({preventScroll:true});
   if(i===3||i===0)steps.scrollIntoView({block:'start',behavior:'instant'});
   else window.scrollTo(0,0);
  }
  [...steps.children].forEach((b,i)=>b.onclick=()=>stage(i));
  const skip=panel.querySelector('.diagSkip');
  if(skip)skip.onclick=()=>stage(1);
  panel.querySelector('[data-stage-target="explain"]').onclick=e=>{e.stopPropagation();stage(1)};
  $('goExam').onclick=()=>stage(4);
  installCoach({panel,practice,questions,stage,level,target,topic:s.topics[sel.topic],
   change,adapt:mode.checked&&!target ? l=>{pending=l} : null});
  const initial=[1,2,3].includes(active?.step)?active.step:0;
  showQuestion(cursor);stage(initial);
 };
 if(guestMode){
  $('guestNotice').hidden=false;
  $('guestEntry').hidden=true;
  $('studio').querySelector('.access').textContent='מצב אורח · ההתקדמות זמנית בלבד';
  $('erase').hidden=true;
  $('endGuest').onclick=()=>location.replace(location.pathname+'#home');
  $('register').querySelector('p').textContent='במצב אורח אפשר לבחור כיתה ורמת התחלה ללמידה הנוכחית בלבד.';
  $('temporaryHelp').textContent='הבחירה וההתקדמות יימחקו ברענון הדף או בסיום מצב האורח.';
  $('regSubmit').setAttribute('aria-describedby','temporaryHelp');
  $('saveHelp').hidden=true;
  $('regSubmit').textContent='בחירה זמנית';
 }
 $('erase').onclick=()=>{
  if(guestMode)return;
  if(!confirm('למחוק לצמיתות את ההתקדמות, הסימונים בתוכנית האישית, השיעור האחרון ונתוני החשבונות והכיתות מגרסאות קודמות בדפדפן הזה לכל המשתמשים בו? גם שיעורים פתוחים בלשוניות רגילות ייסגרו.'))return;
  try{
   learningStore.clearPlans();
   for(const key of ['inbox','tasks','profile','route','progress','adaptive-v1','auto-level','practice-rounds-v1','recent-prompts','topic-mastery-v1','accounts-v1','classroom-v1','session-v1','student-progress-v1'])learningStore.removeItem('mapal-'+key);
   learningStore.finishReset();
  }catch{$('eraseStatus').textContent='לא הצלחנו להשלים את המחיקה. בדקו את הגדרות האחסון של הדפדפן.'}
 };
 function lessonURL(){
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('lesson',[sel.grade,sel.subject,sel.topic,sel.level].join('-'));
  if(target)url.searchParams.set('goal',target);
  return url.href;
 }
 $('copyLesson').onclick=async()=>{
  const url=lessonURL(),field=$('lessonURL');
  try{await navigator.clipboard.writeText(url);$('copyStatus').textContent='הקישור הועתק'}
  catch{field.value=url;field.hidden=false;field.select();$('copyStatus').textContent='העתיקו את הקישור המסומן'}
 };
 function sharedLesson(){
  const params=new URLSearchParams(location.search),value=params.get('lesson'),goal=Number(params.get('goal'));
  if(!value)return;
  const clearLink=()=>history.replaceState(null,'',location.pathname+(guestMode?'?guest=1':'')+'#learn');
  if(location.hash!=='#learn')return;
  const task=params.has('goal');
  if(/^\d{1,2}-\d{1,3}-\d{1,3}-[123]$/.test(value)&&
     (!task||params.getAll('goal').length===1&&[60,80,100].includes(goal))){
   const [g,j,k,l]=value.split('-').map(Number);
   const course=g>=1&&g<=12&&subjectsFor(g)[j];
   if(course?.topics?.[k]){
    function enter(){
     clearLink();
     const existing=inbox.find(a=>a.grade===g&&a.subject===j&&a.topic===k&&(a.assignedLevel||a.level)===l&&a.goal===goal);
     if(existing){resumeTask(existing);return}
     grade=g;level=l;subject=j;draw();openTopic(j,k,task?goal:null);
    }
    if(!task||guestMode){enter();return}
    // Do not mount a lesson or reveal an earlier attempt until the learner chooses.
    const gate=document.createElement('dialog');
    gate.id='taskEntry';
    gate.setAttribute('aria-labelledby','taskTitle');
    gate.setAttribute('aria-describedby','taskInfo taskPrivacy');
    gate.innerHTML=`
     <strong>משימה מהמורה</strong>
     <h2 id="taskTitle">${esc(course.topics[k])}</h2>
     <p id="taskInfo">${esc(course.name)} · כיתה ${GRADE_NAMES[g-1]} · רמה ${LEVELS[l]} · יעד ${goal}%</p>
     <p id="taskPrivacy">במחשב משותף כדאי להיכנס כאורח. התשובות יימחקו ברענון או בסיום.</p>
     <button id="taskGuest" autofocus>כניסה כאורח</button>
     <button id="taskPersonal">כניסה ושמירה בדפדפן הזה</button>
     <small>במצב שמירה, מי שמשתמש בדפדפן הזה יוכל לראות את ההתקדמות.</small>
     <p role="status" id="taskMessage"></p>
     <button id="taskCancel">חזרה לדף הבית</button>`;
    document.body.append(gate);
    $('taskGuest').onclick=()=>{
     const url=new URL(location.pathname,location.origin);
     url.search=new URLSearchParams({guest:'1',lesson:value,goal}).toString();
     url.hash='learn';
     location.replace(url.href);
    };
    $('taskPersonal').onclick=()=>{
     try{
      const probe='mapal-check-'+Date.now();
      learningStore.setItem(probe,'1');
      learningStore.removeItem(probe);
     }catch{
      $('taskMessage').textContent='השמירה חסומה. אפשר לפתוח את המשימה כאורח.';
      $('taskGuest').focus();
      return;
     }
     gate.close();gate.remove();enter();
    };
    function cancel(){
     clearLink();gate.close();gate.remove();
     window.mapalShowView('home');
     $('begin').focus({preventScroll:true});
    }
    gate.oncancel=e=>{e.preventDefault();cancel()};
    $('taskCancel').onclick=cancel;
    gate.showModal();
    return;
   }
  }
  clearLink();
  $('studio').insertAdjacentHTML('afterbegin','<p role="alert">השיעור בקישור אינו זמין. אפשר לבחור נושא מהרשימה.</p>');
 }
 const profile=read('mapal-profile');
 let registered=GRADE_NAMES[profile.grade-1]&&LEVELS[profile.level];
 $('regGrade').innerHTML=$('year').innerHTML;
 $('regLevel').innerHTML=$('difficulty').innerHTML;
 $('regGrade').value=registered?profile.grade:1;
 $('regLevel').value=registered?profile.level:level;
 if(registered){
  $('regSubmit').textContent=guestMode?'בחירה זמנית':'עדכון הפרופיל';
  $('regStatus').textContent=guestMode?'הבחירה זמנית עד לרענון או לסיום.':'פרופיל הלמידה שמור בדפדפן הזה.';
  grade=profile.grade;level=profile.level;
 }
 const profileContinue=$('profileContinue');
 profileContinue.hidden=!registered;
 function invalidateChoice(){
  profileContinue.hidden=true;
  $('temporaryStudy').setAttribute('aria-describedby','temporaryHelp');
  $('regStatus').textContent=guestMode?'לחצו על ״בחירה זמנית״ כדי להשתמש בבחירה החדשה.':'הבחירה החדשה עדיין לא נשמרה.';
 }
 $('profile').addEventListener('change',invalidateChoice);
 const temporaryStudy=$('temporaryStudy');
 temporaryStudy.hidden=guestMode;
 temporaryStudy.onclick=()=>{
  location.replace(location.pathname+'?guest=1#temporary-'+$('regGrade').value+'-'+$('regLevel').value);
 };
 $('profile').onsubmit=e=>{
  e.preventDefault();
  const data={grade:+$('regGrade').value,level:+$('regLevel').value};
  try{
   learningStore.setItem('mapal-profile',JSON.stringify(data));
   learningStore.removeItem('mapal-route');
  }catch{
   profileContinue.hidden=true;
   $('regStatus').textContent='השמירה חסומה. לחצו על ״להתחיל בלי לשמור״ כדי ללמוד בכיתה וברמה שבחרתם עד לרענון הדף.';
   temporaryStudy.setAttribute('aria-describedby','regStatus temporaryHelp');
   temporaryStudy.focus();
   return;
  }
  temporaryStudy.setAttribute('aria-describedby','temporaryHelp');
  profileContinue.hidden=false;
  registered=true;Object.assign(profile,data);grade=data.grade;level=data.level;subject=null;delete last.grade;
  $('back').click();
  $('regStatus').textContent=guestMode?'הבחירה זמנית עד לרענון או לסיום.':'הפרופיל נשמר. אפשר לעבור ללמידה.';
  $('regSubmit').textContent=guestMode?'בחירה זמנית':'עדכון הפרופיל';
  profileContinue.focus();
 };
 setupTeacher();
 $('year').prepend(new Option('בחירת כיתה','0'));
 function home(){
  if(!$('controls').hidden){clearInterval(examTimer);panel.hidden=$('exam').hidden=$('controls').hidden=true;$('studio').hidden=false}
  pending='';subject=null;grade=registered?profile.grade:0;$('lookup').value='';draw();
 }
 document.querySelector('[data-view="learn"]').addEventListener('click',home);
 $('begin').onclick=()=>{
  document.querySelector('[data-view="learn"]').click();
  $('year').focus({preventScroll:true});
 };
 draw();sharedLesson();
 if(!$("controls").hidden)requestAnimationFrame(()=>{
  if(!$("controls").hidden)$("steps").scrollIntoView({block:"start",behavior:"instant"});
 });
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

function copySummary(button,text){
 navigator.clipboard?.writeText(text).then(()=>button.textContent='הועתק').catch(()=>window.prompt('העתיקו את הטקסט',text));
 if(!navigator.clipboard)window.prompt('העתיקו את הטקסט',text);
}

function setupTeacher(){
 const el=id=>document.getElementById(id);
 const g=el('tGrade'),s=el('tSubject'),t=el('tTopic'),l=el('tLevel'),goal=el('tGoal');
 g.innerHTML=el('year').innerHTML;l.innerHTML=el('difficulty').innerHTML;l.value=2;
 const fill=(field,items)=>field.replaceChildren(...items.map((v,i)=>new Option(v,i)));
 function subjects(){fill(s,subjectsFor(+g.value).map(x=>x.name));topics()}
 function topics(){fill(t,subjectsFor(+g.value)[+s.value].topics);preview()}
 function selection(){return [+g.value,+s.value,+t.value,+l.value,parseInt(goal.value)]}
 function describe([grade,subject,topic,level,pct]){
  const course=subjectsFor(grade)[subject];
  return 'כיתה '+GRADE_NAMES[grade-1]+' · '+course.name+' · '+course.topics[topic]+' · רמה '+LEVELS[level]+' · יעד '+pct+'%';
 }
 function preview(){
  el('previewTask').textContent=describe(selection());
  const [grade,subject,topic]=selection(),course=subjectsFor(grade)[subject];
  const example=document.createElement('p');
  const name=course.topics[topic],key=[bandOf(grade),course.name,name].join('|');
  const firstAdd=grade===1&&course.name==='חשבון'&&name==='חיבור וחיסור';
  const math=course.name==='חשבון'&&earlyMath(grade,name,+l.value);
  const en=firstAdd?additionLesson():math||workedExample(key,ENRICH[key]);
  example.textContent=en?.exp?.split('. ')[0]||'אבחון, הסבר, התנסות ותרגול';
  const prompt=applications.get(key+(firstAdd?'|1':''));
  if(prompt){
   const task=document.createElement('p');task.textContent='משימת יישום · '+prompt[0];
   el('previewTask').append(task);
  }
  el('previewTask').append(example);
 }
 g.onchange=subjects;s.onchange=topics;t.onchange=l.onchange=goal.onchange=preview;subjects();
 let tasks=[];
 try{tasks=JSON.parse(learningStore.getItem('mapal-tasks')||'[]').filter(a=>Array.isArray(a)&&a.every(Number.isInteger)&&a[0]>=1&&a[0]<=12&&subjectsFor(a[0])[a[1]]?.topics[a[2]]&&LEVELS[a[3]]&&[60,80,100].includes(a[4]))}catch{}
 function save(){
  try{learningStore.setItem('mapal-tasks',JSON.stringify(tasks));el('taskStatus').textContent=guestMode?'המשימה זמינה עד לרענון או לסיום.':'השינויים נשמרו במכשיר.'}
  catch{el('taskStatus').textContent='השמירה חסומה. המשימה זמינה עד לסגירת הדף.'}
  render();
 }
 function render(){
  const list=el('taskList');list.textContent=tasks.length?'':'כאן יופיעו המשימות שתשמרו.';
  tasks.forEach((a,i)=>{
   const card=document.createElement('div'),copy=document.createElement('button'),remove=document.createElement('button');
   const url=new URL(location.pathname,location.origin);
   url.searchParams.set('lesson',a.slice(0,4).join('-'));url.searchParams.set('goal',a[4]);
   card.textContent=describe(a);copy.textContent='העתקת קישור';remove.textContent='הסרה מהרשימה';
   copy.onclick=()=>copySummary(copy,url.href);
   remove.onclick=()=>{tasks.splice(i,1);save()};
   card.append(document.createElement('br'),copy,remove);list.append(card);
  });
 }
 el('taskBuilder').onsubmit=e=>{
  e.preventDefault();const a=selection();
  tasks=[a,...tasks.filter(x=>x.join()!=a.join())];save();
 };
 render();
}

function installCoach({panel,practice,questions,stage,level,target,topic,change,adapt}){
 const header=document.createElement('p');
 header.className='taskGoal';
 header.textContent=(target?'משימת מורה · יעד בתרגול '+target+'% · ':'')+'רמה '+LEVELS[level]+(adapt?' · רמה מותאמת':'');
 panel.querySelector('h3').after(header);
 function button(box,text,action){
  const b=document.createElement('button');b.textContent=text;b.onclick=action;box.append(b);
 }
 function advise(box,items,initial){
  const done=items.filter(q=>q.dataset.done);
  const correct=done.filter(q=>!q.querySelector('.wrong')).length;
  const rate=correct/done.length;
  const skillCounts=new Map();
  for(const q of done)skillCounts.set(q.dataset.skill,(skillCounts.get(q.dataset.skill)||0)+1);
  const evidence=initial?done.length>=6&&[...skillCounts.values()].filter(n=>n>=2).length>=2:done.length>=3;
  const delta=!evidence?0:rate<0.5?-1:rate>=0.8?1:0;
  const recommended=Math.max(1,Math.min(3,level+delta));
  box.textContent=correct+' מתוך '+done.length+' תשובות נכונות. ';
  if(!initial&&!evidence&&done.length<items.length){box.textContent='';return}
  if(initial&&!evidence){
   box.append(sel.grade<=6?'נמשיך ברמה שבחרתם. אחרי עוד כמה שאלות נוכל להציע רמה מתאימה.':'אין די תשובות כדי לשנות רמה. נמשיך ברמה שבחרתם.');
   return;
  }
  if(initial&&adapt&&recommended!==level){
   adapt(recommended);
   box.append('בהמשך לשיעור נעבור אוטומטית לרמה '+LEVELS[recommended]+'. ');
   button(box,'להישאר ברמה '+LEVELS[level],()=>{
    adapt(null);box.textContent=correct+' מתוך '+done.length+' תשובות נכונות. נשארים ברמה '+LEVELS[level]+'.';
   });
   return;
  }
  if(recommended!==level){
   box.append('כדאי לנסות רמה '+LEVELS[recommended]+'. שינוי הרמה יפתח את ההסבר ויתחיל תרגול חדש.');
   button(box,'מעבר לרמה '+LEVELS[recommended],()=>change(recommended));
   }else if(!evidence)box.append('כדאי להשלים גם את משימת היישום ולהשוות לפתרון לפני שינוי רמה.');
  else box.append(rate<0.5?'כדאי לחזור לדוגמה ולנסות שוב.':'אפשר להמשיך ברמה הנוכחית.');
  if(initial)return;
  if(rate<1&&done.length===items.length){
   button(box,'חזרה להסבר',()=>stage(1));
  }
  if(done.length===items.length){
   const summary='כיתה '+GRADE_NAMES[sel.grade-1]+' · '+subjectsFor(sel.grade)[sel.subject].name+' · '+topic+' · רמה '+LEVELS[level]+' · '+correct+'/'+done.length+' בתרגול'+(target?' · יעד '+target+'% '+(rate*100>=target?'הושג':'טרם הושג'):'');
   if(target)box.append(document.createElement('br'),document.createTextNode(summary));
   button(box,'העתקת סיכום למורה',()=>copySummary(box.lastElementChild,summary));
  }
 }
 panel.querySelector('.stageExplain').addEventListener('probecomplete',e=>{
  const diag=[...e.target.querySelectorAll('.diagQ')];
  advise(e.target.querySelector('.diagResult'),diag,true);
 });
 const out=document.createElement('div');out.className='coach';out.setAttribute('role','status');
 (practice.querySelector('.pager')||questions.at(-1)||practice.querySelector('.practiceCounter')).after(out);
 if(questions.some(q=>q.dataset.done))advise(out,questions,false);
 function reflect(q){
  if(!q.querySelector('.wrong')||q.querySelector('.reflection'))return;
  const correction=document.createElement('details');
  correction.className='reflection';
  const right=q.querySelector('.correct').textContent;
  const wrong=q.querySelector('.wrong').textContent;
  const task=level===1?'איזה פרט עוזר לבחור ב״'+right+'״?':
   level===2?'מה עזר לכם להבין מדוע ״'+wrong+'״ אינה התשובה המתאימה?':
   'מה צריך לשנות בשאלה כדי ש״'+wrong+'״ תתאים? אם זה בלתי אפשרי, הסבירו למה.';
  correction.innerHTML='<summary>מתקנים ומסבירים במילים שלנו</summary><label>'+esc(task)+'<textarea rows="3"></textarea></label><small>אפשר גם לענות בעל פה. התיקון לא נשמר ולא משנה את הציון.</small>';
  q.append(correction);
 }
 for(const q of questions){
  const hint=document.createElement('details');
  hint.className='practiceHint';
  const opts=[...q.querySelectorAll('.opt')];
  const correct=opts.find(o=>o.dataset.a===o.dataset.oi);
  const clue=itemHelp(q.querySelector('p b').textContent,correct.textContent).hint;
  // If there is no worked hint, eliminate one actual distractor.
  const wrong=opts.find(o=>o!==correct);
  if(clue||opts.length>2){
   hint.innerHTML='<summary>רמז</summary><p>'+esc(clue||'אפשר לפסול את האפשרות ״'+wrong.textContent+'״.')+'</p>';
   q.querySelector('p').after(hint);
  }
  reflect(q);
  q.addEventListener('click',e=>{
   if(!e.target.closest('.opt'))return;
   reflect(q);
   advise(out,questions,false);
  });
 }
}
