/* ---------- the app ---------- */
function logEv(ev,meta){try{if(window.dietaiLog)window.dietaiLog(ev,meta);}catch(e){}}
var ICON=['🌅','☀️','🍵','🌙'],SHORT=[['Breakfast','नाश्ता'],['Lunch','दोपहर'],['Snack','शाम'],['Dinner','रात']];
/* line icons, drawn on one 24-unit grid */
var IC={share:'M12 15V3.500M7.500 8L12 3.500 16.500 8M5 13v5.500A2 2 0 0 0 7 20.500h10a2 2 0 0 0 2-2V13',swap:'M4 9h13.500M13.500 4.500L18 9l-4.500 4.500M20 15.500H6.500M10.500 11.500L6 15.500l4.500 4.500',play:'M8 5.500v13l10.500-6.500z',lock:'M7 10.500V8a5 5 0 0 1 10 0v2.500M5.500 10.500h13v9.500h-13z',plus:'M12 5v14M5 12h14'};
function icon(n,s){return '<svg width="'+(s||22)+'" height="'+(s||22)+'" viewBox="0 0 24 24" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+IC[n]+'"/></svg>';}

/* ---------- the family ----------
   One pot, everybody's own plate, for adults only: children and teenagers have different needs, so no plate is sized for
   them. Three sizes (SIZES in app1.js). Nobody's goal or calorie cut touches another person's plate, and no calories are shown
   for them. */
var fam=load('dietai_fam',null);
if(!fam||!Array.isArray(fam.p))fam={on:0,at:0,p:[]};
fam.p=fam.p.filter(function(w){return w&&w.z>=1&&w.z<4;}).slice(0,5);
function sizeName(z){return pickL([0,['Small','छोटी'],['Usual','आम'],['Big','बड़ी']][z]);}
function whoName(w){return w.n||L('Family','घर');}
function planFor(w){var q={},k;for(k in lastPlan)q[k]=lastPlan[k];q.lean=lastPlan.target<1700?1:0;q.target=SIZES[w.z];q.protein=q.pmin=q.more=0;q.only=w.v&&lastPlan.diet!=='veg'?'v':'';return q;}
/* everybody eats what is on the first plate, also when the engine changed a dish there to hold enough protein */
function sameFood(q,i){q.put=Object.assign({},q.put);dayOf(i).meals.forEach(function(m,s){q.put[i+'-'+s]=m.id;});return q;}
var dayCache={},dayKey='';
function dayFor(i,w){
  var k=JSON.stringify(lastPlan);if(k!==dayKey){dayKey=k;dayCache={};}
  var c=i+'/'+(w?w.z+(w.v?'v':''):'');return dayCache[c]||(dayCache[c]=F.buildDay(w?sameFood(planFor(w),i):lastPlan,i));
}
function dayOf(i){return dayFor(i);}
/* Plus for the family, or the day the first person was added: a real look before anybody pays */
function famOn(){return fam.p.length>0&&(plusPeople()>1||fam.on===TODAY||!plansOpen());}
/* before the family plan can be bought, nobody is sent to it: the plates are simply free */
function plansOpen(){return PAY.on!==false;}
function everyone(i){return [{n:L('You','आप'),me:1,d:dayOf(i)}].concat(fam.p.map(function(w){return {n:whoName(w),w:w,d:dayFor(i,w)};}));}
/* what to cook in all for one meal, rounded up to what a kitchen can measure */
function potOf(list,s){
  var by={},out=[];list.forEach(function(e){var m=e.d.meals[s];m.ps.concat(m.adds).forEach(function(x){if(by[x.c.id])by[x.c.id].q+=x.q;else out.push(by[x.c.id]={c:x.c,q:x.q});});});
  return out.map(function(x){var u=x.c.P.u,st=u==='katori'?.5:u==='g'?50:1;return {c:x.c,q:Math.ceil(x.q/st-.01)*st};});
}

/* ---------- moving around ---------- */
function enter(){
  var t=afterPlan||'today';afterPlan=null;if(t==='today'&&tStop&&qStops){tStop=0;qStops++;}
  closeSetup();document.body.classList.add('home');selSlot=null;reelKey='';
  /* a new plan opens on a proper meal, not on the four o'clock snack */
  if(lastPlan&&Date.now()-(lastPlan.at||0)<6e4&&nextSlot()===2)selSlot=3;
  payMsg('');renderAll();accountTouch();openTab(t);tourLink();
}
function renderAll(){if(!lastPlan)return;renderToday('pop');renderPremium();renderKitchens();renderTour();renderMe();}
var curTab='today',DARK=window.matchMedia?matchMedia('(prefers-color-scheme:dark)'):{matches:false};
function oncePerVisit(ev){try{if(sessionStorage.getItem('dietai_'+ev))return;sessionStorage.setItem('dietai_'+ev,'1');}catch(e){}logEv(ev);}
function openTab(t){
  curTab=t;document.body.dataset.tab=t;if(t!=='week'&&!checkoutOpen)forceOffer=gifting=false;[].forEach.call(document.querySelectorAll('.tabpage'),function(p){p.classList.toggle('on',p.id==='tab'+t.charAt(0).toUpperCase()+t.slice(1));});
  [].forEach.call(document.querySelectorAll('.tabbar button'),function(b){var on=b.dataset.tab===t;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false');});
  document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,0);document.documentElement.style.scrollBehavior='';
  light();if(t==='today')toSlide(selSlot,true);
  if(t==='week'){renderPremium();if(isPremium())oncePerVisit('pack_opened');}if(t==='kitchens')renderKitchens();if(t==='me')renderMe();
}
[].forEach.call(document.querySelectorAll('.tabbar button'),function(b){b.onclick=function(){buzz(6);tabTo(b.dataset.tab);};});
/* a tab somebody opened by hand: Back returns to Today */
function tabTo(t){openTab(t);if(t!=='today'){if(!tStop)tStop=addStop({t:1});}else if(tStop){tStop=0;dropStops(1);}}
/* the light of the meal colours the page, and the strip of screen above it on a phone */
var SKY=[['#FFD9AE','#4A3420'],['#BFE0EF','#22404D'],['#FFBE8C','#54301D'],['#161D33','#141A2E']],PAGE=['#F1F3F3','#0F1113'];
function light(){
  var on=document.body.classList.contains('home')&&curTab==='today',m=selSlot===null?1:selSlot;
  $('scene').dataset.m=m;document.body.classList.toggle('on-today',on);document.body.classList.toggle('dark-scene',on&&(m===3||DARK.matches));
  var home=document.body.classList.contains('home'),c=on?SKY[m]:home?PAGE:SKY[+$('hero').dataset.m||1];
  [].forEach.call(document.querySelectorAll('meta[name=theme-color]'),function(x,k){x.content=c[k];});
}

/* which meal is next, by the clock and by what is already eaten */
var selSlot=null;
function ate(i,s){return eaten[i]&&eaten[i][s];}
function nextSlot(){
  var h=new Date().getHours()+new Date().getMinutes()/60,s=h<10.75?0:h<15.75?1:h<18.75?2:3;
  for(var k=s;k<4;k++)if(!ate(TODAY,k))return k;return s;
}
/* the picture, then the amount, then the food, the way a recipe is read */
function bits(x){
  var P=x.c.P,n=F.num(x.q);
  if(LANG==='hi')return F.bitsHi(x);
  if(P.u==='g')return [n+' g',P.n];
  if(P.u==='katori')return [n+' katori',P.n];
  if(P.u==='spoon')return [n+(x.q>1?' spoons':' spoon'),P.n];
  if(P.u==='egg')return [n+(x.q>1?' eggs':' egg'),L('as ','')+P.n];
  return [n,x.q>1?P.ns:P.n];
}
var WHY={soyachunks:['for protein; cook into the dal or sabzi','प्रोटीन के लिए, दाल या सब्ज़ी में पकाएँ']};
function amounts(m){
  function row(x,why){var b=bits(x),g=/^(.*?) \(([^()]*)\)$/.exec(b[1]),nm=g?g[1]:b[1],sm=why||(g?g[2]:'');return '<li'+(why?' class="add"':'')+'>'+thumb(x)+'<b>'+esc(b[0])+'</b><span>'+esc(nm)+(sm?'<small>'+esc(sm)+'</small>':'')+'</span></li>';}
  return '<ul class="amounts">'+m.ps.map(function(x){return row(x);}).join('')+m.adds.map(function(x){return row(x,x.ex?(lastPlan.plain?L('for this size of plate','इस नाप की थाली के लिए'):L('to reach your calories','कैलोरी पूरी करने के लिए')):pickL(WHY[x.c.id]||['for protein','प्रोटीन के लिए']));}).join('')+'</ul>';
}
/* Many dishes are cooked in several states. One picked from a state's own list counts for that state;
   otherwise the home state comes first, then the state it is best known in. */
function stateFor(m,i,s){
  if(!m.st.length)return null;var k=i+'-'+s,f=(lastPlan.from||{})[k];
  if(f&&(lastPlan.put||{})[k]===m.id&&m.st.indexOf(f)>=0)return f;
  return m.st.indexOf(lastPlan.home)>=0?lastPlan.home:m.st[0];
}
function all(m){return m.ps.concat(m.adds);}
/* a plate from a day: small pictures unless big is asked for */
function plateOf(m,cls,done,big){return plateSVG(all(m),{cls:cls||'',eaten:done,label:titleOf(m),s:!big});}
function disc(svg){return '<div class="disc">'+svg+'</div>';}
function titleOf(m){return LANG==='hi'?m.hi:m.t;}
/* somebody in the house may cook it for the first time */
function howTo(m){
  var r=lastPlan.rule,add=r==='jain'?' Jain':r==='satvik'?' no onion garlic':r==='vegan'?' vegan':r==='vrat'?' vrat':'';
  return 'https://www.youtube.com/results?search_query='+encodeURIComponent(LANG==='hi'?m.hi+(r==='jain'?' जैन':r==='satvik'?' बिना प्याज लहसुन':r==='vegan'?' वीगन':'')+' रेसिपी':m.t+add+' recipe');
}
function renderToday(anim){
  if(!lastPlan)return;var d=dayOf(TODAY);if(selSlot===null)selSlot=nextSlot();
  $('when').textContent=dateText(TODAY)+(count(TODAY)===4?L('. Day complete','। दिन पूरा'):'');light();renderReel(anim);renderMeal();
  renderMsg();renderWeek7();renderTomorrow();renderWater();renderTracker();
}
/* everything that changes when another meal is chosen */
function renderMeal(){
  var d=dayOf(TODAY);
  $('meals4').innerHTML=d.meals.map(function(m,s){return '<button type="button" data-s="'+s+'" class="'+(s===selSlot?'on':'')+(ate(TODAY,s)?' ate':'')+'" aria-pressed="'+(s===selSlot)+'">'+esc(pickL(SHORT[s]))+'</button>';}).join('');
  renderNow(d);renderFamToday();
}
/* what an ordinary plate is, and is not */
function plainSay(){return L('An ordinary home plate for a healthy adult, estimated. It is not worked out for your body, and it is not a diet. With an illness, a pregnancy or a weight that worries you, ask a doctor or a registered dietitian.','स्वस्थ बड़े व्यक्ति की आम घर की थाली, अनुमान से। यह आपके शरीर के हिसाब से नहीं निकाली गई, और यह डाइट नहीं है। बीमारी, गर्भावस्था या वज़न की चिंता हो, तो डॉक्टर या रजिस्टर्ड डाइटीशियन से पूछिए।');}
/* from ordinary plates, or from a link: only the goal and the body are asked, the food answers are here */
function askBody(note){given={home:1,state:1,diet:1,rule:1};if(form.goal==='')form.goal=null;openSetup({keep:1,note:typeof note==='string'?note:''});}
function renderNow(d){
  var kat=all(d.meals[selSlot]).some(function(x){return x.c.P.u==='katori';})?L('1 katori is a small steel bowl, about 150 ml.','1 कटोरी यानी करीब 150 मिली।'):'',low=d.low?L('The protein estimate for today is below the daily minimum. Please ask a dietitian.','आज के प्रोटीन का अनुमान रोज़ की न्यूनतम मात्रा से कम है। किसी डाइटीशियन से पूछिए।')
    :d.raised>=40&&!lastPlan.plain?L('Today is about '+Math.round(d.raised/10)*10+' kcal above your number, so that it holds enough protein.','आज करीब '+Math.round(d.raised/10)*10+' कैलोरी ज़्यादा है, ताकि प्रोटीन पूरा रहे।'):'';
  var notes=[lastPlan.plain?'':L('Estimated amounts.','अनुमानित मात्रा।'),kat,low].filter(Boolean),m=d.meals[selSlot],st=stateFor(m,TODAY,selSlot),done=!!ate(TODAY,selSlot),jainNight=selSlot===3&&lastPlan.rule==='jain';
  $('now').className='now'+(done?' done':'');
  $('now').innerHTML='<h2>'+esc(titleOf(m))+'</h2>'+
    '<p class="from">'+(st?esc(L('From ','')+stateName(st)+L('',' से'))+(kit[st]||done||st===lastPlan.home?'':' <em>'+L('new kitchen for you','आपके लिए नई रसोई')+'</em>'):esc(d.vrat?L('Vrat food','व्रत का खाना'):L('Everyday home food','रोज़ का घर का खाना')))+(jainNight?', '+L('before sunset if you keep chauvihar','चौविहार रखते हैं तो सूर्यास्त से पहले'):'')+'</p>'+
    amounts(m)+'<div class="acts"><button type="button" class="btn ate" id="ateBtn">'+(done?L('Eaten. Undo','खा लिया। वापस करें'):L('I ate this','मैंने यह खाया'))+'</button>'+(done?'':'<button type="button" class="btn quiet ic" id="swapBtn">'+icon('swap')+L('Swap','बदलें')+'</button>')+'<button type="button" class="btn quiet ic" id="picBtn" aria-label="'+L('Share this plate as a picture','इस थाली की तस्वीर भेजें')+'">'+icon('share',24)+'</button></div>'+
    '<div class="facts" id="portionNote">'+(lastPlan.plain?'':'<div><b>'+nf(m.k)+'</b><span>'+L('kcal','कैलोरी')+'</span></div><div><b>'+m.p+L(' g',' ग्राम')+'</b><span>'+L('protein','प्रोटीन')+'</span></div>')+'<a href="'+esc(howTo(m))+'" target="_blank" rel="noopener" id="howBtn">'+icon('play',18)+L('How to make it','कैसे बनाएँ')+'</a></div>'+
    (notes.length?'<p class="kc">'+notes.join(' ')+'</p>':'')+
    (lastPlan.plain?'<p class="kc">'+plainSay()+'</p><button type="button" class="link" id="fitBtn">'+L('Work it out for me','मेरे हिसाब से निकालें')+'</button>':'')+
    (d.vrat?'<p class="vrat">'+L('Vrat plate today: no wheat, rice, dal, onion or garlic. ','आज व्रत की थाली: गेहूँ, चावल, दाल, प्याज़, लहसुन नहीं। ')+'<button type="button" class="link" id="vratBtn">'+L('Back to my usual plate','रोज़ की थाली पर लौटें')+'</button></p>':canVrat()?'<button type="button" class="link" id="vratBtn">'+L('Keeping a vrat today?','आज व्रत है?')+'</button>':'');
  if($('fitBtn'))$('fitBtn').onclick=askBody;
  $('ateBtn').onclick=function(){done?unEat(selSlot):eat(selSlot);};
  if($('swapBtn'))$('swapBtn').onclick=function(){swapMeal(selSlot);};
  $('picBtn').onclick=shareImage;
  if($('vratBtn'))$('vratBtn').onclick=function(){var v=lastPlan.vr=lastPlan.vr||{};if(v[TODAY])delete v[TODAY];else v[TODAY]=1;Object.keys(v).forEach(function(k){if(+k<TODAY-1)delete v[k];});if(eaten[TODAY]&&!count(TODAY))delete eaten[TODAY];save('dietai_plan',lastPlan);buzz(8);renderAll();window.scrollTo(0,0);};
}

/* ---------- the four plates, side by side ----------
   Swipe, or tap a meal's name. The plate in front has the big pictures; the others get theirs a moment later. */
var reelKey='',reelBusy=0,reelBig={},GOT={};
/* pictures first, then the plate: on a slow line the steel waits empty instead of filling up in bits */
function fetchPics(urls,most){return Promise.race([Promise.all(urls.map(function(u){return GOT[u]||new Promise(function(ok){var i=new Image();i.onload=function(){GOT[u]=1;ok();};i.onerror=ok;i.src=u;});})),new Promise(function(ok){setTimeout(ok,most||4000);})]);}
document.addEventListener('error',function(e){if(e.target&&/^(image|img)$/i.test(e.target.tagName))e.target.style.visibility='hidden';},true); /* no internet and never seen before: no broken-picture sign */
function renderReel(anim){
  var d=dayOf(TODAY),k=JSON.stringify([TODAY,d.meals.map(function(m,s){return [m.id,ate(TODAY,s)?1:0,all(m).map(function(x){return x.c.id+x.q;})];})]);
  if(k===reelKey){toSlide(selSlot);return;}
  reelKey=k;reelBig={};reelBig[selSlot]=1;var now=selSlot,urls=plateUrls(all(d.meals[now])),here=urls.every(function(u){return GOT[u];});
  function front(){return plateOf(d.meals[now],anim,!!ate(TODAY,now),true);}
  $('reel').innerHTML=d.meals.map(function(m,s){return '<div class="slide" data-s="'+s+'">'+disc(s!==now?plateOf(m,'',!!ate(TODAY,s)):here?front():plateSVG([],{label:titleOf(m)}))+'</div>';}).join('');
  if(!here)fetchPics(urls,2500).then(function(){if(k===reelKey)$('reel').children[now].firstElementChild.innerHTML=front();});
  toSlide(selSlot,true);clearTimeout(renderReel.t);renderReel.t=setTimeout(function(){[0,1,2,3].forEach(sharpen);},1400);
}
function sharpen(s){
  if(reelBig[s]||!lastPlan)return;reelBig[s]=1;var k=reelKey,m=dayOf(TODAY).meals[s];
  fetchPics(plateUrls(all(m)),15000).then(function(){
    if(k!==reelKey)return;var el=$('reel').children[s];if(el)el.firstElementChild.innerHTML=plateOf(m,'',!!ate(TODAY,s),true);});
}
function toSlide(s,now){
  var b=$('reel'),el=b.children[s];if(!el||!b.clientWidth)return;var x=el.offsetLeft-(b.clientWidth-el.offsetWidth)/2;if(Math.abs(b.scrollLeft-x)<3)return;
  reelBusy=Date.now()+(now?120:650);if(now)b.scrollLeft=x;else b.scrollTo({left:x,behavior:'smooth'});
}
$('reel').addEventListener('scroll',function(){
  if(Date.now()<reelBusy)return;var b=$('reel'),c=b.scrollLeft+b.clientWidth/2,best=0,bd=1e9;
  [].forEach.call(b.children,function(el,i){var m=Math.abs(el.offsetLeft+el.offsetWidth/2-c);if(m<bd){bd=m;best=i;}});
  if(best!==selSlot){selSlot=best;buzz(4);sharpen(best);light();renderMeal();}
},{passive:true});
$('reel').addEventListener('click',function(e){var b=e.target.closest('.slide');if(b&&+b.dataset.s!==selSlot)pickMeal(+b.dataset.s);});
$('meals4').addEventListener('click',function(e){var b=e.target.closest('button');if(b)pickMeal(+b.dataset.s);});
function pickMeal(s){selSlot=s;buzz(5);sharpen(s);light();renderMeal();toSlide(s);var b=$('meals4').children[s];if(b)b.focus({preventScroll:true});}
window.addEventListener('resize',function(){if(curTab==='today'&&lastPlan)toSlide(selSlot,true);});
document.addEventListener('keydown',function(e){
  if(curTab!=='today'||!lastPlan||!$('planner').hidden||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  var s=selSlot+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0);if(s!==selSlot&&s>=0&&s<4)pickMeal(s);
});

/* "I ate this": the food leaves the plate and the steel shines. The reward is for eating the meal,
   never for eating less, and nothing here is lost by missing a day. */
function eat(s){
  var m=dayOf(TODAY).meals[s],st=stateFor(m,TODAY,s);eaten[TODAY]=eaten[TODAY]||{};eaten[TODAY][s]=m.id;save('dietai_eaten',eaten);
  var fresh=false;if(st&&!kit[st]){var col=mainOf(m.ps);kit[st]={d:m.id,i:TODAY,c:col?col.c.P.col:'y'};save('dietai_kitchens',kit);fresh=true;kitNew[st]=1;}
  buzz(14);logEv('meal_eaten',{n:Object.keys(eaten).length,fresh:fresh});
  toSlide(s);var svg=$('reel').children[s].querySelector('svg.plate');svg.classList.remove('pop');svg.classList.add('eaten');setTimeout(function(){svg.classList.add('sweep');},260);
  var b=$('ateBtn');b.textContent=L('Eaten','खा लिया');$('now').classList.add('done');$('meals4').children[s].classList.add('ate');
  var n=count(TODAY),done=n===4;
  toast(done?L('Four clean plates. Day complete.','चारों थाली साफ़। दिन पूरा।'):fresh?L('New kitchen: ','नई रसोई: ')+stateName(st)+L('. That makes '+Object.keys(kit).length+' of 31.','। 31 में से '+Object.keys(kit).length+'।'):L('Clean plate.','थाली साफ़।'));
  accountTouch();
  setTimeout(function(){if(!done){var nx=null;for(var k=0;k<4;k++){var j=(s+1+k)%4;if(!ate(TODAY,j)){nx=j;break;}}if(nx!==null&&selSlot===s)selSlot=nx;}reelKey='';renderToday(done?'':'pop');renderKitchens();renderTour();},1250);
}
/* the food a dish is known by: not the bread or rice, not the pickle on the side */
function unEat(s){if(eaten[TODAY])delete eaten[TODAY][s];save('dietai_eaten',eaten);renderToday('pop');renderTour();}
function count(i){return eaten[i]?Object.keys(eaten[i]).length:0;}
function swapMeal(s,i){
  var today=i===undefined||i===TODAY,at=today?TODAY:i,k=at+'-'+s,put=lastPlan.put[k],sw=lastPlan.sw[k],ok=false,most=F.swapCount(lastPlan,at,s)+1;delete lastPlan.put[k];
  for(var t=0;t<most&&!ok;t++){lastPlan.sw[k]=(lastPlan.sw[k]|0)+1;ok=!F.buildDay(lastPlan,at).low;}
  if(!ok){if(put)lastPlan.put[k]=put;if(sw)lastPlan.sw[k]=sw;else delete lastPlan.sw[k];toast(L('Any other dish here would leave the day short of protein, so this one stays.','यहाँ कोई और व्यंजन रखने से दिन में प्रोटीन कम पड़ जाता, इसलिए यही रहेगा।'));return;}
  tidy();save('dietai_plan',lastPlan);buzz(6);
  if(!today)return;renderToday('pop');var b=$('swapBtn');if(b)b.focus({preventScroll:true});
}
function tidy(){['sw','put','from'].forEach(function(o){var m=lastPlan[o]||{};Object.keys(m).forEach(function(k){if(+k.split('-')[0]<TODAY-1)delete m[k];});lastPlan[o]=m;});}

/* ---------- everybody's plates, today ---------- */
function plateRow(e,s){var m=e.d.meals[s];return '<li>'+plateOf(m)+'<div><b>'+esc(e.n)+'</b><span>'+esc(F.sayAll(all(m),LANG,1))+'</span></div></li>';}
function potHtml(list,s){return '<div class="pot"><b>'+esc(L('Cook in all, for '+list.length,'कुल पकाना है, '+list.length+' लोगों के लिए'))+'</b><br>'+esc(F.sayAll(potOf(list,s),LANG,1))+'</div>';}
function renderFamToday(){
  var box=$('famToday');box.parentNode.classList.toggle('fam-on',famOn());
  if(famOn()){
    var l=everyone(TODAY);
    box.innerHTML='<h3>'+esc(L('Everybody\'s '+pickL(SHORT[selSlot]).toLowerCase(),'सबकी थाली: '+pickL(SHORT[selSlot])))+'</h3><ul class="fam">'+l.map(function(e){return plateRow(e,selSlot);}).join('')+'</ul>'+potHtml(l,selSlot)+
      (plusPeople()>1||!plansOpen()?'<button type="button" class="link" data-fam="edit">'+L('Change who eats here','घर के लोग बदलें')+'</button>':'<p class="small" style="margin-top:12px">'+esc(L('Free today, so you can see how it works. After that it is part of Plus for families.','आज मुफ़्त है, ताकि आप देख सकें। इसके बाद यह परिवार वाले Plus में है।'))+'</p><button type="button" class="link" data-fam="buy">'+L('See the family plan','परिवार का प्लान देखें')+'</button>');
    return;
  }
  /* the example: the first meal, from the one on the screen, where the three plates really differ */
  var have=fam.p.length,days=[1,2,3].map(function(z){return dayFor(TODAY,{z:z}).meals;}),two=function(x){return F.sayAll(all(x).slice(0,2),LANG,1).replace(/ \([^)]*\)/g,'');},
    at=[selSlot,3,1,0,2].filter(function(s){var t=days.map(function(d){return two(d[s]);});return t[0]!==t[1]&&t[1]!==t[2];})[0];if(at===undefined)at=selSlot;
  box.innerHTML='<h3>'+L('One pot, everybody\'s own plate','एक ही खाना, सबकी अपनी थाली')+'</h3><p class="small">'+esc(have?L('Plates for '+fam.p.map(whoName).join(', ')+' are part of Plus for families.',fam.p.map(whoName).join(', ')+' की थालियाँ परिवार वाले Plus में हैं।'):L('Which other adults eat at home? Add them and see about how much goes on each plate, and how much to cook in all. ','घर में और कौन-कौन बड़े खाते हैं? उन्हें जोड़िए और देखिए हर थाली में करीब कितना जाएगा और कुल कितना पकाना है। ')+(plansOpen()?L('Today is free.','आज मुफ़्त है।'):L('It is free.','यह मुफ़्त है।')))+'</p>'+
    '<div class="trio">'+days.map(function(d,z){var x=d[at];return '<div>'+disc(plateSVG(all(x),{s:1}))+'<b>'+esc(sizeName(z+1))+'</b><span>'+esc(two(x))+'</span></div>';}).join('')+'</div>'+
    '<button type="button" class="btn quiet wide" data-fam="'+(have?'buy':'edit')+'">'+(have?L('See the family plan','परिवार का प्लान देखें'):L('Add my family','घर के लोग जोड़ें'))+'</button>';
}
$('famToday').addEventListener('click',function(e){var b=e.target.closest('[data-fam]');if(b)famGo(b.dataset.fam);});
function famGo(a){if(a==='buy'){setWho('home');logEv('week_cta_click',{premium:isPremium(),via:'family'});tabTo('week');showOffer();return;}tabTo('me');if(!fam.p.length)famAdd();var b=$('famBox');b.scrollIntoView({block:'center'});var i=b.querySelector('input');if(i)i.focus({preventScroll:true});}
/* the list of people, in You */
var FAM_SAY=[['Mummy','मम्मी'],['Papa','पापा'],['Dadi','दादी'],['Nana','नाना'],['Bhabhi','भाभी']];
function renderFamBox(){
  var veg=lastPlan&&lastPlan.diet!=='veg';
  $('famBox').innerHTML='<h3>'+L('Who eats at home','घर में कौन-कौन खाता है')+'</h3><p class="small">'+L('Up to six adults, you included. A nickname is enough: it stays on this phone'+(ACCT?', in your locked account':'')+' and in the messages you send.','आपको मिलाकर छह बड़े लोग तक। पुकारने का नाम काफ़ी है: वह इसी फ़ोन में'+(ACCT?', आपके ताला लगे अकाउंट में':'')+' और आपके भेजे संदेशों में रहता है।')+'</p><div class="ppl">'+fam.p.map(function(w,i){
    return '<div data-i="'+i+'"><input type="text" maxlength="24" value="'+esc(w.n||'')+'" placeholder="'+esc(pickL(FAM_SAY[i%5]))+'" aria-label="'+L('Name','नाम')+'" autocomplete="off"><button type="button" class="x" data-x="1" aria-label="'+esc(L('Remove ','हटाएँ ')+whoName(w))+'">×</button><div class="seg" role="group" aria-label="'+L('Plate','थाली')+'">'+[1,2,3].map(function(z){return '<button type="button" data-z="'+z+'" class="'+(w.z===z?'on':'')+'" aria-pressed="'+(w.z===z)+'">'+esc(sizeName(z))+'</button>';}).join('')+'</div>'+
      (veg?'<label class="tick"><input type="checkbox" data-v="1"'+(w.v?' checked':'')+'><span>'+L('Eats veg only','सिर्फ़ शाकाहारी')+'</span></label>':'')+'</div>';}).join('')+'</div>'+
    (fam.p.length<5?'<button type="button" class="btn quiet wide" data-add="1">'+(fam.p.length?L('Add another person','एक और व्यक्ति जोड़ें'):L('Add a person','व्यक्ति जोड़ें'))+'</button>':'')+
    (fam.p.length?'<p class="small" style="margin-top:12px">'+L('These are cooking estimates for healthy adults, not a diet for anybody. Children and teenagers have different needs, so their plates are not sized here: cook a little extra for them, and ask a doctor or dietitian if you need amounts.','यह स्वस्थ बड़ों के लिए पकाने का अनुमान है, किसी की डाइट नहीं। बच्चों और किशोरों की ज़रूरत अलग होती है, इसलिए उनकी थाली यहाँ नहीं नापी जाती: उनके लिए थोड़ा ज़्यादा पकाइए, और मात्रा चाहिए तो डॉक्टर या डाइटीशियन से पूछिए।')+'</p>'+(famOn()?'':'<button type="button" class="link" data-fam="buy">'+L('See the family plan','परिवार का प्लान देखें')+'</button>'):'');
}
function famAdd(){if(fam.p.length>=5)return;fam.p.push({n:'',z:[2,3,1,2,2][fam.p.length],v:0});if(!fam.on)fam.on=TODAY;famSave();logEv('share_plan',{as:'family',n:fam.p.length+1});}
function famSave(typing){fam.at=Date.now();save('dietai_fam',fam);if(!typing)renderFamBox();if(lastPlan){renderFamToday();renderMsg();renderPremium();}accountTouch();}
$('famBox').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;var r=b.closest('[data-i]'),i=r?+r.dataset.i:-1;
  if(b.dataset.fam)famGo(b.dataset.fam);
  else if(b.dataset.add){famAdd();var l=$('famBox').querySelectorAll('.ppl input[type=text]');if(l.length)l[l.length-1].focus();}
  else if(b.dataset.x){fam.p.splice(i,1);famSave();}
  else if('z' in b.dataset){fam.p[i].z=+b.dataset.z;buzz(6);famSave();}
});
$('famBox').addEventListener('input',function(e){var r=e.target.closest('[data-i]');if(!r||e.target.type!=='text')return;fam.p[+r.dataset.i].n=e.target.value.trim().slice(0,24);fam.at=Date.now();save('dietai_fam',fam);});
$('famBox').addEventListener('change',function(e){var r=e.target.closest('[data-i]');if(!r)return;var name=e.target.type==='text';if(e.target.dataset.v)fam.p[+r.dataset.i].v=e.target.checked?1:0;famSave(name);}); /* the list is not redrawn after a name, or the tap that ended the typing would be lost */

