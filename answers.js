// Kept separate from scoring. All supplied content is rendered as text.
function answerGuide(q, picked, reminder=''){
 const card=document.createElement('details');
 card.className='answerGuide';
 const summary=document.createElement('summary');
 summary.textContent='הסבר את התשובה';
 card.append(summary);
 function line(title,value){
  if(!value)return;
  const row=document.createElement('div'),label=document.createElement('strong'),text=document.createElement('bdi');
  label.textContent=title; text.textContent=value;
  row.append(label,' ',text);card.append(row);
 }
 const answer=String(q.opts[q.a]);
 const math=String(q.q).match(/(\d+)\s*([+×−÷])\s*(\d+)\s*\?$/);
 let check='';
 if(math){
  const [,a,op,b]=math;
  const inverse={'+':'−','−':'+','×':'÷','÷':'×'}[op];
  if(Number.isFinite(Number(answer)) && Number(b)>0)
   check='נבצע את הפעולה ההפוכה ונקבל את המספר הראשון. ⁦'+answer+' '+inverse+' '+b+' = '+a+'⁩';
 }
 line('התשובה הנכונה היא',answer);
 line('איך מגיעים אליה?',q.why||reminder);
 if(q.passage)line('נחזור לקטע ונחפש את הרמז',q.passage);
 if(q.matches){
  line('איך מבדילים בין האפשרויות?',q.skill);
  for(const [name,prompt] of q.matches)if(String(name)!==answer)line(prompt,name);
 }
 if(check)line('איך נבדוק?',check);
 else if(reminder&&q.why&&reminder!==q.why)line('מה כדאי לזכור?',reminder);
 if(picked!=null&&String(picked)!==answer)
  line('בחרתם ב־'+picked+'.','מה צריך להשתנות בשאלה כדי שהבחירה שלכם תתאים?');
 return card;
}
function explainChoice(box){
 if(box.querySelector('.answerGuide'))return;
 const right=box.querySelector('.opt.correct');
 if(!right)return;
 const s=subjectsFor(sel.grade)[sel.subject];
 const q={q:box.querySelector('p b').textContent,opts:[right.textContent],a:0,why:right.dataset.why};
 box.querySelector('.feedback').after(answerGuide(q,box.querySelector('.wrong')?.textContent,approachOf(s,s.topics[sel.topic]).reminder));
}
