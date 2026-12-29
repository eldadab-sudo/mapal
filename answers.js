// Keep complete sentences and calculations together. Extra context is optional.
function shortSolution(container,reason,tag='div'){
 const text=String(reason||'').trim();
 if(!text)return;
 const sentences=text.split(/(?<=[.!?])\s+(?=[^0-9])/u);
 let main=sentences.shift();
 while(sentences.length && (main.length<15 || main.length+sentences[0].length<85))
  main+=' '+sentences.shift();
 function add(parent,value){
  const line=document.createElement(tag);
  line.dir='auto';line.textContent=value;parent.append(line);
 }
 add(container,main);
 if(sentences.length){
  const more=document.createElement('details'),label=document.createElement('summary');
  label.textContent='עוד הסבר';more.append(label);
  add(more,sentences.join(' '));container.append(more);
 }
}

function answerGuide(q){
 const card=document.createElement('details');
 card.className='answerGuide';
 const summary=document.createElement('summary');
 summary.textContent='הסבר את התשובה';
 card.append(summary);
 const answer=String(q.opts[q.a]);
 const why=itemHelp(q.q,answer).why||String(q.why||'').trim();
 const result=document.createElement('strong');
 const value=document.createElement('bdi');
 const sentence=String(q.q).match(/(?:Choose the correct word|Complete the dialogue): (.*___.*)$/);
 value.textContent=sentence?sentence[1].replace('___',()=>answer):answer;
 result.append(value);
 if(!why.includes('= '+answer+'⁩'))card.append(result);
 // Never hide the part that connects the reasoning to the result.
 const explanation=document.createElement('div');
 explanation.dir='auto';explanation.textContent=why;
 card.append(explanation);
 return card;
}

function explainChoice(box){
 if(box.querySelector('.answerGuide'))return;
 const right=box.querySelector('.opt.correct');
 if(!right)return;
 const q={q:box.querySelector('p b').textContent,opts:[right.textContent],a:0,why:right.dataset.why};
 box.querySelector('.feedback').after(answerGuide(q));
}
// Resolve from the item itself, including mixed review and shuffled options.
function itemHelp(prompt,answer){
 const text=String(prompt).replace(/[\u200e\u200f\u2066-\u2069]/g,'').trim();
 const eq=s=>'⁦'+s+'⁩';
 const sum=text.match(/כמה זה (\d+)\/(\d+)\s*\+\s*(\d+)\/\2\?$/);
 if(sum){
  const [,a,d,b]=sum.map(Number),result=(a+b)+'/'+d;
  if(result===answer)return {
   hint:'שני השברים מחולקים לחלקים בגודל '+eq('1/'+d)+'. כמה חלקים יש יחד?',
   why:'מחברים '+eq(a+' + '+b+' = '+(a+b))+' חלקים באותו גודל. '+eq(a+'/'+d+' + '+b+'/'+d+' = '+result)
  };
 }
 const comparison=text.match(/איזה שבר גדול יותר, (\d+)\/(\d+) או (\d+)\/\2\?$/);
 if(comparison){
  const [,a,d,b]=comparison.map(Number),hi=Math.max(a,b),lo=Math.min(a,b);
  if(hi!==lo&&answer===hi+'/'+d)return {
   hint:'החלקים באותו גודל. השוו בין '+a+' חלקים ל־'+b+'.',
   why:'כל חלק הוא '+eq('1/'+d)+'. לכן '+hi+' חלקים גדולים יחד מ־'+lo+'. '+eq(hi+'/'+d+' > '+lo+'/'+d)
  };
 }
 const of=text.match(/כמה הם (\d+)\/(\d+) של (\d+)\?$/);
 if(of){
  const [,n,d,total]=of.map(Number),part=total/d;
  if(n*part===Number(answer))return {
   hint:'כדי למצוא '+eq('1/'+d)+' מתוך '+total+', חלקו '+total+' ב־'+d+'.',
   why:eq('1/'+d)+' מתוך '+total+' הוא '+eq(total+' ÷ '+d+' = '+part)+(n===1?'.':'. לוקחים '+n+' חלקים. '+eq(part+' × '+n+' = '+answer))
  };
 }
 const missing=text.match(/איזה מספר נוסיף ל־(\d+) כדי לקבל (\d+)\?/);
 if(missing){
  const [,a,b]=missing;
  if(+b-a===Number(answer))return {hint:'מה המרחק מ־'+a+' עד '+b+'?',why:'מוצאים את ההפרש. '+eq(b+' − '+a+' = '+answer)+'. נבדוק בחיבור. '+eq(a+' + '+answer+' = '+b)};
 }
 const average=text.match(/מהו הממוצע של המספרים ([0-9, ]+)\?$/);
 if(average){
  const values=average[1].split(',').map(Number);
  const total=values.reduce((a,b)=>a+b,0);
  if(total/values.length===Number(answer))return {hint:'חברו את '+values.length+' המספרים.',why:'מחברים את כל המספרים ומחלקים במספרם. '+eq('('+values.join(' + ')+') ÷ '+values.length+' = '+answer)};
 }
 const known=[
  ['רדיוס עיגול 6 ס״מ. מה הקוטר?','הקוטר הוא שני רדיוסים. ⁦2 × 6 = 12⁩ ס״מ.'],
  ['מה הנגזרת של x^2?','החזקה 2 עוברת למקדם ויורדת ל־1. ⁦2 × x¹ = 2x⁩.'],
  ['מהו הערך של 2 בחזקת מינוס 3?','לוקחים את ההופכי של ⁦2³⁩. ⁦2⁻³ = 1/2³ = 1/8⁩.'],
  ['מהי נקודת המינימום של y=x²+4?','הערך הקטן ביותר של ⁦x²⁩ הוא 0. כשמציבים ⁦x = 0⁩ מקבלים ⁦y = 0 + 4 = 4⁩.'],
  ['פירוק x²-9 לגורמים הוא','כותבים 9 כריבוע של 3. ⁦x² − 3² = (x − 3)(x + 3)⁩.'],
  ['מה הסיכוי לקבל 6 בהטלת קובייה הוגנת?','רק פאה אחת מתוך שש מראה 6, ולכן הסיכוי הוא ⁦1/6⁩.'],
  ['כמה זה 356+127?','מפרקים 127 למאה ועוד 27. ⁦356 + 100 = 456⁩ ואז ⁦456 + 27 = 483⁩.'],
  ['כמה זה 700−258?','מורידים תחילה 200 ואז 58. ⁦700 − 200 = 500⁩ ואז ⁦500 − 58 = 442⁩.'],
  ['כמה זה 5.2−1.8?','נחסר 2 ונחזיר 0.2. ⁦5.2 − 2 + 0.2 = 3.4⁩.'],
  ['כמה זה 15×8?','מפרקים את 15 לעשר ועוד חמש. ⁦10 × 8 + 5 × 8 = 80 + 40 = 120⁩.']
 ];
 const match=known.find(([suffix])=>text.endsWith(suffix));
 if(match)return {why:match[1]};
 return {};
}
