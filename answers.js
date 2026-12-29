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

function answerGuide(q,picked){
 const card=document.createElement('details');
 card.className='answerGuide';
 const summary=document.createElement('summary');
 summary.textContent='הסבר את התשובה';
 card.append(summary);
 const answer=String(q.opts[q.a]);
 const math=String(q.q).match(/(?:^|כמה זה )(\d+)\s*([+×−÷])\s*(\d+)\s*\?$/);
 let why=String(q.why||'').trim();
 if(math){
  const [,a,op,b]=math;
  const result={'+':+a + +b,'−':a-b,'×':a*b,'÷':a/b}[op];
  if(result===Number(answer)){
   const action={'+':'מחברים','−':'מחסרים','×':'כופלים','÷':'מחלקים'}[op];
   why=action+' ⁦'+a+' '+op+' '+b+' = '+answer+'⁩';
  }
 }
 if(!why&&q.matches){
  const other=q.matches.find(([name])=>String(name)===String(picked)&&String(name)!==answer)
   ||q.matches.find(([name])=>String(name)!==answer);
  if(other)why='להשוואה, '+other[1]+' '+other[0]+'.';
 }
 const result=document.createElement('strong');
 const value=document.createElement('bdi');
 value.textContent=answer;
 result.append(value);
 if(!why.includes('= '+answer+'⁩'))card.append(result);
 shortSolution(card,why);
 return card;
}

function explainChoice(box){
 if(box.querySelector('.answerGuide'))return;
 const right=box.querySelector('.opt.correct');
 if(!right)return;
 const q={q:box.querySelector('p b').textContent,opts:[right.textContent],a:0,why:right.dataset.why};
 box.querySelector('.feedback').after(answerGuide(q));
}
