// One local learner per browser profile. No names, prompts or free text in the report.
(() => {
 const $=id=>document.getElementById(id);
 const list=$('growthTopic'),role=$('growthRole');
 function resolve(r){
  if(!r||!Number.isInteger(r.grade)||r.grade<1||r.grade>12||![1,2,3].includes(r.level))return;
  const subjects=subjectsFor(r.grade),j=subjects.findIndex(s=>s.name===r.subject);
  const k=subjects[j]?.topics.indexOf(r.topic);
  if(j>=0&&k>=0)return [r.grade,j,k,r.level];
 }
 const valid=r=>resolve(r)&&['תרגול','מבחן'].includes(r.kind)&&
  Number.isInteger(r.total)&&r.total>0&&Number.isInteger(r.hits)&&r.hits>=0&&r.hits<=r.total&&
  Array.isArray(r.last)&&r.last.length===Math.min(6,r.total)&&r.last.every(x=>x===0||x===1);
 state.growth=Array.isArray(saved?.growth)?saved.growth.filter(valid):[];
 const rows=state.growth;
 const label=r=>r.subject+' · '+r.topic+' · כיתה '+GRADE_NAMES[r.grade-1]+' · '+LEVELS[r.level]+' · '+r.kind;
 const sum=xs=>xs.reduce((a,b)=>a+b,0);
 const score=r=>r.hits+' מתוך '+r.total+' נכונות';
 function feedback(r){
  const who=role.value,latest=r.last.slice(-3),now=sum(latest),before=sum(r.last.slice(0,3));
  const trend=r.last.length<6?'אחרי 6 תשובות בנושא וברמה האלה נוכל להשוות בין שני סבבים.':
   (now>before?'שיפור':now<before?'ירידה':'ללא שינוי')+' · קודם '+before+' מתוך 3, עכשיו '+now+' מתוך 3.';
  const best=rows.find(x=>x.grade===r.grade&&x.subject===r.subject&&x.level===r.level&&x.kind===r.kind&&x!==r&&x.total>=3&&x.hits/x.total>=0.8);
  const keep=latest.length===1&&now?'עניתם נכון על השאלה הראשונה בנושא '+r.topic+'.':now? 'ב'+r.topic+' הצלחתם ב־'+now+' מתוך '+latest.length+' התשובות האחרונות.':
   best?best.topic+' · '+score(best)+'.':'כבר התחלתם לתרגל. עוד אין מספיק הצלחות לזיהוי חוזקה.';
  const perfect=now===3, missed=latest.length-now;
  const tip=/שבר/.test(r.topic)?'ציירו את השבר וסמנו כמה חלקים לקחנו.':
   /מילוליות/.test(r.topic)?'סמנו מה ידוע ומה צריך למצוא לפני בחירת הפעולה.':
   /קריאה|הבנת הנקרא/.test(r.topic)?'מצאו בטקסט משפט שמוכיח את התשובה.':
   /משוואות/.test(r.topic)?'הציבו את הפתרון ובדקו ששני האגפים שווים.':
   /אנגלית/.test(r.subject)?'קראו את המשפט המלא וחפשו רמזים לזמן ולמשמעות.':
   'השוו את הדרך שלכם להסבר וחפשו את הצעד שהשתנה.';
  const improve=latest.length===1&&missed?tip:missed?'ב'+r.topic+' היו '+missed+' טעויות ב־'+latest.length+' התשובות האחרונות. '+tip:
    perfect?'נסו להסביר את הפתרון גם בשאלה חדשה.':'נבדוק אם ההצלחה חוזרת בעוד שאלות.';
  const action=perfect?{
   student:'פתרו שאלה חדשה בלי רמז והסבירו איך הגעתם לתשובה.',
   parent:'בקשו מהילד ללמד אתכם איך פותרים שאלה חדשה. שאלו איך בדק את התשובה.',
   teacher:'תנו משימת יישום חדשה ובקשו נימוק. בדקו גם את הדרך.'
  }:{
   student:'פתחו את ההסבר, פתרו דוגמה אחת ואז נסו לענות נכון על 2 מתוך 3 שאלות.',
   parent:'עברו יחד על דוגמה אחת. בקשו מהילד לנסות לבד 3 שאלות. היעד הוא 2 תשובות נכונות.',
   teacher:'הדגימו פתרון אחד ובקשו הסבר במילים של התלמיד. תנו 3 שאלות ובדקו אם לפחות 2 נפתרו נכון.'
  };
  return [['מגמה',trend],['לשימור',keep],['לשיפור',improve],['הצעד הבא',action[who]]];
 }
 function draw(){
  const r=rows[+list.value];
  $('growthEmpty').hidden=!!r;
  $('growthDetail').hidden=!r;
  if(!r)return;
  $('growthScore').textContent=r.hits*10+' נקודות · '+score(r);
  $('growthTask').hidden=role.value!=='teacher';
  const body=$('growthBody');
  body.replaceChildren();
  for(const [title,text] of feedback(r)){
   const block=document.createElement('div'),heading=document.createElement('strong');
   heading.textContent=title;block.append(heading,document.createTextNode(text));body.append(block);
  }
  const url=new URL(location.pathname,location.origin);
  if(guestMode)url.searchParams.set('guest','1');
  url.searchParams.set('lesson',resolve(r).join('-'));
  url.hash='learn';
  $('growthNext').href=url.href;
  $('growthNext').textContent='לתרגול בנושא '+r.topic+' ←';
 }
 function refresh(){
  list.replaceChildren(...rows.map((r,i)=>new Option(label(r),i)));
  $('growthTotal').textContent=state.points+' נקודות';
  draw();
 }
 window.trackGrowth=(ctx,box,right)=>{
  const kind=box.closest('#examBox')?'מבחן':'תרגול';
  const course=subjectsFor(ctx.grade).find(s=>s.name===ctx.subject);
  const prompt=box.querySelector('p b').textContent;
  const mixed=course?.topics.find(t=>prompt.startsWith('חזרה מעורבת · '+t+': '));
  const {grade,subject,level}=ctx,topic=mixed||ctx.topic;
  const i=rows.findIndex(r=>r.grade===grade&&r.subject===subject&&r.topic===topic&&r.level===level&&r.kind===kind);
  const r=i<0?{grade,subject,topic,level,kind,total:0,hits:0,last:[]}:rows.splice(i,1)[0];
  if(!resolve(r))return;
  r.total++;r.hits+=Number(right);r.last.push(Number(right));r.last=r.last.slice(-6);
  rows.unshift(r);
  refresh();
 };
 list.onchange=role.onchange=draw;
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-growth],[data-view=progress]');
  if(button){role.value=button.dataset.growth||'student';draw()}
 },true);
 $('growthTask').onclick=()=>{
  const selection=resolve(rows[+list.value]);
  ['tGrade','tSubject','tTopic','tLevel'].forEach((id,i)=>{
   $(id).value=selection[i];
   $(id).dispatchEvent(new Event('change'));
  });
  window.mapalShowView('classroom',$('taskBuilder'));
  $('tGrade').focus({preventScroll:true});
 };
 $('growthDownload').onclick=()=>{
  const r=rows[+list.value];
  if(!r)return;
  if(guestMode && !window.confirm('הדוח יישאר במכשיר גם אחרי היציאה ממצב אורח. מי שמשתמש במכשיר יוכל לראות את הציון והמשוב. להוריד את הדוח?'))return;
  const text=['מפ״ל · דוח למידה · '+new Date().toLocaleDateString('he-IL'),label(r),$('growthScore').textContent,
   ...feedback(r).map(pair=>pair.join(' — '))].join('\n');
  const file=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=file;a.download='mapal-progress.txt';a.click();
  setTimeout(()=>URL.revokeObjectURL(file),30000);
 };
 $('growthNote').textContent=guestMode?'מצב אורח · הנתונים יימחקו ברענון. קובץ שהורדתם יישאר במכשיר.':'הנתונים משותפים למי שמשתמש באותו פרופיל דפדפן. לכל תלמיד מומלץ פרופיל דפדפן משלו.';
 refresh();
})();
