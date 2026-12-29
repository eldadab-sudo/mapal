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
 summary.textContent='הסבר את התרגיל הזה, צעד אחר צעד';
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
 explanation.dir='auto';
 const cleanQ=String(q.q).replace(/^בנושא [^:]+:\s*/,'').replace(/^חזרה מעורבת · [^:]+:\s*/,'');
 explanation.textContent=why?('בתרגיל הזה: '+cleanQ+' '+why):('בתרגיל הזה: '+cleanQ+' התשובה הנכונה היא '+answer+'. בודקים: מציבים את '+answer+' בתרגיל ורואים שהוא מתקיים, ואילו שאר האפשרויות אינן מקיימות אותו.');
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

 // ---- general solvers: explain THIS exercise with its own numbers ----
 const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
 const simp=(n,d)=>{const g=gcd(n,d)||1;return [n/g,d/g]};
 const frac=(n,d)=>{const [a,b]=simp(n,d);return b===1?String(a):a+'/'+b};
 let m;
 // fraction + / - with any denominators
 m=text.match(/(\d+)\/(\d+)\s*([+\-−])\s*(\d+)\/(\d+)/);
 if(m){
  const [,a,b,op,c,d]=m.map((v,i)=>i===3?v:Number(v));
  const lcm=b*d/gcd(b,d),a2=a*(lcm/b),c2=c*(lcm/d);
  const rn=op==='+'?a2+c2:a2-c2,result=frac(rn,lcm);
  if(result===answer||rn+'/'+lcm===answer)return{
   hint:'קודם מביאים את שני השברים למכנה משותף '+lcm+'.',
   why:'בתרגיל הזה המכנים הם '+b+' ו־'+d+', והמכנה המשותף הוא '+lcm+'. מרחיבים: '+eq(a+'/'+b+' = '+a2+'/'+lcm)+' וגם '+eq(c+'/'+d+' = '+c2+'/'+lcm)+'. עכשיו החלקים באותו גודל, אז '+(op==='+'?'מחברים':'מחסרים')+' רק את המונים: '+eq(a2+' '+op+' '+c2+' = '+rn)+'. מתקבל '+eq(rn+'/'+lcm)+(result!==rn+'/'+lcm?', ואחרי צמצום '+eq(result):'')+'.'};
 }
 // fraction x fraction, fraction / fraction
 m=text.match(/(\d+)\/(\d+)\s*([×x*÷:])\s*(\d+)\/(\d+)/);
 if(m){
  const a=+m[1],b=+m[2],op=m[3],c=+m[4],d=+m[5];
  const rn=op==='÷'||op===':'?a*d:a*c, rd=op==='÷'||op===':'?b*c:b*d, result=frac(rn,rd);
  if(result===answer||rn+'/'+rd===answer)return{
   hint:op==='÷'||op===':'?'בחלוקת שברים הופכים את השבר השני וכופלים.':'בכפל שברים כופלים מונה במונה ומכנה במכנה.',
   why:'בתרגיל הזה '+(op==='÷'||op===':'?'הופכים את '+eq(c+'/'+d)+' ל־'+eq(d+'/'+c)+' וכופלים: '+eq(a+'/'+b+' × '+d+'/'+c):'כופלים מונה במונה ומכנה במכנה: '+eq(a+' × '+c+' = '+rn)+' ו־'+eq(b+' × '+d+' = '+rd))+'. מתקבל '+eq(rn+'/'+rd)+(result!==rn+'/'+rd?', ואחרי צמצום '+eq(result):'')+'.'};
 }
 // simplify / equivalent fraction
 m=text.match(/(?:צמצמ|צמצם|הרחב)[^0-9]*(\d+)\/(\d+)/)||text.match(/(\d+)\/(\d+)\s*=\s*\?\/(\d+)/);
 if(m){
  const a=+m[1],b=+m[2];
  if(m[3]){const d=+m[3],k=d/b;if(Number.isInteger(k)&&a*k===Number(answer))return{hint:'המכנה גדל פי '+k+'.',why:'בתרגיל הזה המכנה '+b+' הפך ל־'+d+', כלומר הוכפל ב־'+k+'. כדי שהשבר לא ישתנה, מכפילים גם את המונה ב־'+k+': '+eq(a+' × '+k+' = '+answer)+'. לכן '+eq(a+'/'+b+' = '+answer+'/'+d)+'.'};}
  else{const g=gcd(a,b),result=frac(a,b);if(result===answer&&g>1)return{hint:'מחלקים מונה ומכנה באותו מספר.',why:'בתרגיל הזה גם '+a+' וגם '+b+' מתחלקים ב־'+g+'. מחלקים את שניהם: '+eq(a+' ÷ '+g+' = '+(a/g))+' ו־'+eq(b+' ÷ '+g+' = '+(b/g))+'. לכן '+eq(a+'/'+b+' = '+result)+', אותו שבר בדיוק, רק במספרים קטנים יותר.'};}
 }
 // compare fractions, any denominators
 m=text.match(/איזה שבר גדול יותר,?\s*(\d+)\/(\d+)\s*או\s*(\d+)\/(\d+)/);
 if(m){
  const a=+m[1],b=+m[2],c=+m[3],d=+m[4],lcm=b*d/gcd(b,d),a2=a*(lcm/b),c2=c*(lcm/d);
  const big=a2>c2?a+'/'+b:c+'/'+d;
  if(big===answer)return{hint:'מביאים למכנה משותף '+lcm+' ומשווים מונים.',
   why:'בתרגיל הזה מביאים את שני השברים למכנה '+lcm+': '+eq(a+'/'+b+' = '+a2+'/'+lcm)+' ו־'+eq(c+'/'+d+' = '+c2+'/'+lcm)+'. החלקים עכשיו באותו גודל, ו־'+Math.max(a2,c2)+' חלקים הם יותר מ־'+Math.min(a2,c2)+', לכן '+eq(big)+' גדול יותר.'};
 }
 // percent of a number / what percent
 m=text.match(/כמה הם?\s*(\d+(?:\.\d+)?)%\s*מ(?:תוך|־)?\s*(\d+(?:\.\d+)?)/);
 if(m){const pc=+m[1],total=+m[2],res=pc*total/100;
  if(Math.abs(res-Number(answer))<1e-9)return{hint:pc+'% פירושו '+pc+' מתוך 100.',
   why:'בתרגיל הזה מחשבים '+pc+'% מתוך '+total+': קודם מוצאים 1% שהוא '+eq(total+' ÷ 100 = '+(total/100))+', ואז מכפילים ב־'+pc+': '+eq((total/100)+' × '+pc+' = '+answer)+'.'};}
 // simple equation ax+b=c / ax-b=c / ax=c
 m=text.match(/(-?\d*)x\s*([+\-−])\s*(\d+)\s*=\s*(-?\d+)/);
 if(m){const a=m[1]===''?1:m[1]==='-'?-1:+m[1],b=(m[2]==='+'?1:-1)*+m[3],c=+m[4];
  if(a!==0&&Math.abs((c-b)/a-Number(answer))<1e-9)return{hint:'מעבירים את המספר החופשי לאגף השני.',
   why:'בתרגיל הזה מעבירים את '+(b>=0?b:'−'+(-b))+' לאגף ימין בסימן הפוך: '+eq(a+'x = '+c+' '+(b>=0?'− '+b:'+ '+(-b))+' = '+(c-b))+'. מחלקים ב־'+a+': '+eq('x = '+(c-b)+' ÷ '+a+' = '+answer)+'. בדיקה: מציבים '+answer+' במקום x והמשוואה מתקיימת.'};}
 // plain arithmetic: teach HOW to solve this exact exercise, step by step
 m=text.match(/(?:כמה זה\s*)?(-?\d+(?:\.\d+)?)\s*([+\-−×x*÷:])\s*(-?\d+(?:\.\d+)?)\s*(?:=|\?|$)/);
 if(m&&/כמה זה|^\s*-?\d/.test(text.replace(/^בנושא [^:]+:\s*/,''))){
  const a=+m[1],op=m[2],b=+m[3];
  const res=op==='+'?a+b:(op==='-'||op==='−')?a-b:(op==='÷'||op===':')?a/b:a*b;
  if(Math.abs(res-Number(answer))<1e-9){
   let steps='';
   if(op==='+'&&Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0){
    const big=Math.max(a,b),small=Math.min(a,b);
    if(small<=10&&big<20){
     const seq=[];for(let i=1;i<=small;i++)seq.push(big+i);
     steps='מתחילים מהמספר הגדול, '+big+', וסופרים קדימה '+small+' צעדים: '+seq.join(', ')+'. המספר האחרון שמגיעים אליו הוא התשובה: '+eq(answer)+'.';
     if(big<10&&big+small>10)steps+=' אפשר גם להשלים ל־10: '+eq(big+' + '+(10-big)+' = 10')+', נשארו '+(small-(10-big))+', ו־'+eq('10 + '+(small-(10-big))+' = '+answer)+'.';
    }else{
     const tens=Math.floor(b/10)*10,ones=b-tens;
     steps='מפרקים את '+b+' לעשרות ויחידות: '+eq(b+' = '+tens+' + '+ones)+'. קודם מוסיפים את העשרות: '+eq(a+' + '+tens+' = '+(a+tens))+'. אחר כך מוסיפים את היחידות: '+eq((a+tens)+' + '+ones+' = '+answer)+'.';
    }
   }else if((op==='-'||op==='−')&&Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0){
    if(b<=10&&a<20){
     const seq=[];for(let i=1;i<=b;i++)seq.push(a-i);
     steps='מתחילים מ־'+a+' וסופרים אחורה '+b+' צעדים: '+seq.join(', ')+'. המספר האחרון הוא התשובה: '+eq(answer)+'.';
     if(a>10&&a-b<10)steps+=' אפשר גם לרדת קודם ל־10: '+eq(a+' − '+(a-10)+' = 10')+', נשאר להוריד '+(b-(a-10))+', ו־'+eq('10 − '+(b-(a-10))+' = '+answer)+'.';
    }else{
     const tens=Math.floor(b/10)*10,ones=b-tens;
     steps='מפרקים את '+b+' לעשרות ויחידות: '+eq(b+' = '+tens+' + '+ones)+'. קודם מורידים את העשרות: '+eq(a+' − '+tens+' = '+(a-tens))+'. אחר כך מורידים את היחידות: '+eq((a-tens)+' − '+ones+' = '+answer)+'.';
    }
   }else if((op==='×'||op==='x'||op==='*')&&Number.isInteger(a)&&Number.isInteger(b)){
    if(b<=10&&a<=10){
     const parts=Array.from({length:b},()=>a);
     steps=eq(a+' × '+b)+' פירושו '+b+' קבוצות של '+a+'. מחברים: '+eq(parts.join(' + ')+' = '+answer)+'.';
    }else{
     const tens=Math.floor(a/10)*10,ones=a-tens;
     steps='מפרקים את '+a+' לעשרות ויחידות: '+eq(a+' = '+tens+' + '+ones)+'. מכפילים כל חלק ב־'+b+': '+eq(tens+' × '+b+' = '+(tens*b))+' ו־'+eq(ones+' × '+b+' = '+(ones*b))+'. מחברים: '+eq((tens*b)+' + '+(ones*b)+' = '+answer)+'.';
    }
   }else if((op==='÷'||op===':')&&b!==0){
    steps=eq(a+' ÷ '+b)+' שואל: כמה קבוצות של '+b+' נכנסות ב־'+a+'? בודקים בכפל: '+eq(b+' × '+answer+' = '+a)+', ולכן התשובה היא '+eq(answer)+'.';
   }else{
    steps='מחשבים צעד אחד בכל פעם: '+eq(a+' '+op+' '+b+' = '+answer)+'.';
   }
   return{hint:'נסו לספור צעד אחר צעד, כמו בהסבר.',why:'בתרגיל הזה פותרים כך: '+steps};
  }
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


// A child who is stuck gets the method for THIS exercise, before answering.
function methodHint(prompt,answer){
 const help=itemHelp(prompt,answer);
 if(help.why){
  // turn the worked solution into a guided method: same steps, final answer held back
  let t=help.why.replace(/^בתרגיל הזה פותרים כך: /,'').replace(/^בתרגיל הזה /,'');
  t=t.split('המספר האחרון')[0].split('ולכן התשובה')[0].split('התשובה היא')[0].split('התשובה:')[0].trim();if(t&&!/[.!?]$/.test(t))t+='.';
  return t+' עכשיו נסו לבחור את התשובה בעצמכם.';
 }
 return 'קראו את התרגיל לאט. מה בדיוק שואלים? חפשו את המספרים או המילים החשובות, פתרו צעד אחד בכל פעם, ואז בחרו את האפשרות שמתאימה למה שקיבלתם.';
}
function addStuckButtons(){
 document.querySelectorAll('.q:not([data-stuck]):not(:has(.stuckBtn))').forEach(box=>{
  const title=box.querySelector('p b'),opts=[...box.querySelectorAll('.opt')];
  if(!title||!opts.length)return;
  box.dataset.stuck='1';
  const right=opts.find(o=>+o.getAttribute('data-oi')===+o.getAttribute('data-a'));
  const btn=document.createElement('button');
  btn.type='button';btn.className='cta alt stuckBtn';
  btn.textContent='אני לא יודע/ת — איך פותרים את התרגיל הזה?';
  const panel=document.createElement('div');
  panel.className='adapt stuckPanel';panel.hidden=true;
  btn.onclick=()=>{
   panel.hidden=!panel.hidden;
   if(!panel.hidden&&!panel.textContent)
    panel.textContent=methodHint(title.textContent,right?right.textContent:'');
  };
  box.append(btn,panel);
 });
}
if(window.MutationObserver){
 const mo=new MutationObserver(()=>{try{addStuckButtons()}catch(e){}});
 const start=()=>{if(document.body)mo.observe(document.body,{childList:true,subtree:true});addStuckButtons();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
}

function toggleStuck(btn){
 const box=btn.closest('.q');if(!box)return;
 const panel=box.querySelector('.stuckPanel');if(!panel)return;
 panel.hidden=!panel.hidden;
 if(!panel.hidden&&!panel.textContent){
  const title=box.querySelector('p b');
  const opts=[...box.querySelectorAll('.opt')];
  const right=opts.find(o=>+o.getAttribute('data-oi')===+o.getAttribute('data-a'));
  panel.textContent=methodHint(title?title.textContent:'',right?right.textContent:'');
 }
}