/* ---------- the message to the kitchen ----------
   In many homes one person plans and another cooks. Final amounts for each dish, anything added put with
   the meal it belongs to, the home's food rule, and no calories, weight or goal. With a family: what to cook
   in all, then whose plate gets how much. */
var msgLang=load('dietai_msg',LANG);
var RULE_LINE={jain:['No onion, garlic, potato or other roots. Use hing and tomato.','प्याज़, लहसुन, आलू या ज़मीन के नीचे की कोई सब्ज़ी नहीं। हींग और टमाटर डालें।'],satvik:['No onion or garlic. Use hing and tomato.','प्याज़ और लहसुन नहीं। हींग और टमाटर डालें।'],halal:['Halal meat only.','सिर्फ़ हलाल मांस।'],sikh:['No halal meat, please.','हलाल मांस नहीं।'],vegan:['No milk, curd, paneer or ghee.','दूध, दही, पनीर या घी नहीं।'],vrat:['Vrat today: no wheat, rice, dal, onion or garlic. Use sendha namak.','आज व्रत है: गेहूँ, चावल, दाल, प्याज़, लहसुन नहीं। सेंधा नमक डालें।']};
var SLOT_HI=['नाश्ता','दोपहर का खाना','शाम का नाश्ता','रात का खाना'];
function planText(lang,i){
  if(!lastPlan)return'';lang=lang||msgLang;i=i===undefined?TODAY:i;var hi=lang==='hi',d=dayOf(i),o=[],ev=famOn()?everyone(i):null,n=ev?ev.length:1;
  var forN=hi?(n>1?n+' लोगों के लिए':'एक व्यक्ति के लिए'):(n>1?'for '+n+' people':'for one person');
  o.push(i===TODAY?(hi?'*आज का खाना*, ':"*Today's food*, ")+forN:'*'+(hi?DOWL[i%7][1]+' का खाना*, ':DOWL[i%7][0]+"'s food*, ")+forN,'');
  d.meals.forEach(function(m,s){
    var names=[];(ev||[{d:d}]).forEach(function(e){var t=hi?e.d.meals[s].hi:e.d.meals[s].t;if(names.indexOf(t)<0)names.push(t);});
    o.push(ICON[s]+' *'+(hi?SLOT_HI[s]:F.SLOTS[s][0])+'*'+(s===3&&lastPlan.rule==='jain'?(hi?' (सूर्यास्त से पहले)':' (before sunset)'):'')+': '+names.join(hi?'; ':'; '));
    if(ev){
      o.push((hi?'कुल पकाएँ: ':'Cook in all: ')+F.sayAll(potOf(ev,s),lang));
      ev.forEach(function(e){o.push('• '+(e.me?(hi?'मेरे लिए':'Me'):e.n)+': '+F.sayAll(all(e.d.meals[s]),lang));});o.push('');
    }else o.push(F.sayAll(all(m),lang),'');
  });
  var r=d.vrat?RULE_LINE.vrat:RULE_LINE[lastPlan.rule];if(r&&!(!d.vrat&&F.RULES[lastPlan.rule].meat&&!d.meals.some(function(m){return m.g==='n';})))o.push((hi?'ध्यान रखें: ':'Please note: ')+r[hi?1:0],'');
  if((lastPlan.no||[]).length)o.push((hi?'इस घर में कभी नहीं: ':'Never in this home: ')+lastPlan.no.map(function(k){return hi?F.NEVER[k][1]:F.NEVER[k][0].toLowerCase();}).join(', '),'');
  o.push(hi?'1 कटोरी = करीब 150 मिली':'1 katori = about 150 ml','',(hi?'अपनी थाली मुफ़्त में बनाएँ: https://dietai.in/hi/':'Plan your own plate, free: https://dietai.in/')+'?utm_source=kitchen');
  return o.join('\n');
}
function renderMsg(){
  [].forEach.call($('msgLang').children,function(b){var on=b.dataset.l===msgLang;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  $('msg').innerHTML=esc(planText().replace(/\n+(अपनी थाली|Plan your own)[^\n]*$/,'').replace(/(^|, |: )([\d¼½¾]+) /gm,'$1$2\u00a0')).replace(/\*([^*\n]+)\*/g,'<b>$1</b>');$('msg').lang=msgLang;
}
$('msgLang').onclick=function(e){var b=e.target.closest('button');if(!b)return;msgLang=b.dataset.l;save('dietai_msg',msgLang);renderMsg();};
function sendWa(t){window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');}
function sharePlan(){if(!lastPlan)return;logEv('share_plan',{region:regionOf(lastPlan),as:famOn()?'kitchen_family':'kitchen',l:msgLang});sendWa(planText());}
$('kitchenBtn').onclick=sharePlan;

/* ---------- this week, tomorrow ---------- */
function renderWeek7(){
  var mon=TODAY-TODAY%7,h='',days=0;
  for(var i=mon;i<mon+7;i++){var n=count(i);h+='<div class="'+(n===4?'full ':'')+(i===TODAY?'today':'')+'"><div class="pp" style="--f:'+n*25+'"></div>'+esc(pickL(DOW[i%7]))+'</div>';}
  for(i=TODAY-6;i<=TODAY;i++)if(count(i))days++;
  $('weekHead').textContent=L('This week','यह हफ़्ता');$('week7').innerHTML=h;
  $('weekNote').textContent=!days?L('Tap "I ate this" after a meal and the week starts to fill.','खाने के बाद "मैंने यह खाया" दबाइए, हफ़्ता भरने लगेगा।'):Object.keys(eaten).filter(function(i){return count(i);}).length===1&&count(TODAY)?L('Day one. A new plate opens tomorrow morning.','पहला दिन। कल सुबह नई थाली खुलेगी।'):days===7?L('Seven days running. Your kitchen has a rhythm now.','लगातार सात दिन। अब यह आपकी आदत है।'):L('You showed up on '+days+' of the last 7 days. A missed day changes nothing, so just carry on.','पिछले 7 दिनों में '+days+' दिन आप आए। एक दिन छूटने से कुछ नहीं बिगड़ता, बस आगे बढ़िए।');
}
function renderTomorrow(){
  var d=dayOf(TODAY+1),m=null,on=isPremium();
  [3,1,0,2].forEach(function(s){var x=d.meals[s],st=stateFor(x);if(!m&&st&&!kit[st])m=x;});m=m||d.meals[3];var st=stateFor(m);
  $('tomorrow').innerHTML='<h3>'+L('Tomorrow','कल')+'</h3><div class="peekday">'+d.meals.map(function(x){return plateOf(x);}).join('')+'</div><p class="small">'+esc(on?d.meals.map(titleOf).join(', '):st?L('Something from '+stateName(st)+' is on tomorrow\'s plate: '+titleOf(m)+'.','कल की थाली में '+stateName(st)+' का खाना है: '+titleOf(m)+'।'):L('A new plate opens in the morning.','सुबह नई थाली खुलेगी।'))+'</p><button type="button" class="link" id="weekCta">'+(on?L('Open my week','मेरा हफ़्ता खोलें'):L('See all seven days and the grocery list','सातों दिन और किराने की लिस्ट देखें'))+'</button>';
  $('weekCta').onclick=function(){logEv('week_cta_click',{premium:isPremium()});tabTo('week');};
}

/* ---------- the week ---------- */
var weekOff=0,lastWeek=null,peekDay=null,weekFor=load('dietai_weekfor','all');
function weekDays(off){var a=[];for(var i=0;i<7;i++)a.push(dayOf(TODAY+off*7+i));return a;}
function minis(d){return '<div class="minis">'+d.meals.map(function(m){return plateOf(m);}).join('')+'</div>';}
function relDay(i){return i===TODAY?L('Today','आज'):i===TODAY+1?L('Tomorrow','कल'):pickL(DOWL[i%7]);}
function renderPremium(){
  if(!lastPlan)return;var on=isPremium();
  $('premLocked').hidden=$('previewOut').hidden=on;$('premUnlocked').hidden=!on;$('offers').hidden=on&&!forceOffer;$('offers').classList.toggle('alone',on);
  if(on){if(forceOffer)renderOffer();buildWeek();return;}
  $('weekTitle').textContent=L('Your next seven days','आपके अगले सात दिन');if(peekDay===null||peekDay<TODAY)peekDay=TODAY+1;
  $('strip').innerHTML=weekDays(0).map(function(d){var m=d.meals[d.i%2?3:1];return '<button type="button" data-d="'+d.i+'" class="'+(d.i===peekDay?'on':'')+'" aria-pressed="'+(d.i===peekDay)+'">'+disc(plateOf(m))+esc(d.i===TODAY?L('Today','आज'):pickL(DOW[d.i%7]))+'<span>'+esc(titleOf(m))+'</span></button>';}).join('');
  renderPeek();renderOffer();
}
/* one day of the coming week: what is on the plates is open to see, how much is not, except today */
function renderPeek(){
  var d=dayOf(peekDay),open=peekDay===TODAY;
  $('previewOut').innerHTML='<div class="daycard'+(open?'':' locked')+'"><h3>'+esc(relDay(d.i))+'<span>'+dateText(d.i,1)+'</span></h3>'+minis(d)+(open?dayLines(d,null):'<ul class="menu">'+d.meals.map(function(m,s){return '<li><span>'+esc(pickL(SHORT[s]))+'</span><b>'+esc(titleOf(m))+'</b></li>';}).join('')+'</ul><p class="hid">'+icon('lock',20)+'<span>'+L('The estimated amounts, swaps and the grocery list open with '+(plansOpen()?'Plus':'the ₹99 pack')+'.','अनुमानित मात्रा, बदलाव और किराने की लिस्ट '+(plansOpen()?'Plus':'₹99 के पैक')+' में खुलती है।')+'</span></p>')+'</div>';
}
$('strip').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;peekDay=+b.dataset.d;buzz(5);[].forEach.call($('strip').children,function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});renderPeek();});
function showOffer(){var o=$('offer');if(o.offsetParent)setTimeout(function(){o.scrollIntoView({block:'start',behavior:'smooth'});},60);}
/* the lines of a day; ev is everybody's plates, or null for one person */
function dayLines(d,ev,swap){
  return d.meals.map(function(m,s){
    var list=ev?potOf(ev,s):all(m),also='';if(ev)ev.forEach(function(e){var x=e.d.meals[s];if(x.id!==m.id&&!also)also=titleOf(x);});
    return '<div class="ln"><b>'+esc(pickL(SHORT[s]))+': '+esc(titleOf(m)+(also?L(', and ',', और ')+also:''))+'</b><span>'+esc((ev?L('For '+ev.length+': ',ev.length+' के लिए: '):'')+F.sayAll(list,LANG,1))+(ev||lastPlan.plain?'':' <small>'+nf(m.k)+L(' kcal',' कैलोरी')+'</small>')+'</span>'+(swap?'<button type="button" data-sw="'+d.i+'-'+s+'" aria-label="'+esc(L('Swap ','बदलें: ')+titleOf(m))+'">'+L('Swap','बदलें')+'</button>':'')+'</div>';}).join('')+
    (lastPlan.plain?'':'<p class="sum">'+(ev?L('Your own plate: ','आपकी अपनी थाली: '):L('Your day: ','आपका दिन: '))+nf(d.totK)+L(' kcal, ',' कैलोरी, ')+d.totP+L(' g protein',' ग्राम प्रोटीन')+'</p>');
}
function weekBag(ds){return F.groceries(weekEv()?[].concat.apply([],ds.map(function(d){return everyone(d.i).map(function(e){return e.d;});})):ds);}
function weekEv(){return fam.p.length>0&&plusPeople()>1&&weekFor==='all';}
function forWhom(){var n=weekEv()?fam.p.length+1:1;return n>1?L('For '+n+' people',n+' लोगों के लिए'):L('For one person','एक व्यक्ति के लिए');}
function buildWeek(keep){
  var ds=weekDays(weekOff),ev=weekEv(),open={};if(keep)[].forEach.call(document.querySelectorAll('#weekOut details[open]'),function(x){open[x.dataset.d]=1;});
  lastWeek=ds;
  $('weekTitle2').textContent=L('Your week','आपका हफ़्ता');
  $('weekWho').hidden=!(fam.p.length&&plusPeople()>1);
  $('weekWho').innerHTML='<button type="button" data-f="all" class="'+(ev?'on':'')+'" aria-pressed="'+ev+'">'+esc(L('All '+(fam.p.length+1)+' of us','हम '+(fam.p.length+1)+' लोग'))+'</button><button type="button" data-f="me" class="'+(ev?'':'on')+'" aria-pressed="'+!ev+'">'+L('Just me','सिर्फ़ मैं')+'</button>';
  $('printHead').innerHTML='<img src="/app-192.png" alt="" width="34" height="34"><div><b>'+esc(homeName(lastPlan.home)+', '+dietName(lastPlan.diet)+(lastPlan.rule!=='none'?', '+ruleName(lastPlan.rule):''))+'</b><br>'+dateText(ds[0].i,1)+' '+L('to','से')+' '+dateText(ds[6].i,1)+'. '+esc(forWhom())+'. dietai.in. '+L('General nutrition estimates, not medical advice.','सामान्य अनुमान, डॉक्टर की सलाह नहीं।')+'</div>';
  $('weekOut').innerHTML='<div class="weekgrid"><div>'+ds.map(function(d,n){return '<details class="daycard" data-d="'+d.i+'"'+((keep?open[d.i]:n===0)?' open':'')+'><summary><h3>'+esc(relDay(d.i))+'<span>'+dateText(d.i,1)+(d.vrat?L(', vrat',', व्रत'):d.free?L(', veg day',', शाकाहारी दिन'):'')+'</span></h3>'+minis(d)+'</summary>'+dayLines(d,ev?everyone(d.i):null,true)+'<button type="button" class="link noprint" data-send="'+d.i+'">'+L('Send this day to the kitchen','यह दिन रसोई को भेजें')+'</button></details>';}).join('')+'</div>'+
    '<div class="card gro"><h3>'+L('Grocery list for these seven days','इन सात दिनों की किराने की लिस्ट')+'</h3><p class="small">'+esc(forWhom())+L(', raw weights. Tick what you already have.',', कच्चा वज़न। जो घर में है उस पर टिक करें।')+'</p><div class="grocols">'+groRender(weekBag(ds),ds[0].i)+'</div></div></div>';
}
$('weekWho').onclick=function(e){var b=e.target.closest('button');if(!b)return;weekFor=b.dataset.f;save('dietai_weekfor',weekFor);buildWeek(true);};
function groList(bag){return F.AISLES.map(function(a){/* the heading names only what this home buys */if(a[0]==='d'&&!bag.egg)a=bag.milk||bag.curd||bag.paneer?['d','Milk, dahi, paneer','दूध, दही, पनीर']:['d','Tofu and soy milk','टोफू और सोया दूध'];if(a[0]==='o'&&!bag.ghee)a=['o','Oil','तेल'];return {n:LANG==='hi'?a[2]:a[1],hi:a[2],en:a[1],items:Object.keys(bag).filter(function(k){return F.RAW[k].c===a[0];}).sort(function(x,y){return bag[y]*F.RAW[y].k-bag[x]*F.RAW[x].k;}).map(function(k){return {k:k,n:F.RAW[k].n,hi:F.RAW[k].hi,q:F.amount(k,bag[k])};})};}).filter(function(a){return a.items.length;});}
var MEAT_NOTE={halal:['halal','हलाल'],sikh:['not halal','हलाल नहीं']};
function groName(it,lang){var n=lang==='hi'?it.hi:it.n,z=MEAT_NOTE[lastPlan.rule];return z&&/^(chicken|mutton)$/.test(it.k)?n+' ('+z[lang==='hi'?1:0]+')':n;}
function groRender(bag,start){
  var have=load('dietai_have',{});if(have.at!==start)have={at:start,k:{}};
  return groList(bag).map(function(a){return '<div class="aisle"><div class="gro-cat">'+esc(a.n)+'</div>'+a.items.map(function(it){return '<label class="gro-row"><input type="checkbox" data-g="'+it.k+'"'+(have.k[it.k]?' checked':'')+'><span>'+esc(groName(it,LANG))+'</span><b>'+it.q+'</b></label>';}).join('')+'</div>';}).join('');
}
$('weekOut').addEventListener('change',function(e){var g=e.target.dataset&&e.target.dataset.g;if(!g||!lastWeek)return;var at=lastWeek[0].i,have=load('dietai_have',{});if(have.at!==at)have={at:at,k:{}};if(e.target.checked)have.k[g]=1;else delete have.k[g];save('dietai_have',have);buzz(6);});
$('weekOut').addEventListener('click',function(e){
  var b=e.target.closest('[data-send]'),w=e.target.closest('[data-sw]');
  if(b){logEv('share_plan',{region:regionOf(lastPlan),as:'kitchen',l:msgLang});sendWa(planText(msgLang,+b.dataset.send));}
  if(w){var a=w.dataset.sw.split('-');swapMeal(+a[1],+a[0]);if(+a[0]===TODAY)renderReel();buildWeek(true);renderTomorrow();accountTouch();var n=$('weekOut').querySelector('[data-sw="'+w.dataset.sw+'"]');if(n)n.focus({preventScroll:true});}
});
$('whichWeek').onclick=function(e){var b=e.target.closest('button');if(!b)return;weekOff=+b.dataset.w;[].forEach.call($('whichWeek').children,function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});buildWeek();};
function groceryText(lang){
  var hi=lang==='hi',have=load('dietai_have',{}),bag=weekBag(lastWeek),n=weekEv()?fam.p.length+1:1,o=[(hi?'🛒 *7 दिन की किराने की लिस्ट*, ':'🛒 *Groceries for 7 days*, ')+(n>1?(hi?n+' लोग':n+' people'):(hi?'एक व्यक्ति':'one person')),''];
  groList(bag).forEach(function(a){var it=a.items.filter(function(x){return !(have.at===lastWeek[0].i&&have.k[x.k]);});if(!it.length)return;o.push('*'+(hi?a.hi:a.en)+'*');it.forEach(function(x){o.push('• '+groName(x,lang)+': '+x.q);});o.push('');});
  o.push((hi?'dietai.in से बनी: ':'Made with ')+'https://dietai.in/?utm_source=grocery');return o.join('\n');
}
function shareGrocery(){if(!lastWeek)return;logEv('share_week',{what:'grocery'});sendWa(groceryText(msgLang));}
$('groShareBtn').onclick=shareGrocery;
/* On paper: the whole week on one page for the fridge, and the grocery list with its boxes on the next. */
function printSheet(){
  var ds=lastWeek||weekDays(weekOff),ev=weekEv();
  $('printWeek').innerHTML='<table><thead><tr><td></td>'+SHORT.map(function(x){return '<th scope="col">'+esc(pickL(x))+'</th>';}).join('')+'</tr></thead><tbody>'+ds.map(function(d){var l=ev?everyone(d.i):null;
    return '<tr><th scope="row">'+esc(pickL(DOWL[d.i%7]))+'<span>'+dateText(d.i,1)+'</span></th>'+d.meals.map(function(m,s){return '<td>'+plateOf(m)+'<b>'+esc(titleOf(m))+'</b><span>'+esc(F.sayAll(ev?potOf(l,s):all(m),LANG,1))+'</span></td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';
}
function printPack(){
  printSheet();logEv('pack_printed');var u={};[].forEach.call($('printWeek').querySelectorAll('image'),function(x){u[x.getAttribute('href')]=1;});
  Promise.all(Object.keys(u).map(function(x){return new Promise(function(ok){var i=new Image();i.onload=i.onerror=ok;i.src=x;});})).then(function(){window.print();});
}
window.addEventListener('beforeprint',function(){if(lastPlan&&isPremium()&&lastWeek)printSheet();});
$('printBtn').onclick=printPack;

/* ---------- kitchens of India ----------
   The map fills with what you have eaten: each square shows the food that opened it. */
var GRID={JK:[1,3],LA:[1,4],PB:[2,2],HP:[2,3],UK:[2,4],SK:[2,7],AR:[2,8],RJ:[3,1],HR:[3,2],DL:[3,3],UP:[3,4],BR:[3,5],AS:[3,7],NL:[3,8],GJ:[4,1],MP:[4,2],CG:[4,3],JH:[4,4],WB:[4,5],ML:[4,7],MN:[4,8],MH:[5,2],TS:[5,3],OD:[5,4],TR:[5,7],MZ:[5,8],GA:[6,1],KA:[6,2],AP:[6,3],KL:[7,2],TN:[7,3]};
/* how each state writes its own name, where phones carry the script */
var OWN={PB:'ਪੰਜਾਬ',HR:'हरियाणा',DL:'दिल्ली',UP:'उत्तर प्रदेश',UK:'उत्तराखंड',HP:'हिमाचल प्रदेश',JK:'جموں و کشمیر',RJ:'राजस्थान',GJ:'ગુજરાત',MH:'महाराष्ट्र',GA:'गोंय',MP:'मध्य प्रदेश',CG:'छत्तीसगढ़',WB:'পশ্চিমবঙ্গ',BR:'बिहार',OD:'ଓଡ଼ିଶା',JH:'झारखंड',TN:'தமிழ்நாடு',KL:'കേരളം',KA:'ಕರ್ನಾಟಕ',AP:'ఆంధ్రప్రదేశ్',TS:'తెలంగాణ',AS:'অসম',SK:'सिक्किम',TR:'ত্রিপুরা'};
function stHead(s){var o=OWN[s];return '<h3>'+esc(stateName(s))+'</h3>'+(o&&o!==stateName(s)?'<span lang="und">'+o+'</span>':'');}
function dishById(id){return F.DISHES.filter(function(d){return d.id===id;})[0];}
/* pics: {state: picture}. got: the kitchens tasted, in full colour, while the others wait in pale; without got every square is in colour */
var kitNew={};
function tiles(host,sel,pics,got,cb){
  host.innerHTML=Object.keys(GRID).map(function(s){var p=pics[s],on=p&&(!got||got[s]);
    return '<button type="button" data-st="'+s+'" style="grid-row:'+GRID[s][0]+';grid-column:'+GRID[s][1]+(p?';background-image:linear-gradient('+(on?'rgba(0,0,0,.10),rgba(0,0,0,.34)':'var(--veil),var(--veil)')+'),url('+picUrl(p,1)+')':'')+'" class="'+(on?'got ':p?'wait ':'')+(on&&got&&kitNew[s]&&curTab==='kitchens'?'new ':'')+(sel===s?'on':'')+'" aria-pressed="'+(sel===s)+'" aria-label="'+esc(stateName(s))+(got&&got[s]?', '+L('tasted','खाया'):'')+'">'+s+'</button>';}).join('');
  host.onclick=function(e){var b=e.target.closest('button');if(b)cb(b.dataset.st);};
}
/* on the map a dish is a square of food, so a bowl or a mound shows better than one idli on steel */
function dishPic(id){var d=dishById(id),x=d&&F.dish(d,'none');if(!x)return null;var f=x.ps.filter(function(p){return !ALONG[p.c.id]&&!PLAIN[p.c.id]&&/bowl|mound/.test(KINDOF[picOf(p)]);})[0];return picOf(f||mainOf(x.ps));}
/* the fullest veg plate a state has: what stands for it on the first page and in the questions */
function stateDish(s,morning){var b=null;[morning?'B':'L','D','L','B'].forEach(function(t){if(b)return;F.DISHES.forEach(function(d){if(d.st[0]!==s||d.s.indexOf(t)<0||d.vr)return;var x=F.dish(d,'none');if(x.g==='v'&&(!b||x.ps.length>b.ps.length))b=x;});});return b;}
var kitSel=null,landSel=null;
function dishRows(s,mine){
  var out=[];F.DISHES.forEach(function(d){if(d.st.indexOf(s)<0)return;var x=F.dish(d,mine?lastPlan.rule:'none');if(!x)return;if(mine&&(F.tagsFor(lastPlan.diet).indexOf(x.g)<0||F.hasRefused(x,lastPlan.no)))return;out.push(x);});
  return out.sort(function(a,b){return (a.st[0]===s?0:1)-(b.st[0]===s?0:1);});
}
function dishList(list,mine){
  return '<ul class="dishlist">'+list.map(function(x){var t=LANG==='hi'?x.hi:x.t,inner=plateSVG(x.ps,{label:t,s:1})+'<div><b>'+esc(t)+'</b><span>'+esc(F.sayAll(x.ps,LANG,1))+'</span></div>';
    return '<li>'+(mine?'<button type="button" data-dish="'+x.id+'">'+inner+'<i>'+icon('plus',20)+'</i></button>':'<div class="r">'+inner+'<span>'+nf(x.k)+L(' kcal',' कैलोरी')+'</span></div>')+'</li>';}).join('')+'</ul>';
}
/* what a kitchen not tasted yet could put on this home's plate: its best-known food if that is allowed here, else its first dish that is */
var faceKey='',faces={};
function homeFaces(){
  var p=lastPlan,k=[p.diet,p.rule,(p.no||[]).join()].join('|');if(k===faceKey)return faces;faceKey=k;faces={};
  FACE.split(' ').forEach(function(x){var q=x.split(':'),l=dishRows(q[0],true);if(l.length)faces[q[0]]=l.some(function(d){return d.ps.some(function(y){return picOf(y)===q[1];});})?q[1]:dishPic(l[0].id);});
  return faces;
}
function renderKitchens(){
  if(!lastPlan)return;var n=Object.keys(kit).length,pics=Object.assign({},homeFaces());Object.keys(kit).forEach(function(s){pics[s]=dishPic(kit[s].d)||'dal';});
  $('kitHead').textContent=n?L(n+' of 31 kitchens','31 में से '+n+(n===1?' रसोई':' रसोइयाँ')):L('31 kitchens of India','भारत की 31 रसोइयाँ');
  if(!kitSel)kitSel=F.STATES[lastPlan.home]?lastPlan.home:'PB';
  tiles($('kitTiles'),kitSel,pics,kit,function(s){kitSel=s;buzz(5);renderKitchens();if(window.innerWidth<1000)$('kitState').scrollIntoView({block:'nearest',behavior:'smooth'});});
  if(curTab==='kitchens')kitNew={};
  $('mapBtn').hidden=!n;
  var l=dishRows(kitSel,true),g=kit[kitSel],gd=g&&dishById(g.d);
  $('kitState').innerHTML='<div class="sthead">'+stHead(kitSel)+'</div>'+(gd?'<p class="small">'+esc(L('First plate: ','पहली थाली: ')+(LANG==='hi'?gd.hi:gd.t)+', '+dateText(g.i,1))+'</p>':'<p class="small">'+esc(l.length?L(l.length+(l.length===1?' dish that fits':' dishes that fit')+' your home. Tap one to eat it today.',l.length+(l.length===1?' व्यंजन जो आपके घर के हिसाब से है। छूकर आज की थाली में लीजिए।':' व्यंजन जो आपके घर के हिसाब से हैं। छूकर आज की थाली में लीजिए।')):L('No dish here fits your food rule yet.','आपके नियम के हिसाब से यहाँ अभी कोई व्यंजन नहीं है।'))+'</p>')+(l.length?dishList(l,true):'');
}
$('kitState').addEventListener('click',function(e){var b=e.target.closest('[data-dish]');if(b)putToday(b.dataset.dish,kitSel);});
function putToday(id,st){
  var d=dishById(id);
  var order=[nextSlot(),3,1,2,0],s=null;order.forEach(function(k){if(s===null&&!ate(TODAY,k)&&d.s.indexOf(F.SLOTS[k][1])>=0)s=k;});
  order.forEach(function(k){if(s===null&&!ate(TODAY,k))s=k;}); /* its usual meal is over: the next one still to come */
  if(s===null){toast(L('All four plates are eaten today. Try this one tomorrow.','आज की चारों थालियाँ हो चुकीं। इसे कल खाइए।'));return;}
  var was=lastPlan.put[TODAY+'-'+s];lastPlan.put[TODAY+'-'+s]=d.id;
  if(F.buildDay(lastPlan,TODAY).low){if(was)lastPlan.put[TODAY+'-'+s]=was;else delete lastPlan.put[TODAY+'-'+s];toast(L('With this dish today would hold too little protein. Try it on another day.','इस व्यंजन से आज प्रोटीन कम पड़ जाएगा। इसे किसी और दिन खाइए।'));return;}
  if(st)lastPlan.from[TODAY+'-'+s]=st;tidy();save('dietai_plan',lastPlan);selSlot=s;buzz(10);
  renderToday('pop');tabTo('today');toast(lastPlan.plain?L('On today\'s plate.','आज की थाली में।'):L('On today\'s plate, in your amount.','आज की थाली में, आपकी मात्रा के साथ।'));
}
/* the map on the first page is full: this is what the kitchens cook */
/* one food each state is known for, all of them on its list: nadru yakhni, chana madra, gatte, undhiyu, misal, dalma, bisi bele... */
var FACE='JK:nadru LA:skyu PB:saag HP:madra UK:dalbrown HR:bajrakhichdi DL:chole UP:pulao RJ:gatte GJ:undhiyu MH:misal GA:fishcoco MP:indoripoha CG:kadhipakora WB:fishyellow BR:bharta OD:dalveg JH:mushroom TN:sambar KL:kurma KA:bisibele AP:brinjal TS:biryani AS:fishred AR:thukpa MN:peas ML:jadoh MZ:stew NL:galho SK:soybean TR:bamboo';
function landTiles(){
  var pics={};FACE.split(' ').forEach(function(x){var p=x.split(':');pics[p[0]]=p[1];});
  tiles($('landTiles'),landSel,pics,null,function(s){landSel=s;landTiles();});
  if(!landSel){$('landState').innerHTML='';return;}
  $('landState').innerHTML='<div class="card"><div class="sthead">'+stHead(landSel)+'</div>'+dishList(dishRows(landSel).slice(0,5))+'<button type="button" class="btn wide" style="margin-top:14px" data-start data-home="'+landSel+'">'+esc(L('Make my '+stateName(landSel)+' plan',stateName(landSel)+' का प्लान बनाएँ'))+'</button></div>';
}

/* ---------- the tour ----------
   One kitchen a day. In January the day of the month decides, so friends and families get the same one. */
function dishByTitle(t){return F.DISHES.filter(function(d){return d.t===t;})[0];}
function tourAt(k){ /* the dish of tour stop k that fits this home's diet and rule */
  var t=TOUR[k],free=lastPlan.vd&&lastPlan.vd.indexOf(TODAY%7)>=0,tags=F.tagsFor(lastPlan.diet,free),out=null;
  [lastPlan.diet==='veg'||free?'':t[2],t[1]].forEach(function(n){if(out||!n)return;var x=F.dish(dishByTitle(n),lastPlan.rule);if(x&&tags.indexOf(x.g)>=0&&!F.hasRefused(x,lastPlan.no))out=x;});
  return {st:t[0],x:out||dishRows(t[0],true)[0]||null,day:k+1};
}
function tourNow(){
  var d=idxDate(TODAY),jan=d.getUTCMonth()===0;
  if(jan)return Object.assign({jan:true},tourAt(d.getUTCDate()-1));
  for(var k=0;k<TOUR.length;k++)if(!kit[TOUR[k][0]]){var t=tourAt(k);if(t.x)return t;}
  return null;
}
function eatenFrom(st){ /* any dish of that state counts, not only the one suggested */
  var e=eaten[TODAY]||{},hit=null;dayOf(TODAY).meals.forEach(function(m,s){if(e[s]&&stateFor(m,TODAY,s)===st)hit=m;});return hit;
}
/* /?tour=1 comes from the tour page: the day's dish goes on today's plate, right away or once the plan is made */
function tourLink(){
  if(!wantTour||!lastPlan)return;wantTour=0;
  /* the address loses its tour=1 on the stop the person came in on, so a reload does not serve the dish twice */
  var clean=function(){try{history.replaceState(null,'',location.pathname+(location.search.replace(/([?&])tour=1(&|$)/,'$1').replace(/[?&]$/,'')));}catch(e){}};if(popped)afterPop=clean;else clean();
  var t=tourNow();if(t&&t.x&&!eatenFrom(t.st))putToday(t.x.id,t.st);
}
function tourHtml(t){
  var hit=t.jan?eatenFrom(t.st):null,done=!!hit,name=titleOf(hit||t.x),head=t.jan?L('31 kitchens in 31 days','31 दिन, 31 रसोइयाँ'):L('Your next kitchen','आपकी अगली रसोई'),
    sub=(t.jan?L('Day ','दिन ')+t.day+': ':'')+stateName(t.st);
  return '<h3>'+esc(head)+'</h3><div class="stop">'+disc(plateSVG((hit||t.x).ps,{label:name,eaten:done,s:1}))+'<div><p class="small">'+esc(sub)+'</p><b>'+esc(name)+'</b>'+
    (done?'<p class="small">'+esc(L('Eaten. '+stateName(t.st)+' is on your map.','खा लिया। '+stateName(t.st)+' अब आपके नक्शे पर है।'))+'</p>':'<button type="button" class="btn sm" data-tour="'+t.x.id+'" data-st="'+t.st+'">'+L('Put it on my plate','मेरी थाली में रखें')+'</button>')+'</div></div>';
}
function renderTour(){
  var t=lastPlan?tourNow():null;if(t&&!t.x)t=null;
  $('tourBox').innerHTML=t?tourHtml(t)+'<a class="link" href="'+L('/31-kitchens-in-31-days/','/hi/31-din-31-rasoi/')+'">'+L('See all 31 dishes','पूरे 31 व्यंजन देखें')+'</a>':lastPlan&&Object.keys(kit).length>=31?'<h3>'+L('All 31 kitchens. Few people can say that.','पूरी 31 रसोइयाँ। ऐसा कम ही लोग कह सकते हैं।')+'</h3>':'';
  $('tourToday').hidden=!(t&&t.jan);if(t&&t.jan)$('tourToday').innerHTML=tourHtml(t);
}
['tourBox','tourToday'].forEach(function(id){$(id).addEventListener('click',function(e){var b=e.target.closest('[data-tour]');if(b)putToday(b.dataset.tour,b.dataset.st);});});

/* ---------- you ---------- */
/* the protein foods this home can really be given */
function boostNames(){
  var p=lastPlan,no=p.no||[],has=function(k){return no.indexOf(k)<0;},v=p.rule==='vegan',l=[];
  if(has('soya'))l.push(L('soya','सोया'));if(v&&has('soya'))l.push(L('tofu','टोफू'));if(!v&&has('milk'))l.push(L('paneer','पनीर'),L('dahi','दही'));
  if(p.diet!=='veg'&&has('egg'))l.push(L('eggs','अंडा'));l.push(L('roasted chana','भुना चना'));
  return l.length<2?l[0]:l.slice(0,-1).join(', ')+L(' or ',' या ')+l[l.length-1];
}
function renderMe(){
  if(!lastPlan)return;var p=lastPlan,sub=p.rule==='vegan'?[]:[dietName(p.diet)];
  if(p.rule!=='none')sub.push(ruleName(p.rule));
  if((p.vd||[]).length)sub.push(L('no non-veg on ','नॉन-वेज नहीं: ')+p.vd.map(function(d){return pickL(DOW[d]);}).join(', '));
  sub.push(p.plain?L('ordinary plates','आम थालियाँ'):goalName(p.goal).toLowerCase());
  var ms=dayOf(TODAY).meals;$('mePlate').innerHTML=plateOf(ms[1].ps.length>=ms[3].ps.length?ms[1]:ms[3]); /* lunch or dinner: a full plate, not a handful of almonds */
  $('meTitle').textContent=F.REGIONS[p.home]&&p.home==='pan'?L('Home food from all over India','भारत भर का घर का खाना'):L(homeName(p.home)+' home food',homeName(p.home)+' का घर का खाना');
  $('meSub').textContent=sub.join(', ');
  if(p.plain)$('meNums').innerHTML='<div style="grid-column:1/-1"><div class="seg" id="sizeSeg" role="group" aria-label="'+L('Size of the plate','थाली का नाप')+'">'+[1,2,3].map(function(z){return '<button type="button" data-z="'+z+'" class="'+(p.z===z?'on':'')+'" aria-pressed="'+(p.z===z)+'">'+esc(sizeName(z))+'</button>';}).join('')+'</div><p class="small" style="margin-top:10px">'+plainSay()+'</p></div>';
  else{
    /* what the plates really hold, not a goal they may miss */
    var pr=Math.round(weekDays(0).reduce(function(s,d){return s+d.totP;},0)/7),n=[[nf(p.target),L('kcal a day, estimated','कैलोरी रोज़, अनुमान')],[pr+L(' g',' ग्राम'),L('protein a day','प्रोटीन रोज़')],[nf(Math.round(p.tdee/10)*10),L('kcal keep you steady','कैलोरी में वज़न वही रहे')]];
    $('meNums').innerHTML=n.map(function(x){return '<div><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>';}).join('')+(p.floored?'<p class="small" style="grid-column:1/-1">'+L('This is the lowest this planner goes. For less, talk to a doctor or dietitian.','यह प्लानर इससे नीचे नहीं जाता। कम चाहिए तो डॉक्टर या डाइटीशियन से बात कीजिए।')+'</p>':'');
  }
  if(noB12(p.diet,p.rule,p.no||[]))$('meNums').insertAdjacentHTML('beforeend','<p class="small" style="grid-column:1/-1">'+b12Text()+'</p>');
  $('moreBox').hidden=p.plain||p.goal==='gain'||!p.pmore;$('moreBtn').textContent=p.more?L('Back to the usual amount','पहले जितना ही रखें'):L('Give me more protein','ज़्यादा प्रोटीन दें');
  $('moreText').textContent=p.more?L('More protein is on: '+boostNames()+', on most days.','ज़्यादा प्रोटीन चालू है: ज़्यादातर दिन '+boostNames()+'।'):L('For when you train, or stay hungry. Adds '+boostNames()+' on most days, inside the same calories.','कसरत करते हों या भूख बनी रहती हो तो। उतनी ही कैलोरी में ज़्यादातर दिन '+boostNames()+' जुड़ जाता है।');
  $('noBox').innerHTML='<h3>'+L('Never on my plate','मेरी थाली में कभी नहीं')+'</h3><p class="small">'+L('The planner leaves out dishes made with these, today and later. This is for what you choose not to eat. Recipes differ: for an allergy, check the ingredients, the packet and the pan yourself.','प्लानर इनसे बने व्यंजन छोड़ देता है, आज भी और आगे भी। यह आपकी पसंद के लिए है। रेसिपी अलग-अलग होती हैं: एलर्जी हो तो सामान, पैकेट और बर्तन ख़ुद जाँचिए।')+'</p><div class="chips" role="group" aria-label="'+L('Never on my plate','मेरी थाली में कभी नहीं')+'">'+noChips(p.diet,p.no||[],p.rule)+'</div>';
  renderPlusCard();renderFamBox();renderWeight();
}
$('meNums').addEventListener('click',function(e){var b=e.target.closest('[data-z]');if(!b||!lastPlan.plain)return;buzz(6);var z=+b.dataset.z;change(plainPlan(foodOf(lastPlan),z));var n=$('meNums').querySelector('[data-z="'+z+'"]');if(n)n.focus({preventScroll:true});});
/* a food left out, or let back in by the person. What somebody does not eat always comes before the goal: where the goal can not be
   kept without that food, the plan keeps them steady, or shows ordinary home plates, and says so */
$('noBox').addEventListener('click',function(e){
  var b=e.target.closest('[data-no]');if(!b)return;var k=b.dataset.no,f=foodOf(lastPlan);flipNo(f.no,k);
  if(lastPlan.plain)change(plainPlan(f,lastPlan.z));
  else{
    var goal=lastPlan.goal,q=settle(f,goal,lastPlan.more,bodyOf(me));change(q);
    if(q.plain)toast(L('Left out. We can\'t work out your own amounts without it, so these are ordinary home plates now.','छोड़ दिया। इसके बिना आपके लिए मात्रा नहीं निकाल सकते, इसलिए अब ये घर की आम थालियाँ हैं।'));
    else if(q.goal!==goal)toast(L('Left out. ','छोड़ दिया। ')+narrowSay(f)+L(' Diet AI does not cut calories in such a kitchen yet, so your plates now keep you steady.',' ऐसी रसोई में Diet AI अभी कैलोरी नहीं घटाता, इसलिए अब थालियाँ वज़न बनाए रखेंगी।'));
  }
  buzz(8);var n=$('noBox').querySelector('[data-no="'+k+'"]');if(n)n.focus({preventScroll:true});
});
$('moreBtn').onclick=function(){
  var q=fit(foodOf(lastPlan),lastPlan.goal,!lastPlan.more,bodyOf(me));if(!q.p)return;change(q.p);buzz(8);
  toast(q.p.more?L('More protein from the next plate.','अगली थाली से ज़्यादा प्रोटीन।'):L('Back to the usual plates.','पहले जैसी थालियाँ।'));
};
$('wipeBtn').onclick=function(){
  if(!confirm(L('Erase your plan, plates, family and logs from this phone?'+(isPremium()?' What you paid for stays open.':''),'इस फ़ोन से आपका प्लान, थालियाँ, परिवार और लॉग मिटा दें?'+(isPremium()?' जिसके पैसे दिए हैं, वह खुला रहेगा।':''))))return;
  try{Object.keys(localStorage).forEach(function(k){if(/^dietai_/.test(k)&&!/^dietai_(unlock|premium|pay_|pending_order|gifts|ev_|src)/.test(k))localStorage.removeItem(k);});}catch(e){}
  location.href=location.pathname;
};
/* What goes to another phone: the answers about food, and the kitchens. No goal, no calories, no age, height or weight: a plan fits
   one body, so the other phone asks for that once. The link holds it after the #, which browsers never send to a server. */
function packPlan(){var p=lastPlan;return {h:p.home,d:p.diet,r:p.rule,v:p.vd,n:p.no||[],k:Object.keys(kit).map(function(s){return [s,kit[s].d,kit[s].i,kit[s].c];})};}
/* takes the food answers and kitchens in, checked; anything else that a link may claim is ignored */
function unpackPlan(o){
  var f=o&&foodOf({home:o.h,diet:o.d,rule:o.r,vd:o.v,no:o.n});if(!f)return false;
  (Array.isArray(o.k)?o.k:[]).forEach(function(k){if(Array.isArray(k)&&F.STATES[k[0]]&&!kit[k[0]]&&dishById(String(k[1])))kit[k[0]]={d:String(k[1]),i:+k[2]||TODAY,c:/^[tbygrowpk]$/.test(k[3])?k[3]:'y'};});
  save('dietai_kitchens',kit);useFood(f);return f;
}
function b64(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function unb64(s){return decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));}
/* hand a text with a link to the phone's share sheet, or copy the link */
function handOver(text,url){
  if(navigator.share){navigator.share({text:text+url}).catch(function(){});return;}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){toast(L('Link copied.','लिंक कॉपी हो गया।'));},function(){prompt('',url);});return;}
  prompt('',url);
}
$('moveBtn').onclick=function(){handOver(L('My Diet AI kitchen. Open this on my other phone: ','मेरी Diet AI रसोई। इसे मेरे दूसरे फ़ोन पर खोलें: '),'https://dietai.in'+(LANG==='hi'?'/hi/':'/')+'#plan='+b64(JSON.stringify(packPlan())));};
var linkCame=0;
(function(){
  var m=/^#plan=([A-Za-z0-9_-]{20,6000})$/.exec(location.hash);if(!m)return;
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  var o=null;try{o=JSON.parse(unb64(m[1]));}catch(e){}
  if(lastPlan&&!confirm(L('Use the state, food rules and kitchens from this link on this phone too?','इस लिंक का राज्य, खाने के नियम और रसोइयाँ इस फ़ोन पर भी रखें?')))return;
  var f=unpackPlan(o);if(!f){toast(L("That link didn't open. Copy it again from your other phone.",'लिंक नहीं खुला। दूसरे फ़ोन से फिर कॉपी कीजिए।'));return;}
  var b=bodyOf(me);
  if(lastPlan&&(lastPlan.plain||b)){lastPlan=lastPlan.plain?plainPlan(f,lastPlan.z):settle(f,lastPlan.goal,lastPlan.more,b);lastPlan.at=Date.now();save('dietai_plan',lastPlan);form.goal=lastPlan.goal||null;return;}
  linkCame=1; /* no plan on this phone: the goal and the body are asked, the food is here */
})();
