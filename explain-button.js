// כפתור «הסבר» מתחת לכל שאלה: פתרון מפורט, פשוט וברור, שלב אחרי שלב.
// מחליף את הרמז הקטן ואת כרטיס ההסבר שאחרי התשובה, כדי שלא תהיה כפילות.
(function(){
  var style=document.createElement('style');
  style.textContent=
    '.explainBtn{display:block;width:100%;margin:10px 0;padding:12px 16px;font-size:1.05rem;font-weight:700;'+
    'border:2px solid #1565c0;border-radius:12px;background:#e3f2fd;color:#0d47a1;cursor:pointer;text-align:center}'+
    '.explainBtn:hover,.explainBtn:focus{background:#bbdefb}'+
    '.explainPanel{margin:0 0 12px;padding:14px 18px;border:2px solid #90caf9;border-radius:12px;background:#f5faff;line-height:1.7}'+
    '.explainPanel h4{margin:0 0 8px;font-size:1.1rem;color:#0d47a1}'+
    '.explainPanel ol{margin:0;padding-inline-start:22px}'+
    '.explainPanel li{margin:6px 0}'+
    '.explainPanel .explainAnswer{font-weight:700}'+
    '.practiceHint,.answerGuide{display:none!important}';
  document.head.appendChild(style);

  function grade(){
    try{ if(typeof sel!=='undefined'&&sel&&sel.grade) return +sel.grade; }catch(e){}
    return 7;
  }
  function cleanQuestion(text){
    return String(text||'').replace(/^(?:חזרה מעורבת · |בנושא )[^:]{1,90}:\s*/,'').trim();
  }
  function sentences(text){
    return String(text||'').split(/(?<=[.!?])\s+/).map(function(s){return s.trim();}).filter(Boolean);
  }
  function stepsFor(box){
    var g=grade(), young=g<=6;
    var qEl=box.querySelector('p b')||box.querySelector('p');
    var question=cleanQuestion(qEl?qEl.textContent:'');
    var opts=[].slice.call(box.querySelectorAll('.opt'));
    var right=null, why='';
    opts.forEach(function(o){
      if(o.dataset&&o.dataset.a!==undefined&&+o.dataset.oi===+o.dataset.a){ right=o; why=o.dataset.why||''; }
    });
    var steps=[];
    steps.push((young?'קוראים את השאלה לאט: ':'מה שואלים? ')+question);
    var whySteps=sentences(why);
    if(whySteps.length){
      whySteps.forEach(function(s){ steps.push(s); });
    }else if(right){
      steps.push(young?'חושבים מה מתאים, ובודקים כל תשובה אחת אחת.':'בודקים כל אפשרות מול מה שידוע מהשאלה, ופוסלים את מה שלא מתאים.');
    }else{
      // שאלת מבדק: מסבירים איך ניגשים, בלי לגלות את התשובה לפני שעונים.
      var skill=box.dataset&&box.dataset.skill?box.dataset.skill:'';
      if(skill) steps.push((young?'הנושא כאן הוא: ':'המיומנות שנבדקת: ')+skill+'.');
      steps.push(young?'מחפשים בשאלה את הפרטים החשובים.':'מזהים את הנתונים החשובים בשאלה.');
      steps.push(young?'בודקים כל תשובה. איזו תשובה מתאימה לפרטים?':'בודקים כל אפשרות מול הנתונים, ופוסלים אפשרויות שלא מתאימות.');
      steps.push(young?'בוחרים את התשובה שמתאימה הכי טוב.':'בוחרים את האפשרות היחידה שמתאימה לכל הנתונים.');
    }
    if(right){
      steps.push('התשובה הנכונה היא: '+right.textContent.trim()+'.');
      steps.push(young?'בודקים שוב: האם התשובה מתאימה לשאלה? כן. סיימנו.':'בדיקה אחרונה: מציבים את התשובה בשאלה ומוודאים שהיא מתאימה לכל הנתונים.');
    }
    return steps;
  }
  function addButton(box){
    if(!box||box.dataset.explainBtn) return;
    var p=box.querySelector('p');
    if(!p||!box.querySelector('.opt')) return;
    box.dataset.explainBtn='1';
    var btn=document.createElement('button');
    btn.type='button'; btn.className='explainBtn';
    btn.textContent='הסבר — איך פותרים שלב אחרי שלב';
    btn.setAttribute('aria-expanded','false');
    var panel=document.createElement('div');
    panel.className='explainPanel'; panel.hidden=true;
    btn.onclick=function(){
      if(panel.hidden){
        var g=grade();
        panel.innerHTML='';
        var h=document.createElement('h4');
        h.textContent=g<=6?'הסבר פשוט, שלב אחרי שלב':'הסבר מפורט, שלב אחרי שלב';
        var ol=document.createElement('ol');
        stepsFor(box).forEach(function(s,i,arr){
          var li=document.createElement('li');
          li.textContent=s;
          if(/^התשובה הנכונה/.test(s)) li.className='explainAnswer';
          ol.appendChild(li);
        });
        panel.appendChild(h); panel.appendChild(ol);
        panel.hidden=false;
        btn.textContent='סגירת ההסבר';
        btn.setAttribute('aria-expanded','true');
      }else{
        panel.hidden=true;
        btn.textContent='הסבר — איך פותרים שלב אחרי שלב';
        btn.setAttribute('aria-expanded','false');
      }
    };
    p.after(btn); btn.after(panel);
  }
  function scan(){
    document.querySelectorAll('.q,.diagQ').forEach(addButton);
    document.querySelectorAll('.practiceHint').forEach(function(h){ h.remove(); });
  }
  if(window.MutationObserver){
    var mo=new MutationObserver(function(){ scan(); });
    var start=function(){ mo.observe(document.body,{childList:true,subtree:true}); scan(); };
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
  }else{
    document.addEventListener('DOMContentLoaded',scan);
  }
})();
