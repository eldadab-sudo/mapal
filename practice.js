let practiceAssignment=false;
// Practice engine: bigger, level-aware, non-repeating practice.
// Every entry to a topic (and every "more practice" / new exam) advances a
// round counter, so the student gets a different set, in a different order,
// with different numbers in generated math questions.
(function(){
 const origLessonQuestions=window.lessonQuestions;
 if(typeof origLessonQuestions!=='function')return;

 function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
 function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 function shuffle(arr,rand){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function norm(q){return String(q||'').replace(/\s+/g,' ').trim()}
 function nextRound(key){
  try{
   const all=JSON.parse(learningStore.getItem('mapal-practice-rounds-v1')||'{}');
   all[key]=(all[key]||0)+1;
   learningStore.setItem('mapal-practice-rounds-v1',JSON.stringify(all));
   return all[key];
  }catch(e){return Math.floor(Math.random()*100000)+1}
 }
 function Q(q,opts,a,why,d){return{q,opts:opts.map(String),a,why,d:d||2}}
 function numQ(q,ans,why,wrongs,d){
  const seen=new Set([String(ans)]),w=[];
  (wrongs||[]).forEach(x=>{x=String(x);if(!seen.has(x)){seen.add(x);w.push(x)}});
  let pad=1;const base=parseFloat(ans);
  while(w.length<3){const c=String(isNaN(base)?ans+' '+pad:base+pad);if(!seen.has(c)){seen.add(c);w.push(c)}pad++}
  return Q(q,[ans,...w.slice(0,3)],0,why,d);
 }

 // ---- generated math: new numbers every round, harder at higher levels ----
 function mathPool(topic,grade,level,rand){
  const out=[],ri=(lo,hi)=>lo+Math.floor(rand()*(hi-lo+1)),L=level;
  const has=(...ws)=>ws.some(w=>topic.includes(w));
  if(has('ריבועית','פרבולה')){
   for(let i=0;i<4;i++){const r1=ri(-6,6)||3,r2=ri(-6,6)||-2;if(r1===r2)continue;
    const b=-(r1+r2),c=r1*r2;
    out.push(numQ('מהם שורשי המשוואה x² '+(b>=0?'+ '+b:'− '+Math.abs(b))+'x '+(c>=0?'+ '+c:'− '+Math.abs(c))+' = 0?',
     r1+' ו'+r2,'מפרקים לגורמים: (x − ('+r1+'))(x − ('+r2+')) = 0, ולכן x = '+r1+' או x = '+r2+'.',
     [(-r1)+' ו'+(-r2),(r1+1)+' ו'+r2,r1+' ו'+(r2+1)],2));}
   for(let i=0;i<3;i++){const h=ri(-5,5),k=ri(-4,8),a=[1,1,2,-1][ri(0,3)];
    out.push(numQ('מהו קודקוד הפרבולה y = '+(a===1?'':a===-1?'−':a)+'(x '+(h>=0?'− '+h:'+ '+Math.abs(h))+')² '+(k>=0?'+ '+k:'− '+Math.abs(k))+'?',
     '('+h+', '+k+')','בצורה הקודקודית y=a(x−h)²+k הקודקוד הוא (h,k), כלומר ('+h+', '+k+'). '+(a>0?'הפרבולה פונה למעלה וזהו מינימום.':'הפרבולה פונה למטה וזהו מקסימום.'),
     ['('+(-h)+', '+k+')','('+k+', '+h+')','(0, '+k+')'],2));}
   for(let i=0;i<3;i++){const x=ri(-4,6),a=ri(1,3),b=ri(-5,5),y=a*x*x+b;
    out.push(numQ('בפונקציה y = '+(a===1?'x²':a+'x²')+' '+(b>=0?'+ '+b:'− '+Math.abs(b))+', מה ערך y כאשר x = '+x+'?',y,
     'מציבים x = '+x+': '+a+'·'+(x*x)+' '+(b>=0?'+ '+b:'− '+Math.abs(b))+' = '+y+'.',[y+2,y-2,a*x+b],1));}
   if(L>=2){const a=ri(1,3),b=2*ri(-4,4)||2;out.push(numQ('מהו ציר הסימטריה של הפרבולה y = '+(a===1?'x²':a+'x²')+' '+(b>=0?'+ '+b:'− '+Math.abs(b))+'?',
    'x = '+(-b/(2*a)),'ציר הסימטריה הוא x = −b/(2a) = '+(-b)+'/'+(2*a)+' = '+(-b/(2*a))+'.',
    ['x = '+(b/(2*a)),'x = 0','y = '+b],3));}
   if(L>=3){const p=ri(2,9)*10;out.push(numQ('כדור נזרק וגובהו במטרים הוא h(t) = −5t² + '+p+'t. מהו הגובה המרבי?',
    (p*p/20)+' מטר','הקודקוד ב־t = '+p+'/10 = '+(p/10)+' שניות. מציבים ומקבלים גובה מרבי של '+(p*p/20)+' מטר.',
    [(p/2)+' מטר',p+' מטר',(p*p/10)+' מטר'],3));}
  }
  if(has('קווית','ישר','שיפוע')){
   for(let i=0;i<4;i++){const m=ri(-5,6)||2,b=ri(-6,8),x=ri(-4,6);
    out.push(numQ('בפונקציה y = '+m+'x '+(b>=0?'+ '+b:'− '+Math.abs(b))+', מה ערך y כאשר x = '+x+'?',m*x+b,
     'מציבים: '+m+'·'+x+' '+(b>=0?'+ '+b:'− '+Math.abs(b))+' = '+(m*x+b)+'.',[m*x-b,m+b,m*x+b+2],1));
    out.push(numQ('מהו השיפוע של הישר y = '+m+'x '+(b>=0?'+ '+b:'− '+Math.abs(b))+'?',m,
     'במשוואה y=mx+b השיפוע הוא המקדם של x, כלומר '+m+'. '+(m>0?'הישר עולה.':'הישר יורד.'),[b,-m,m+1],1));}
   if(L>=2)for(let i=0;i<3;i++){const x1=ri(-3,3),y1=ri(-4,6),m=ri(-4,5)||3,x2=x1+ri(1,4),y2=y1+m*(x2-x1);
    out.push(numQ('מהו שיפוע הישר העובר בנקודות ('+x1+', '+y1+') ו־('+x2+', '+y2+')?',m,
     'שיפוע = הפרש y חלקי הפרש x = '+(y2-y1)+'/'+(x2-x1)+' = '+m+'.',[-m,m+1,(x2-x1)],2));}
   if(L>=3){const m=ri(2,5),b=ri(1,9);out.push(numQ('ישר מקביל ל־y = '+m+'x + '+b+' ועובר בנקודה (0, '+(b+3)+'). מהי משוואתו?',
    'y = '+m+'x + '+(b+3),'לישרים מקבילים שיפוע שווה, '+m+'. החיתוך עם ציר y הוא '+(b+3)+'.',
    ['y = '+(m+1)+'x + '+(b+3),'y = '+m+'x + '+b,'y = −'+m+'x + '+(b+3)],3));}
  }
  if(has('משווא','אלגברה')){
   for(let i=0;i<4;i++){const a=ri(2,6+L*3),x=ri(-6,12),b=ri(-9,15);
    out.push(numQ('פתרו: '+a+'x '+(b>=0?'+ '+b:'− '+Math.abs(b))+' = '+(a*x+b)+'. מהו x?',x,
     'מעבירים אגף: '+a+'x = '+(a*x)+', מחלקים ב־'+a+' ומקבלים x = '+x+'. בודקים בהצבה.',[x+1,x-1,a*x+b],L));}
   if(L>=2)for(let i=0;i<3;i++){const x=ri(1,9),y=ri(1,9);
    out.push(numQ('איזה זוג מקיים יחד x + y = '+(x+y)+' וגם x − y = '+(x-y)+'?',
     'x = '+x+', y = '+y,'מחברים את המשוואות: 2x = '+(2*x)+', לכן x = '+x+', ומציבים ומקבלים y = '+y+'.',
     ['x = '+y+', y = '+x,'x = '+(x+1)+', y = '+(y-1),'x = '+(x+y)+', y = 0'],2));}
  }
  if(has('אחוז')){
   for(let i=0;i<4;i++){const base=[100,200,250,400,500,80,120][ri(0,6)],p=[10,20,25,30,40,50,75][ri(0,6)];
    out.push(numQ('כמה הם '+p+'% של '+base+'?',base*p/100,p+'% הם '+p+'/100. מחשבים '+base+'·'+p+'/100 = '+(base*p/100)+'.',
     [base*p/100+10,base-p,base*p/10],1));
    out.push(numQ('מוצר ב־'+base+' שקלים בהנחה של '+p+'%. מה המחיר אחרי ההנחה?',base-base*p/100,
     'ההנחה היא '+(base*p/100)+' שקלים, ולכן משלמים '+base+' − '+(base*p/100)+' = '+(base-base*p/100)+'.',
     [base*p/100,base-p,base+base*p/100],2));}
   if(L>=3){const base=[100,200,400][ri(0,2)];out.push(numQ('מחיר של '+base+' שקלים עלה ב־20% ואז ירד ב־20%. מה המחיר הסופי?',
    base*0.96,'עלייה ב־20% היא כפל ב־1.2, ירידה ב־20% היא כפל ב־0.8. יחד 0.96 מהמקור, כלומר '+(base*0.96)+' שקלים. לא חוזרים למחיר המקורי.',
    [base,base*1.04,base*0.8],3));}
  }
  if(has('שבר')){
   for(let i=0;i<4;i++){const d=[4,5,6,8,10,12][ri(0,5)],a=ri(1,d-2),b=ri(1,d-a-1)||1;
    out.push(numQ('כמה זה '+a+'/'+d+' + '+b+'/'+d+'?',(a+b)+'/'+d,'אותו מכנה: מחברים מונים, '+a+'+'+b+'='+(a+b)+', והמכנה נשאר '+d+'.',
     [(a+b)+'/'+(2*d),Math.abs(a-b)+'/'+d,(a*b)+'/'+d],1));}
   if(L>=2)for(let i=0;i<3;i++){const d=[3,4,5,6,8][ri(0,4)],n=ri(1,d-1),whole=d*ri(2,9);
    out.push(numQ('כמה הם '+n+'/'+d+' של '+whole+'?',whole*n/d,'מחלקים '+whole+' ל־'+d+' חלקים שווים ('+(whole/d)+' בכל חלק) ולוקחים '+n+' חלקים: '+(whole*n/d)+'.',
     [whole/d,whole*n,whole-n],2));}
  }
  if(has('חזק','שורש')){
   for(let i=0;i<4;i++){const a=ri(2,6+L*3);
    out.push(numQ('כמה זה '+a+'²?',a*a,a+'² פירושו '+a+' כפול '+a+', כלומר '+(a*a)+'.',[2*a,a*a+a,a+2],1));
    out.push(numQ('מהו השורש הריבועי של '+(a*a)+'?',a,'כי '+a+' כפול '+a+' שווה '+(a*a)+'.',[a+1,a*a/2,a-1],1));}
   if(L>=3){const a=ri(2,5);out.push(numQ('כמה זה '+a+'³?',a*a*a,a+'³ = '+a+'·'+a+'·'+a+' = '+(a*a*a)+'.',[3*a,a*a,a*a*a+a],3));}
  }
  if(has('סטטיסטיקה','הסתברות','נתונים','סיכויים')){
   for(let i=0;i<3;i++){const vals=[ri(1,9),ri(1,9),ri(1,9),ri(1,9)],sum=vals.reduce((x,y)=>x+y,0);
    out.push(numQ('מהו הממוצע של המספרים '+vals.join(', ')+'?',sum/4,'סכום המספרים הוא '+sum+', מחלקים ב־4 ומקבלים '+(sum/4)+'.',
     [sum,sum/2,vals[0]],2));}
   for(let i=0;i<3;i++){const red=ri(1,6),blue=ri(1,6);
    out.push(numQ('בשקית '+red+' כדורים אדומים ו־'+blue+' כחולים. מה ההסתברות להוציא כדור אדום?',
     red+'/'+(red+blue),'יש '+red+' אדומים מתוך '+(red+blue)+' כדורים בסך הכול.',
     [blue+'/'+(red+blue),red+'/'+blue,'1/'+(red+blue)],2));}
   if(L>=3)out.push(numQ('מטילים קובייה הוגנת פעמיים. מה ההסתברות לקבל 6 בשתי ההטלות?','1/36',
    'ההסתברות ל־6 בהטלה אחת היא 1/6. לשתי הטלות מכפילים: 1/6 · 1/6 = 1/36.',['1/6','1/12','2/6'],3));
  }
  if(has('פיתגורס','גיאומטריה','משולש')){
   const triples=[[3,4,5],[6,8,10],[5,12,13],[9,12,15],[8,15,17]];
   for(let i=0;i<3;i++){const t=triples[ri(0,triples.length-1)];
    out.push(numQ('במשולש ישר זווית הניצבים הם '+t[0]+' ו־'+t[1]+'. מהו היתר?',t[2],
     'לפי פיתגורס: '+t[0]+'² + '+t[1]+'² = '+(t[0]*t[0]+t[1]*t[1])+', והשורש הוא '+t[2]+'.',
     [t[0]+t[1],t[2]+1,t[1]+2],2));}
   for(let i=0;i<3;i++){const a=ri(3,15),b=ri(3,15);
    out.push(numQ('מהו שטח מלבן שצלעותיו '+a+' ו־'+b+' ס״מ?',(a*b)+' סמ״ר','שטח מלבן הוא צלע כפול צלע: '+a+'·'+b+' = '+(a*b)+'.',
     [(2*(a+b))+' סמ״ר',(a+b)+' סמ״ר',(a*b+10)+' סמ״ר'],1));
    out.push(numQ('מהו היקף מלבן שצלעותיו '+a+' ו־'+b+' ס״מ?',(2*(a+b))+' ס״מ','היקף הוא סכום כל הצלעות: 2·('+a+'+'+b+') = '+(2*(a+b))+'.',
     [(a*b)+' ס״מ',(a+b)+' ס״מ',(2*a+b)+' ס״מ'],1));}
  }
  if(has('סדר')){
   for(let i=0;i<3;i++){const a=ri(1,20),d=ri(2,9),n=ri(4,10);
    out.push(numQ('בסדרה חשבונית האיבר הראשון הוא '+a+' וההפרש הוא '+d+'. מהו האיבר ה־'+n+'?',a+(n-1)*d,
     'מוסיפים את ההפרש '+(n-1)+' פעמים: '+a+' + '+(n-1)+'·'+d+' = '+(a+(n-1)*d)+'.',
     [a+n*d,a+(n-1)*(d+1),a*d],2));}
   if(L>=2)for(let i=0;i<2;i++){const a=ri(1,5),r=ri(2,4);
    out.push(numQ('בסדרה הנדסית: '+a+', '+(a*r)+', '+(a*r*r)+', … מה האיבר הבא?',a*r*r*r,
     'כל איבר מוכפל ב־'+r+', ולכן הבא הוא '+(a*r*r)+'·'+r+' = '+(a*r*r*r)+'.',
     [a*r*r+r,a*r*r*2,a*r*r+a],2));}
  }
  if(has('נגזר','חדו')){
   for(let i=0;i<4;i++){const n=ri(2,6),c=ri(1,9);
    out.push(numQ('מהי הנגזרת של f(x) = x^'+n+' + '+c+'x?',n+'x^'+(n-1)+' + '+c,
     'לפי כלל החזקה: נגזרת x^'+n+' היא '+n+'x^'+(n-1)+', ונגזרת '+c+'x היא '+c+'.',
     [(n-1)+'x^'+n+' + '+c,n+'x^'+n,c+'x'],2));}
  }
  if(has('אינטגרל')){
   for(let i=0;i<3;i++){const n=ri(1,5);
    out.push(numQ('מהי פונקציה קדומה של '+(n+1)+'x^'+n+'?','x^'+(n+1),
     'נגזרת x^'+(n+1)+' היא '+(n+1)+'x^'+n+', ולכן x^'+(n+1)+' היא פונקציה קדומה.',
     [(n+1)+'x^'+(n+1),'x^'+n,(n+1)+'x^'+(n-1)],2));}
  }
  if(has('טריגונומטריה','סינוס')){
   out.push(Q('במשולש ישר זווית, סינוס של זווית חדה הוא היחס בין:',
    ['הניצב שמול הזווית ליתר','הניצב שליד הזווית ליתר','היתר לניצב שמול הזווית','שני הניצבים'],0,
    'סינוס = ניצב מול חלקי יתר. קוסינוס = ניצב ליד חלקי יתר.',1));
   if(L>=2){const hyp=[10,20,50][ri(0,2)];out.push(numQ('במשולש ישר זווית היתר הוא '+hyp+' וזווית חדה היא 30°. מהו אורך הניצב שמול הזווית?',
    hyp/2,'סינוס 30° שווה חצי, ולכן הניצב שמול הוא חצי מהיתר: '+(hyp/2)+'.',[hyp,hyp*0.75,hyp/4],2));}
  }
  // general arithmetic by grade, always available for math subjects
  if((grade<=6&&!has('שבר'))||has('חשבון','מספרים','חיבור','כפל')){
   for(let i=0;i<5;i++){
    const scale=grade<=2?10:grade<=4?60:200,a=ri(3,scale),b=ri(2,grade<=2?9:40);
    if(i%3===0)out.push(numQ('כמה זה '+a+' + '+b+'?',a+b,'מחברים: '+a+' + '+b+' = '+(a+b)+'. בודקים בחיסור: '+(a+b)+' − '+b+' = '+a+'.',[a+b+1,a+b-1,a+b+10],1));
    else if(i%3===1){const x=ri(2,9+L*2),y=ri(2,9);out.push(numQ('כמה זה '+x+' × '+y+'?',x*y,x+' קבוצות של '+y+' הן '+(x*y)+'.',[x*y+x,x*y-1,x+y],1));}
    else out.push(numQ('כמה זה '+(a+b)+' − '+b+'?',a,'מתחילים ב־'+(a+b)+' ומורידים '+b+', נשארים '+a+'.',[a+1,a-1,b],1));
   }
   if(L>=3&&grade>=4){const a=ri(12,60),b=ri(3,9);out.push(numQ('בכיתה '+a+' תלמידים. מחלקים אותם ל־'+b+' קבוצות שוות ככל האפשר. כמה תלמידים בכל קבוצה וכמה נשארים?',
    Math.floor(a/b)+' בכל קבוצה, נשארים '+(a%b),a+' חלקי '+b+' הם '+Math.floor(a/b)+' עם שארית '+(a%b)+'.',
    [Math.floor(a/b)+' בכל קבוצה, נשארים 0',(Math.floor(a/b)+1)+' בכל קבוצה, נשארים '+(a%b),b+' בכל קבוצה, נשארים '+(a%b)],3));}
  }
  return out;
 }


 // ---- generated English: word banks, sentences, grammar by level ----
 function englishPool(topic,level,rand){
  const out=[],L=level;
  const words=[['dog','כלב'],['cat','חתול'],['book','ספר'],['school','בית ספר'],['friend','חבר'],['house','בית'],['water','מים'],['sun','שמש'],['tree','עץ'],['bird','ציפור'],['apple','תפוח'],['morning','בוקר'],['family','משפחה'],['teacher','מורה'],['garden','גינה'],['window','חלון'],['happy','שמח'],['big','גדול'],['small','קטן'],['fast','מהיר'],['slow','איטי'],['new','חדש'],['old','ישן'],['good','טוב'],['read','לקרוא'],['write','לכתוב'],['run','לרוץ'],['play','לשחק'],['eat','לאכול'],['drink','לשתות'],['important','חשוב'],['different','שונה'],['decide','להחליט'],['decision','החלטה'],['environment','סביבה'],['government','ממשלה'],['experience','ניסיון'],['knowledge','ידע'],['available','זמין'],['necessary','הכרחי'],['possible','אפשרי'],['remember','לזכור'],['improve','לשפר'],['protect','להגן'],['discover','לגלות'],['achieve','להשיג'],['community','קהילה'],['education','חינוך'],['health','בריאות'],['future','עתיד'],['journey','מסע']];
  const pick=n=>shuffle(words,rand).slice(0,n);
  pick(14).forEach(([en,he],i)=>{
   const wrongs=shuffle(words.filter(w=>w[1]!==he),rand).slice(0,3).map(w=>w[1]);
   if(i%2===0)out.push(Q('What does the word "'+en+'" mean?',[he,...wrongs],0,'"'+en+'" פירושו '+he+'.',1));
   else{const w2=shuffle(words.filter(w=>w[0]!==en),rand).slice(0,3).map(w=>w[0]);
    out.push(Q('איך אומרים "'+he+'" באנגלית?',[en,...w2],0,he+' באנגלית הוא '+en+'.',1));}
  });
  const sentences=[
   ['I ___ a student.',['am','is','are','be'],0,'עם I משתמשים ב־am.'],
   ['She ___ to school every day.',['goes','go','going','gone'],0,'בהווה פשוט עם she מוסיפים s לפועל: goes.'],
   ['They ___ football yesterday.',['played','play','plays','playing'],0,'yesterday מסמן עבר פשוט: played.'],
   ['We have lived here ___ 2020.',['since','for','from','until'],0,'2020 היא שנת ההתחלה, לכן אומרים since 2020.'],
   ['If it rains, we ___ at home.',['will stay','stays','stayed','stay yesterday'],0,'אם ירד גשם נישאר בבית. אחרי If it rains מתארים מה יקרה בעזרת will stay.'],
   ['The book ___ by many students.',['was read','read','reads','reading'],0,'סביל בעבר: was + צורת עבר שלישית, was read.'],
   ['He is taller ___ his brother.',['than','then','from','to'],0,'משווים את הגובה שלו לגובה אחיו, לכן אומרים taller than.'],
   ['I enjoy ___ books in the evening.',['reading','read','to reads','reads'],0,'אחרי enjoy מוסיפים לפועל ing, ולכן read הופך ל־reading.'],
   ['She asked me where I ___.',['lived','live yesterday','lives','living'],0,'בדיבור עקיף הזמן נסוג לעבר: lived.'],
   ['The students, ___ worked hard, passed the exam.',['who','which','whom book','what'],0,'המילה who מתייחסת לתלמידים שעבדו קשה.'],
   ['By the time we arrived, the film ___.',['had started','starts','start','starting'],0,'הסרט כבר התחיל כשהגענו, לכן אומרים had started.'],
   ['Neither the teacher nor the students ___ late.',['were','was','is','be'],0,'עם neither...nor הפועל מתאים לנושא הקרוב, students, ולכן were.']];
  shuffle(sentences,rand).forEach(([q,opts,a,why],i)=>{
   out.push(Q('Choose the correct word: '+q,opts,a,why,i<4?1:i<8?2:3));
  });
  const dialogues=[
   ['A: How are you today? B: ___',['I am fine, thank you.','I am a book.','Yesterday at school.','Blue and green.'],0,'לשאלה How are you עונים על ההרגשה.'],
   ['A: What time is it? B: ___',['It is three o\'clock.','It is a table.','I am from Israel.','Yes, please.'],0,'לשאלה על השעה עונים בשעה.'],
   ['A: Can I help you? B: ___',['Yes, I am looking for a notebook.','I am twelve.','It is raining books.','Yesterday.'],0,'בחנות עונים מה מחפשים.'],
   ['A: Where do you live? B: ___',['I live in a small village.','I live yesterday.','I am a village.','At three o\'clock.'],0,'לשאלה Where עונים במקום.'],
   ['A: Why are you late? B: ___',['Because the bus was late.','Because I am a bus.','At school tomorrow.','Yes, I do.'],0,'לשאלה Why עונים בסיבה, because.'],
   ['A: Would you like some water? B: ___',['Yes, please.','I am water.','Yesterday morning.','He is tall.'],0,'להצעה מנומסת עונים Yes, please או No, thank you.']];
  dialogues.forEach(([q,opts,a,why])=>out.push(Q('Complete the dialogue: '+q,opts,a,why,2)));
  if(L>=2){
   const reading=[
    ['Dana planted a tree near her house. Every morning she gave it water. After a year, birds built a nest in its branches. Why did birds come to the tree?','It grew and gave them a place for a nest','Dana gave the birds water every morning','The house moved near the tree','Birds plant trees in the morning','העץ גדל וענפיו נתנו מקום לקן.'],
    ['Tom missed the bus, so he walked to school. He arrived late but met his friend on the way. How did Tom get to school?','He walked','He took the bus','His friend drove him','He stayed at home','הוא פספס את האוטובוס ולכן הלך ברגל.'],
    ['The library opens at nine. Students can borrow two books for three weeks. How long can a student keep a book?','Three weeks','Two weeks','Nine days','One morning','בטקסט כתוב שאפשר לשאול ספרים לשלושה שבועות.'],
    ['Recycling saves energy and reduces waste. When we recycle a can, factories use less metal from the ground. What is one benefit of recycling?','It saves energy','It creates more waste','It closes factories','It uses more metal','המשפט הראשון אומר שמיחזור חוסך אנרגיה.']];
   reading.forEach(([q,right,w1,w2,w3,why])=>out.push(Q('Read and answer: '+q,[right,w1,w2,w3],0,why,2)));
  }
  if(L>=3){
   const errors=[
    ['Choose the correct sentence:',['She doesn\'t like coffee.','She don\'t like coffee.','She doesn\'t likes coffee.','She not like coffee.'],0,'עם she משתמשים ב־doesn\'t ואחריו פועל בצורת בסיס.'],
    ['Choose the correct sentence:',['I have never been to London.','I have never be to London.','I never have been to London yesterday.','I has never been to London.'],0,'הווה מושלם: have + צורה שלישית, been.'],
    ['Choose the correct sentence:',['The information is useful.','The information are useful.','The informations is useful.','An information is useful.'],0,'information היא שם עצם לא ספיר, ולכן is.'],
    ['Choose the correct sentence:',['He suggested that we leave early.','He suggested us to leave early.','He suggested to leave early us.','He suggested that we leaves early.'],0,'אחרי suggest that בא נושא ופועל בצורת בסיס.']];
   errors.forEach(([q,opts,a,why])=>out.push(Q(q,opts,a,why,3)));
   pick(6).forEach(([en,he])=>{
    const wrongs=shuffle(words.filter(w=>w[0]!==en),rand).slice(0,3).map(w=>w[0]);
    out.push(Q('Which word best completes the sentence about "'+he+'"? The word we need is ___.',[en,...wrongs],0,en+' פירושו '+he+'.',3));
   });
  }
  return out;
 }

 // Match the actual prompt even when a review label or punctuation changes.
 function identity(q){
  return norm(q.q).replace(/^(?:חזרה מעורבת · |בנושא )[^:]{1,90}:\s*/,'')
   .replace(/[?!.,״׳"\s]+/g,' ').trim().toLowerCase();
 }
 function chooseRound(pool,want,key){
  const storage='mapal-recent-prompts';
  let history={};
  try{history=JSON.parse(learningStore.getItem(storage)||'{}')||{}}catch{}
  const recent=Array.isArray(history[key])?history[key]:[];
  const fresh=pool.filter(q=>!recent.includes(identity(q)));
  // Prefer a shorter fresh set to filling a round with familiar questions.
  const picked=fresh.length?fresh.slice(0,want):
   pool.sort((a,b)=>recent.indexOf(identity(a))-recent.indexOf(identity(b))).slice(0,want);
  const ids=picked.map(identity);
  delete history[key];
  history[key]=recent.filter(id=>!ids.includes(id)).concat(ids).slice(-80);
  try{learningStore.setItem(storage,JSON.stringify(Object.fromEntries(Object.entries(history).slice(-30))))}catch{}
  return picked;
 }
 function earlyAddition(level,rand){
  const limit=level===1?10:level===2?15:19;
  const pool=[];
  for(let n=4;n<=limit;n++)for(let a=2;a<n-1;a++){
   const b=n-a;
   pool.push(numQ('בקופסה היו '+a+' חרוזים. הוסיפו עוד '+b+'. כמה חרוזים יש עכשיו?',n,
    'מוסיפים חרוזים ולכן מחברים. מתחילים ב־'+a+' וסופרים '+b+' צעדים קדימה. '+Array.from({length:b},(_,i)=>a+i+1).join(', ')+'.',[n-1,n+1,a]));
   pool.push(numQ('בסל היו '+n+' אגסים. חילקו '+b+' אגסים. כמה נשארו?',a,
    'מחסרים את מה שחילקו. מ־'+n+' יורדים '+b+' צעדים עד '+a+'. נבדוק בחיבור. ⁦'+a+' + '+b+' = '+n+'⁩.',[a-1,a+1,n]));
  }
  return shuffle(pool,rand);
 }
 function sixthGradeStories(level,rand){
  const pool=[];
  for(let i=0;i<10;i++){
   const unit=4+i,price=10*unit,part=unit*3;
   function story(q,result,why,wrong){
    pool.push(numQ(q,result,why,wrong,level));
   }
   story('בספר יש '+unit*8+' עמודים. תמר קראה שלוש שמיניות מהספר. כמה עמודים קראה?',part,
     'מחלקים ב־8 וכופלים ב־3. ⁦'+unit*8+' ÷ 8 × 3 = '+part+'⁩ עמודים.',[unit,unit*5,unit*4]);
   story('מחיר נעליים היה '+price+' שקלים. המחיר ירד ב־10%. מה המחיר החדש בשקלים?',9*unit,
     'מורידים עשירית מהמחיר. ⁦'+price+' − '+unit+' = '+9*unit+'⁩ שקלים.',[unit,11*unit,8*unit]);
   story('בכל בקבוק יש 1.5 ליטר מים. כמה ליטרים יש ב־'+2*unit+' בקבוקים?',part,
     'כופלים את מספר הבקבוקים בכמות בכל בקבוק. ⁦'+2*unit+' × 1.5 = '+part+'⁩ ליטרים.',[unit*2,unit*4,unit]);
   story('מחברת אחת עולה 4.50 שקלים. כמה שקלים נשלם על '+unit*2+' מחברות?',9*unit,
     'כופלים את מספר המחברות במחיר למחברת. ⁦'+unit*2+' × 4.5 = '+9*unit+'⁩ שקלים.',[unit*8,unit*10,unit*5]);
   if(level>=2){
    story('בטיול השתתפו '+part+' ילדים. הם שלושה רבעים מהילדים בחוג. כמה ילדים יש בחוג?',4*unit,
     'מוצאים רבע וכופלים ב־4. ⁦'+part+' ÷ 3 × 4 = '+4*unit+'⁩ ילדים.',[unit,6*unit,5*unit]);
    story('להכנת מיץ מערבבים כוס תרכיז עם 4 כוסות מים. כמה כוסות מים צריך בשביל '+5*unit+' כוסות מיץ?',4*unit,
     'מכל 5 כוסות מיץ, 4 הן מים. ⁦'+5*unit+' ÷ 5 × 4 = '+4*unit+'⁩ כוסות מים.',[unit,5*unit,3*unit]);
   }
   if(level===3){
    story('אחרי הנחה של 20% שילמנו '+8*unit+' שקלים על תיק. כמה שקלים עלה התיק לפני ההנחה?',price,
     'שילמנו 80% מהמחיר, לכן מחלקים ב־0.8. ⁦'+8*unit+' ÷ 0.8 = '+price+'⁩ שקלים.',[unit,9*unit,12*unit]);
    story('למסיבה קנו '+unit+' מגשים עם 12 כריכים בכל מגש. אכלו שני שלישים מהכריכים. כמה נשארו?',4*unit,
     'נשאר שליש מהכריכים. ⁦'+unit+' × 12 ÷ 3 = '+4*unit+'⁩ כריכים.',[8*unit,6*unit,3*unit]);
   }
  }
  const size=pool.length/10;
  const groups=Array.from({length:size},(_,k)=>shuffle(pool.filter((_,i)=>i%size===k),rand));
  return Array.from({length:10},(_,i)=>shuffle(groups.map(group=>group[i]),rand)).flat();
 }
 function wordProblems(grade,level,rand){
  if(grade===6)return sixthGradeStories(level,rand);
  const max=grade===1?[0,10,15,20][level]:grade===2?20*level:40*level;
  const pool=[];
  for(let i=0;i<10;i++){
   const a=3+Math.floor(rand()*(max/2-2)),b=2+Math.floor(rand()*(max/2-2)),n=a+b;
   function story(prompt,result,reason,other){
    pool.push(numQ(prompt,result,reason,[result-1,result+1,other,0,1,2],level));
   }
   story('למאיה היו '+a+' מדבקות. היא קיבלה עוד '+b+'. כמה מדבקות יש לה עכשיו?',n,
    'מצרפים את המדבקות החדשות לקודמות. ⁦'+a+' + '+b+' = '+n+'⁩.',a);
   story('על עץ ישבו '+n+' ציפורים. '+b+' מהן עפו. כמה נשארו על העץ?',a,
    'מספר הציפורים קטן. מחסרים את אלה שעפו. ⁦'+n+' − '+b+' = '+a+'⁩.',n);
   story('עידו קרא '+a+' עמודים מתוך '+n+'. כמה עמודים נשארו לו לקרוא?',b,
    'מחסרים את העמודים שכבר קרא ממספר העמודים בספר. ⁦'+n+' − '+a+' = '+b+'⁩.',n);
   story('נועה אספה '+n+' צדפים ודן אסף '+a+'. בכמה צדפים אספה נועה יותר מדן?',b,
    'מחפשים את ההפרש בין שתי הכמויות. ⁦'+n+' − '+a+' = '+b+'⁩.',n);
   story('אחרי שיואב הוסיף '+b+' חרוזים היו בקופסה '+n+' חרוזים. כמה היו בה בהתחלה?',a,
    'כדי לחזור להתחלה מוציאים את החרוזים שנוספו. ⁦'+n+' − '+b+' = '+a+'⁩.',n);
   story('בטיול השתתפו '+a+' ילדים מהכיתה שלנו ועוד '+b+' מהכיתה השכנה. כמה ילדים השתתפו בטיול?',n,
    'סופרים את שתי הקבוצות יחד. ⁦'+a+' + '+b+' = '+n+'⁩.',b);
   if(grade>=3&&level>=2){
    const groups=2+i%7,size=3+Math.floor(rand()*7),total=groups*size;
    story('בספרייה יש '+groups+' מדפים. על כל מדף '+size+' ספרים. כמה ספרים יש בסך הכול?',total,
     'בכל מדף אותה כמות, ולכן כופלים. ⁦'+groups+' × '+size+' = '+total+'⁩.',groups+size);
    story('מחלקים '+total+' קלפים שווה בשווה בין '+groups+' שחקנים. כמה קלפים יקבל כל שחקן?',size,
     'מחלקים את מספר הקלפים במספר השחקנים. ⁦'+total+' ÷ '+groups+' = '+size+'⁩.',total);
   }
  }
  // Draw one of each story type before repeating a template.
  const types=grade>=3&&level>=2?8:6;
  const groups=Array.from({length:types},(_,k)=>shuffle(pool.filter((_,i)=>i%types===k),rand));
  const varied=Array.from({length:10},(_,i)=>shuffle(groups.map(group=>group[i]),rand)).flat();
  return [...new Map(varied.map(q=>[identity(q),q])).values()];
 }
 window.lessonQuestions=function(s,band,diagnostic){
  const base=origLessonQuestions(s,band,diagnostic);
  if(diagnostic||!base||!base.length)return base;
  if(practiceAssignment){
   window.__mapalRound=null;
   return base;
  }
  const topic=s.topics[sel.topic],grade=sel.grade,level=sel.level||2;
  const key=[grade,s.name,topic,level].join('|');
  const round=nextRound(key);
  const tier=Math.floor((round-1)/3); // endless: challenge grows every 3 rounds
  window.__mapalRound={round,tier,topic,level};
  const rand=rng(hash(key+'|'+round));
  const historyKey=[grade,s.name,topic].join('|');
  if(s.name==='חשבון'&&topic==='בעיות מילוליות'){
   const pool=wordProblems(grade,level,rand);
   return chooseRound(pool,grade===6?2+2*level:grade<3?6:level===1?6:8,historyKey).map(randomOptions);
  }
  if(firstGradeAddition(s)){
   const items=round===1?base:earlyAddition(level,rand);
   return chooseRound(items,5,historyKey).map(randomOptions);
  }
  const isMath=/מתמטיקה|חשבון|חשבונאות/.test(s.name);
  let pool=base.map(q=>({...q,d:q.d||1}));
  if(isMath)pool=pool.concat(mathPool(topic,grade,level,rand));
  if(/אנגלית/.test(s.name))pool=pool.concat(englishPool(topic,level,rand));
  // endless mixed review: from round 2 on, pull questions from other topics
  // of the same subject so the pool never runs dry and old material returns
  // in new combinations.
  if(round>=2&&s.topics.length>1&&topic!=='שברים'){
   const savedTopic=sel.topic;
   const others=shuffle(s.topics.map((t,i)=>i).filter(i=>i!==savedTopic),rand).slice(0,3);
   others.forEach(i=>{
    try{sel.topic=i;const ob=origLessonQuestions(s,band,false)||[];
     ob.slice(0,3).forEach(q=>pool.push({...q,d:Math.max(2,q.d||2),q:'חזרה מעורבת · '+s.topics[i]+': '+q.q}));
    }catch(e){}
   });
   sel.topic=savedTopic;
  }
  if(tier>=1&&isMath)pool=pool.concat(mathPool(topic,grade,3,rand));
  if(tier>=1&&/אנגלית/.test(s.name))pool=pool.concat(englishPool(topic,3,rand));
  // dedup by question text
  const seen=new Set();pool=pool.filter(q=>{const k=identity(q);if(seen.has(k))return false;seen.add(k);return true});
  // level mix: L1 mostly core, L2 core+reasoning, L3 reasoning/challenge first
  const want=level===1?8:level===2?10:12;
  const byD=d=>shuffle(pool.filter(q=>(q.d||1)===d),rand);
  let ordered=[];
  if(level===1)ordered=[...byD(1),...byD(2),...byD(3)];
  else if(level===2)ordered=[...shuffle([...byD(1),...byD(2)],rand),...byD(3)];
  else ordered=[...shuffle([...byD(2),...byD(3)],rand),...byD(1)];
  return chooseRound(ordered,want,historyKey).map(randomOptions);
  function randomOptions(q){
   const order=shuffle(q.opts.map((o,i)=>({o,ok:i===q.a})),rand);
   return{q:q.q,opts:order.map(x=>x.o),a:order.findIndex(x=>x.ok),why:q.why};
  }
 };

 // ---- extra worked example + choose-again buttons in the practice stage ----
 const origRender=window.renderLesson;
 if(typeof origRender==='function'){
  window.renderLesson=function(scroll){
   origRender(scroll);
   try{
    const panel=document.getElementById('schoolPanel');
    const practice=panel&&panel.querySelector('.stagePractice');
    if(!practice||practice.querySelector('.morePracticeBox'))return;
    const s=subjectsFor(sel.grade)[sel.subject],topic=s.topics[sel.topic];
    const box=document.createElement('div');box.className='morePracticeBox';
    let extra='';
    try{
     const pair=(typeof applications!=='undefined')&&applications.get([bandOf(sel.grade),s.name,topic].join('|'));
     if(pair)extra='<p><b>דוגמה נוספת:</b> '+esc(pair[0])+'</p><p><b>פתרון:</b> '+esc(pair[1])+'</p>';
    }catch(e){}
    box.innerHTML=(extra?'<details><summary>דוגמה נוספת</summary>'+extra+'</details>':'')+
     '<div class="subjectActions">'+
     '<button class="cta" type="button" data-more="practice">עוד תרגול חדש</button>'+
     '<button class="cta alt" type="button" data-more="exam">מבחן נוסף</button>'+'<button class="cta alt" type="button" data-more="mixed">מבחן מעורב מכל הנושאים</button>'+
     (sel.level<3?'<button class="cta alt" type="button" data-more="harder">רמה מאתגרת יותר</button>':'')+
     '</div>';
    if(practiceAssignment)return;
    const actions=practice.querySelector('.subjectActions');
    if(actions)actions.before(box);else practice.appendChild(box);
    box.querySelectorAll('[data-more]').forEach(btn=>{
     btn.onclick=()=>{
      const kind=btn.getAttribute('data-more');
      if(kind==='harder'){sel.level=Math.min(3,sel.level+1);chosen.level=true;}
      if(kind==='exam'||kind==='mixed'){
       const ex=document.getElementById('exam');if(ex)ex.hidden=false;
       const start=document.getElementById('startExam');if(start)start.click();
       if(ex&&window.scrollTopOf)scrollTopOf(ex);
       return;
      }
      window.renderLesson(false);
      const steps=document.getElementById('steps');
      if(steps&&steps.children[3])steps.children[3].click();
      else{
       const wrap=document.querySelector('#schoolPanel .stageWrap');
       if(wrap){wrap.querySelector('.stageExplain').hidden=true;wrap.querySelector('.stagePractice').hidden=false;}
       if(window.scrollTopOf)scrollTopOf(panel);
      }
     };
    });
   }catch(e){}
  };
 }

 // ---- always a way forward from the topic list ----
 function injectContinue(){
  const summary=document.getElementById('pathSummary');
  const skills=document.getElementById('skills');
  if(!summary||summary.hidden||!skills||skills.hidden)return;
  if(summary.querySelector('.endlessBox'))return;
  const rows=[...skills.querySelectorAll('button')];
  if(!rows.length)return;
  // Only after the student actually practiced something. Before that,
  // the topic list itself is the way forward; no "you finished" box.
  const done=rows.filter(r=>/מתוך \d+ נכונות/.test(r.textContent)).length;
  if(!done)return;
  const all=done>=rows.length;
  const box=document.createElement('div');box.className='endlessBox adapt';
  box.innerHTML='<b>'+(all?'סיימתם את כל הנושאים? ממשיכים מכאן':'ממשיכים מכאן')+' — התרגול לא נגמר</b>'+
   '<p>בכל כניסה מחדש לנושא מחכה סט חדש: שאלות אחרות, מספרים אחרים, חזרה מעורבת ודרגת אתגר שעולה.</p>'+
   '<div class="subjectActions">'+
   '<button class="cta" type="button" data-endless="practice">עוד תרגול חדש</button>'+
   '<button class="cta alt" type="button" data-endless="exam">מבחן נוסף</button>'+
   '<button class="cta alt" type="button" data-endless="harder">רמה מאתגרת יותר</button>'+
   '<button class="cta alt" type="button" data-endless="next">הנושא הבא</button></div>';
  summary.appendChild(box);
  box.querySelectorAll('[data-endless]').forEach(btn=>{
   btn.onclick=()=>{
    const kind=btn.getAttribute('data-endless');
    const diff=document.getElementById('difficulty');
    if(kind==='harder'&&diff&&+diff.value<3){diff.value=+diff.value+1;diff.dispatchEvent(new Event('change'));}
    const target=kind==='next'?(rows[1]||rows[0]):rows[0];
    if(target)target.click();
    setTimeout(()=>{
     const steps=document.getElementById('steps');
     if(kind==='exam'){
      const ex=document.getElementById('exam');if(ex)ex.hidden=false;
      const start=document.getElementById('startExam');if(start)start.click();
      if(ex&&window.scrollTopOf)scrollTopOf(ex);
     }else if(steps&&steps.children[3])steps.children[3].click();
    },60);
   };
  });
 }
 if(window.MutationObserver){
  const mo=new MutationObserver(()=>{try{injectContinue()}catch(e){}});
  const startObs=()=>{const el=document.getElementById('studio');if(el)mo.observe(el,{childList:true,subtree:true});};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startObs);else startObs();
 }
})();
