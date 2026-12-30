// The whole lesson, free with the picture: five points on the mosque, then three quick questions.
window.Lesson=(()=>{
const S=[
 {p:[.02,.02,.17],q:'لمن كانت هذه الأرض؟',a:'كانت لغلامين يتيمين، سهل وسهيل. ولم يقبلها النبي صلى الله عليه وسلم هدية، بل اشتراها منهما.'},
 {p:[-.12,.055,.13],q:'مم بُنيت الجدران؟',a:'من اللَّبِن، وهو طوب من طين وقش يجفّ في الشمس.'},
 {p:[.0,.075,-.03],q:'ما الذي يحمل السقف؟',a:'جذوع النخل صارت أعمدة، وجريد النخل صار سقفاً وظلاً.'},
 {p:[.125,.03,.175],q:'من حمل اللَّبِن؟',a:'حمله الصحابة رضي الله عنهم، وكان النبي صلى الله عليه وسلم ينقله معهم بنفسه.'},
 {p:[-.0,.12,.12],q:'لماذا لا تقع اللبنة؟',a:'لأن أختها تمسكها. وفي الحديث: «المؤمن للمؤمن كالبنيان يشدّ بعضه بعضاً».'}];
const Q=[
 {q:'كيف أخذ النبي صلى الله عليه وسلم الأرض؟',o:['اشتراها','أخذها هدية'],y:0},
 {q:'مم صُنعت الأعمدة؟',o:['من الرخام','من جذوع النخل'],y:1},
 {q:'ما اللَّبِن؟',o:['طوب من طين','نوع من الحجارة'],y:0}];
const css=document.createElement('style');css.textContent='#ls{position:fixed;left:12px;right:12px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:5;max-width:520px;margin:auto;background:rgba(20,31,51,.93);color:#ECECDE;border:1px solid #BF9C5B;border-radius:20px;padding:14px 18px;font:18px/1.65 "Segoe UI",Tahoma,sans-serif;text-align:right;direction:rtl}#ls b{display:block;color:#D9C39A;font-size:20px;text-wrap:balance}#ls p{margin:4px 0 0;text-wrap:pretty}#ls .r{display:flex;gap:10px;margin-top:12px}#ls button{flex:1;min-height:48px;border-radius:24px;border:1px solid #BF9C5B;background:none;color:#ECECDE;font:inherit;font-weight:700}#ls button.g{background:#BF9C5B;color:#141F33}#ls button.no{opacity:.45}#ls i{display:block;height:5px;border-radius:3px;background:#35445f;margin-bottom:10px;font-style:normal}#ls i u{display:block;height:100%;border-radius:3px;background:#BF9C5B}';document.head.append(css);
let box,on=()=>{},n=-1;
const show=(k,h,btn)=>{box.innerHTML='<i><u style="width:'+Math.round(k*100)+'%"></u></i>'+h+'<div class="r"></div>';for(const[t,f,c]of btn){const b=document.createElement('button');b.textContent=t;b.className=c||'';b.onclick=()=>f(b);box.lastChild.append(b)}};
const step=i=>{n=i;on(i);const s=S[i];show(i/8,'<b>'+s.q+'</b><p>فكّر أولاً، ثم اكشف الجواب.</p>',[['اكشف الجواب',()=>show((i+1)/8,'<b>'+s.q+'</b><p>'+s.a+'</p>',[[i<4?'اللبنة التالية':'هل أتذكّر؟',()=>i<4?step(i+1):quiz(0),'g']]),'g']])};
const quiz=i=>{n=-1;on(-1);if(i==3)return show(1,'<b>أحسنت يا بنّاء!</b><p>احكِ لأهلك الآن: كيف بُني المسجد؟ ثم ساعد أحداً في بيتك، فهذه لبنتك اليوم.</p>',[['أعد الرحلة',()=>step(0)],['أستكشف وحدي',()=>pill(),'g']]);
 const x=Q[i];show((5+i)/8,'<b>'+x.q+'</b><p id="lm">اختر الجواب.</p>',x.o.map((t,k)=>[t,b=>{if(k==x.y){b.className='g';box.querySelector('#lm').textContent='صحيح!';setTimeout(()=>quiz(i+1),900)}else{b.className='no';box.querySelector('#lm').textContent='قريب! جرّب الجواب الآخر.'}}]))};
const pill=()=>{n=-1;on(-1);box.innerHTML='<button class="g" style="width:100%">خمس لبنات، وخمس حكايات</button>';box.firstChild.onclick=()=>step(0)};
return{S,start(parent,cb){if(box)return;on=cb||on;box=document.createElement('div');box.id='ls';box.setAttribute('role','region');box.setAttribute('aria-live','polite');(parent||document.body).append(box);pill()},hide(){box&&box.remove();box=null},get i(){return n}}})();
