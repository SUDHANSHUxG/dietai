/* ---------- the app ---------- */
function logEv(ev,meta){try{if(window.dietaiLog)window.dietaiLog(ev,meta);}catch(e){}}
var ICON=['🌅','☀️','🍵','🌙'],SHORT=[['Breakfast','नाश्ता'],['Lunch','दोपहर'],['Snack','शाम'],['Dinner','रात']];
var dayCache={};
function dayOf(i){var k=i+JSON.stringify(lastPlan);if(!dayCache[k]){dayCache={};dayCache[k]=F.buildDay(lastPlan,i);}return dayCache[k];}
function enter(){
  closeSetup();document.body.classList.add('home');selSlot=null;
  payMsg('');renderAll();accountTouch();openTab(afterPlan||'today');afterPlan=null;window.scrollTo(0,0);tourLink();
}
function renderAll(){if(!lastPlan)return;renderToday('pop');renderPremium();renderKitchens();renderTour();renderMe();}
var curTab='today';
function oncePerVisit(ev){try{if(sessionStorage.getItem('dietai_'+ev))return;sessionStorage.setItem('dietai_'+ev,'1');}catch(e){}logEv(ev);}
function openTab(t){
  curTab=t;[].forEach.call(document.querySelectorAll('.tabpage'),function(p){p.classList.toggle('on',p.id==='tab'+t.charAt(0).toUpperCase()+t.slice(1));});
  [].forEach.call(document.querySelectorAll('.tabbar button'),function(b){var on=b.dataset.tab===t;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false');});
  window.scrollTo(0,0);if(t==='week'){renderPremium();if(isPremium())oncePerVisit('pack_opened');}if(t==='kitchens')renderKitchens();if(t==='me')renderMe();
}
[].forEach.call(document.querySelectorAll('.tabbar button'),function(b){b.onclick=function(){buzz(6);openTab(b.dataset.tab);};});

/* which meal is next, by the clock and by what is already eaten */
var selSlot=null;
function ate(i,s){return eaten[i]&&eaten[i][s];}
function nextSlot(){
  var h=new Date().getHours()+new Date().getMinutes()/60,s=h<10.75?0:h<15.75?1:h<18.75?2:3;
  for(var k=s;k<4;k++)if(!ate(TODAY,k))return k;return s;
}
/* amount on the left, food on the right, the way a recipe is read */
function bits(x){
  var P=x.c.P,n=F.num(x.q);
  if(LANG==='hi')return [P.u==='katori'?n+' कटोरी':P.u==='g'?n+' ग्राम':P.u==='spoon'?n+' चम्मच':n,P.u==='egg'?P.hi:P.hi];
  if(P.u==='g')return [n+' g',P.n];
  if(P.u==='katori')return [n+' katori',P.n];
  if(P.u==='spoon')return [n+(x.q>1?' spoons':' spoon'),P.n];
  if(P.u==='egg')return [n+(x.q>1?' eggs':' egg'),L('as ','')+P.n];
  return [n,x.q>1?P.ns:P.n];
}
var WHY={soyachunks:['for protein; cook into the dal or sabzi','प्रोटीन के लिए, दाल या सब्ज़ी में पकाएँ']};
function amounts(m){
  return '<ul class="amounts">'+m.ps.map(function(x){var b=bits(x);return '<li><b>'+esc(b[0])+'</b><span>'+esc(b[1])+'</span></li>';}).join('')+
    m.adds.map(function(x){var b=bits(x),w=[x.ex?L('to reach your calories','कैलोरी पूरी करने के लिए'):pickL(WHY[x.c.id]||['for protein','प्रोटीन के लिए'])];return '<li class="add"><b>'+esc(b[0])+'</b><span>'+esc(b[1])+'<small>'+esc(w[0])+'</small></span></li>';}).join('')+'</ul>';
}
/* Many dishes are cooked in several states. One picked from a state's own list counts for that state;
   otherwise the home state comes first, then the state it is best known in. */
function stateFor(m,i,s){
  if(!m.st.length)return null;var k=i+'-'+s,f=(lastPlan.from||{})[k];
  if(f&&(lastPlan.put||{})[k]===m.id&&m.st.indexOf(f)>=0)return f;
  return m.st.indexOf(lastPlan.home)>=0?lastPlan.home:m.st[0];
}
function plateOf(m,cls,done){return plateSVG(m.ps.concat(m.adds),{cls:cls||'',eaten:done,label:titleOf(m)});}
function titleOf(m){return LANG==='hi'?m.hi:m.t;}
function renderToday(anim){
  if(!lastPlan)return;var d=dayOf(TODAY);if(selSlot===null)selSlot=nextSlot();
  $('when').textContent=dateText(TODAY);
  $('meals4').innerHTML=d.meals.map(function(m,s){return '<button type="button" data-s="'+s+'" class="'+(s===selSlot?'on':'')+'" aria-pressed="'+(s===selSlot)+'">'+plateOf(m,'',ate(TODAY,s))+esc(pickL(SHORT[s]))+'</button>';}).join('');
  var m=d.meals[selSlot],st=stateFor(m,TODAY,selSlot),done=!!ate(TODAY,selSlot);
  $('now').className='now'+(done?' done':'');
  $('now').innerHTML='<div class="pl">'+plateOf(m,anim||'',done)+'</div><h2>'+esc(titleOf(m))+'</h2>'+
    '<p class="from">'+(st?esc(L('From ','')+stateName(st)+L('',' से'))+(kit[st]||done||st===lastPlan.home?'':' <em>'+L('new kitchen for you','आपके लिए नई रसोई')+'</em>'):esc(d.vrat?L('Vrat food','व्रत का खाना'):L('Everyday home food','रोज़ का घर का खाना')))+(selSlot===3&&lastPlan.rule==='jain'?', '+L('before sunset if you keep chauvihar','चौविहार रखते हैं तो सूर्यास्त से पहले'):'')+'</p>'+
    amounts(m)+'<div class="acts"><button type="button" class="btn ate" id="ateBtn">'+(done?L('Eaten. Undo','खा लिया। वापस करें'):L('I ate this','मैंने यह खाया'))+'</button>'+(done?'':'<button type="button" class="btn quiet" id="swapBtn">'+L('Swap','बदलें')+'</button>')+'<button type="button" class="btn quiet" id="picBtn" aria-label="'+L('Share as a picture','तस्वीर भेजें')+'"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.500M7.500 8L12 3.500 16.500 8M5 13v5.500A2 2 0 0 0 7 20.500h10a2 2 0 0 0 2-2V13"/></svg></button></div>'+
    '<p class="kc" id="portionNote">'+nf(m.k)+L(' kcal, ',' कैलोरी, ')+m.p+L(' g protein. 1 katori is a small steel bowl, about 150 ml.',' ग्राम प्रोटीन। 1 कटोरी यानी करीब 150 मिली।')+'</p>'+
    (d.low&&!d.vrat?'<p class="kc">'+L('Protein is a little low today. A glass of milk or a handful of roasted chana makes it up.','आज प्रोटीन थोड़ा कम है। एक गिलास दूध या मुट्ठी भर भुने चने से पूरा हो जाएगा।')+'</p>':'')+
    (d.vrat?'<p class="vrat">'+L('Vrat plate today: no grain, dal, onion or garlic. ','आज व्रत की थाली: अनाज, दाल, प्याज़, लहसुन नहीं। ')+'<button type="button" class="link" id="vratBtn">'+L('Back to my usual plate','रोज़ की थाली पर लौटें')+'</button></p>':canVrat()?'<button type="button" class="link" id="vratBtn">'+L('Keeping a vrat today?','आज व्रत है?')+'</button>':'');
  $('ateBtn').onclick=function(){done?unEat(selSlot):eat(selSlot);};
  if($('swapBtn'))$('swapBtn').onclick=function(){swapMeal(selSlot);};
  $('picBtn').onclick=shareImage;
  if($('vratBtn'))$('vratBtn').onclick=function(){var v=lastPlan.vr=lastPlan.vr||{};if(v[TODAY])delete v[TODAY];else v[TODAY]=1;Object.keys(v).forEach(function(k){if(+k<TODAY-1)delete v[k];});if(eaten[TODAY]&&!count(TODAY))delete eaten[TODAY];save('dietai_plan',lastPlan);buzz(8);renderAll();window.scrollTo(0,0);};
  renderMsg();renderWeek7();renderTomorrow();renderWater();renderTracker();
}
$('meals4').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;selSlot=+b.dataset.s;buzz(5);renderToday('pop');});
/* "I ate this": the food leaves the plate and the steel shines. The reward is for eating the meal,
   never for eating less, and nothing here is lost by missing a day. */
function eat(s){
  var m=dayOf(TODAY).meals[s],st=stateFor(m,TODAY,s);eaten[TODAY]=eaten[TODAY]||{};eaten[TODAY][s]=m.id;save('dietai_eaten',eaten);
  var fresh=false;if(st&&!kit[st]){var col=m.ps.filter(function(x){return !F.SIDE[x.c.id]&&!x.c.P.grain;})[0]||m.ps[0];kit[st]={d:m.id,i:TODAY,c:col?col.c.P.col:'y'};save('dietai_kitchens',kit);fresh=true;}
  buzz(14);logEv('meal_eaten',{n:Object.keys(eaten).length,fresh:fresh});
  var svg=$('now').querySelector('svg.plate');svg.classList.remove('pop');svg.classList.add('eaten');setTimeout(function(){svg.classList.add('sweep');},260);
  var b=$('ateBtn');b.textContent=L('Eaten','खा लिया');$('now').classList.add('done');
  var n=count(TODAY),all=n===4;
  toast(all?L('Four clean plates. Day complete.','चारों थाली साफ़। दिन पूरा।'):fresh?L('New kitchen: ','नई रसोई: ')+stateName(st)+L('. That makes '+Object.keys(kit).length+' of 31.','। 31 में से '+Object.keys(kit).length+'।'):L('Clean plate.','थाली साफ़।'));
  accountTouch();
  setTimeout(function(){if(!all){var nx=null;for(var k=0;k<4;k++){var j=(s+1+k)%4;if(!ate(TODAY,j)){nx=j;break;}}if(nx!==null&&selSlot===s)selSlot=nx;}renderToday(all?'':'pop');renderKitchens();renderTour();},1250);
}
function unEat(s){if(eaten[TODAY])delete eaten[TODAY][s];save('dietai_eaten',eaten);renderToday('pop');renderTour();}
function count(i){return eaten[i]?Object.keys(eaten[i]).length:0;}
function swapMeal(s){
  var k=TODAY+'-'+s;lastPlan.put=lastPlan.put||{};lastPlan.sw=lastPlan.sw||{};delete lastPlan.put[k];lastPlan.sw[k]=(lastPlan.sw[k]|0)+1;
  tidy();save('dietai_plan',lastPlan);buzz(6);renderToday('pop');
  var b=$('swapBtn');if(b)b.focus({preventScroll:true});
}
function tidy(){['sw','put','from'].forEach(function(o){var m=lastPlan[o]||{};Object.keys(m).forEach(function(k){if(+k.split('-')[0]<TODAY-1)delete m[k];});lastPlan[o]=m;});}

/* ---------- the message to the kitchen ----------
   In many homes one person plans and another cooks. Final amounts for each dish, anything added put with
   the meal it belongs to, the home's food rule, and no calories, weight or goal. */
var msgLang=load('dietai_msg',LANG);
var RULE_LINE={jain:['No onion, garlic, potato or other roots. Use hing and tomato.','प्याज़, लहसुन, आलू या ज़मीन के नीचे की कोई सब्ज़ी नहीं। हींग और टमाटर डालें।'],satvik:['No onion or garlic. Use hing and tomato.','प्याज़ और लहसुन नहीं। हींग और टमाटर डालें।'],halal:['Halal meat only.','सिर्फ़ हलाल मांस।'],sikh:['No halal meat, please.','हलाल मांस नहीं।'],vegan:['No milk, curd, paneer or ghee.','दूध, दही, पनीर या घी नहीं।'],vrat:['Vrat today: no grain, dal, onion or garlic. Use sendha namak.','आज व्रत है: अनाज, दाल, प्याज़, लहसुन नहीं। सेंधा नमक डालें।']};
var SLOT_HI=['नाश्ता','दोपहर का खाना','शाम का नाश्ता','रात का खाना'];
function planText(lang,i){
  if(!lastPlan)return'';lang=lang||msgLang;i=i===undefined?TODAY:i;var hi=lang==='hi',d=dayOf(i),o=[];
  o.push(i===TODAY?(hi?'*आज का खाना*, एक व्यक्ति के लिए':"*Today's food*, for one person"):'*'+(hi?DOWL[i%7][1]+' का खाना*, एक व्यक्ति के लिए':DOWL[i%7][0]+"'s food*, for one person"),'');
  d.meals.forEach(function(m,s){
    o.push(ICON[s]+' *'+(hi?SLOT_HI[s]:F.SLOTS[s][0])+'*'+(s===3&&lastPlan.rule==='jain'?(hi?' (सूर्यास्त से पहले)':' (before sunset)'):'')+': '+(hi?m.hi:m.t));
    o.push(F.sayAll(m.ps.concat(m.adds),lang),'');
  });
  var r=d.vrat?RULE_LINE.vrat:RULE_LINE[lastPlan.rule];if(r&&!(!d.vrat&&F.RULES[lastPlan.rule].meat&&!d.meals.some(function(m){return m.g==='n';})))o.push((hi?'ध्यान रखें: ':'Please note: ')+r[hi?1:0],'');
  o.push(hi?'1 कटोरी = करीब 150 मिली':'1 katori = about 150 ml','',(hi?'अपनी थाली मुफ़्त में बनाएँ: https://dietai.in/hi/':'Plan your own plate, free: https://dietai.in/')+'?utm_source=kitchen');
  return o.join('\n');
}
function renderMsg(){
  [].forEach.call($('msgLang').children,function(b){var on=b.dataset.l===msgLang;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  $('msg').textContent=planText().replace(/\*/g,'').replace(/\n+(अपनी थाली|Plan your own)[^\n]*$/,'');
}
$('msgLang').onclick=function(e){var b=e.target.closest('button');if(!b)return;msgLang=b.dataset.l;save('dietai_msg',msgLang);renderMsg();};
function sharePlan(){if(!lastPlan)return;logEv('share_plan',{region:regionOf(lastPlan),as:'kitchen',l:msgLang});window.open('https://wa.me/?text='+encodeURIComponent(planText()),'_blank');}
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
  var d=dayOf2(TODAY+1),m=null;
  [3,1,0,2].forEach(function(s){var x=d.meals[s],st=stateFor(x);if(!m&&st&&!kit[st])m=x;});m=m||d.meals[3];var st=stateFor(m);
  var show=isPremium();
  $('tomorrow').innerHTML='<h3>'+L('Tomorrow','कल')+'</h3><p class="small" style="margin:4px 0 8px">'+esc(show?d.meals.map(titleOf).join(', '):st?L('Something from '+stateName(st)+' is on your plate tomorrow. It opens in the morning.','कल आपकी थाली में '+stateName(st)+' का कुछ है। सुबह खुलेगा।'):L('A new plate opens in the morning.','सुबह नई थाली खुलेगी।'))+'</p><button type="button" class="link" id="weekCta">'+(show?L('Open my week','मेरा हफ़्ता खोलें'):L('See all seven days and the grocery list','सातों दिन और किराने की लिस्ट देखें'))+'</button>';
  $('weekCta').onclick=function(){logEv('week_cta_click',{premium:isPremium()});openTab('week');};
}
function dayOf2(i){return F.buildDay(lastPlan,i);}

/* ---------- the week pack ---------- */
var weekOff=0,lastWeek=null;
function weekDays(off){var a=[];for(var i=0;i<7;i++)a.push(dayOf2(TODAY+off*7+i));return a;}
function minis(d){return '<div class="minis">'+d.meals.map(function(m){return plateOf(m);}).join('')+'</div>';}
function dayLines(d){return d.meals.map(function(m,s){return '<div class="ln"><b>'+esc(pickL(SHORT[s]))+': '+esc(titleOf(m))+'</b><br>'+esc(F.sayAll(m.ps.concat(m.adds),LANG))+' <span>('+nf(m.k)+L(' kcal',' कैलोरी')+')</span></div>';}).join('')+'<div class="ln"><span>'+L('Day: ','दिन: ')+nf(d.totK)+L(' kcal, ',' कैलोरी, ')+d.totP+L(' g protein',' ग्राम प्रोटीन')+'</span></div>';}
function relDay(i){return i===TODAY?L('Today','आज'):i===TODAY+1?L('Tomorrow','कल'):pickL(DOWL[i%7]);}
function renderPremium(){
  if(!lastPlan)return;var on=isPremium();
  $('premLocked').style.display=on?'none':'block';$('premUnlocked').style.display=on?'block':'none';
  if(on){var pid=$('payIdShow');if(pid)pid.textContent=unlockPayId()||'pay_';buildWeek();return;}
  $('weekTitle').textContent=L('Your next seven days','आपके अगले सात दिन');
  $('payBtn').textContent=PAY_LABEL;
  $('previewOut').innerHTML=weekDays(0).map(function(d,n){
    if(!n)return '<details class="daycard" open><summary><h3>'+L('Today','आज')+'<span>'+dateText(d.i,1)+'</span></h3><b>'+L('Free','मुफ़्त')+'</b>'+minis(d)+'</summary>'+dayLines(d)+'</details>';
    var from=[];d.meals.forEach(function(m,k){var s=stateFor(m,d.i,k);if(s&&from.indexOf(stateName(s))<0)from.push(stateName(s));});
    return '<div class="daycard locked"><h3>'+esc(relDay(d.i))+'<span>'+dateText(d.i,1)+'</span></h3><div aria-hidden="true">'+minis(d)+'</div><p class="small">'+esc((from.length?L('From ','')+from.slice(0,3).join(', ')+L('',' से'):L('Everyday home food','रोज़ का घर का खाना'))+(d.vrat?L(', vrat plate',', व्रत की थाली'):d.free?L(', no non-veg this day',', इस दिन नॉन-वेज नहीं'):''))+'</p></div>';
  }).join('');
}
function buildWeek(){
  var ds=weekDays(weekOff),bag=F.groceries(ds);lastWeek=ds;
  $('weekTitle2').textContent=L('Your week','आपका हफ़्ता');
  $('printHead').innerHTML='<b>Diet AI</b>: '+esc(homeName(lastPlan.home)+', '+dietName(lastPlan.diet)+(lastPlan.rule!=='none'?', '+ruleName(lastPlan.rule):''))+', '+nf(lastPlan.target)+L(' kcal a day. ',' कैलोरी रोज़। ')+dateText(ds[0].i,1)+' '+L('to','से')+' '+dateText(ds[6].i,1)+'. dietai.in. '+L('General nutrition estimates, not medical advice.','सामान्य अनुमान, डॉक्टर की सलाह नहीं।');
  $('weekOut').innerHTML=ds.map(function(d,n){return '<details class="daycard"'+(n===0?' open':'')+'><summary><h3>'+esc(relDay(d.i))+'<span>'+dateText(d.i,1)+'</span></h3>'+minis(d)+'</summary>'+dayLines(d)+'<button type="button" class="link noprint" data-send="'+d.i+'">'+L('Send this day to the kitchen','यह दिन रसोई को भेजें')+'</button></details>';}).join('')+
    '<div class="gro"><h3>'+L('Grocery list for these seven days','इन सात दिनों की किराने की लिस्ट')+'</h3><p class="small">'+L('For one person, raw weights. Tick what you already have.','एक व्यक्ति के लिए, कच्चा वज़न। जो घर में है उस पर टिक करें।')+'</p><div class="grocols">'+groRender(bag,ds[0].i)+'</div></div>';
}
function groList(bag){return F.AISLES.map(function(a){/* the heading names only what this home buys */if(a[0]==='d'&&!bag.egg)a=bag.milk||bag.curd||bag.paneer?['d','Milk, dahi, paneer','दूध, दही, पनीर']:['d','Tofu and soy milk','टोफू और सोया दूध'];if(a[0]==='o'&&!bag.ghee)a=['o','Oil','तेल'];return {n:LANG==='hi'?a[2]:a[1],hi:a[2],en:a[1],items:Object.keys(bag).filter(function(k){return F.RAW[k].c===a[0];}).sort(function(x,y){return bag[y]*F.RAW[y].k-bag[x]*F.RAW[x].k;}).map(function(k){return {k:k,n:F.RAW[k].n,hi:F.RAW[k].hi,q:F.amount(k,bag[k])};})};}).filter(function(a){return a.items.length;});}
var MEAT_NOTE={halal:['halal','हलाल'],sikh:['not halal','हलाल नहीं']};
function groName(it,lang){var n=lang==='hi'?it.hi:it.n,z=MEAT_NOTE[lastPlan.rule];return z&&/^(chicken|mutton)$/.test(it.k)?n+' ('+z[lang==='hi'?1:0]+')':n;}
function groRender(bag,start){
  var have=load('dietai_have',{});if(have.at!==start)have={at:start,k:{}};
  return groList(bag).map(function(a){return '<div class="gro-cat">'+esc(a.n)+'</div>'+a.items.map(function(it){return '<label class="gro-row" style="margin:0;font-weight:400"><input type="checkbox" data-g="'+it.k+'"'+(have.k[it.k]?' checked':'')+'><span>'+esc(groName(it,LANG))+'</span><b>'+it.q+'</b></label>';}).join('');}).join('');
}
$('weekOut').addEventListener('change',function(e){var g=e.target.dataset&&e.target.dataset.g;if(!g||!lastWeek)return;var at=lastWeek[0].i,have=load('dietai_have',{});if(have.at!==at)have={at:at,k:{}};if(e.target.checked)have.k[g]=1;else delete have.k[g];save('dietai_have',have);buzz(6);});
$('weekOut').addEventListener('click',function(e){var b=e.target.closest('[data-send]');if(!b)return;logEv('share_plan',{region:regionOf(lastPlan),as:'kitchen',l:msgLang});window.open('https://wa.me/?text='+encodeURIComponent(planText(msgLang,+b.dataset.send)),'_blank');});
$('whichWeek').onclick=function(e){var b=e.target.closest('button');if(!b)return;weekOff=+b.dataset.w;[].forEach.call($('whichWeek').children,function(x){x.classList.toggle('on',x===b);});buildWeek();};
function groceryText(lang){
  var hi=lang==='hi',have=load('dietai_have',{}),bag=F.groceries(lastWeek),o=[hi?'🛒 *7 दिन की किराने की लिस्ट*, एक व्यक्ति':'🛒 *Groceries for 7 days*, one person',''];
  groList(bag).forEach(function(a){var it=a.items.filter(function(x){return !(have.at===lastWeek[0].i&&have.k[x.k]);});if(!it.length)return;o.push('*'+(hi?a.hi:a.en)+'*');it.forEach(function(x){o.push('• '+groName(x,lang)+': '+x.q);});o.push('');});
  o.push((hi?'dietai.in से बनी: ':'Made with ')+'https://dietai.in/?utm_source=grocery');return o.join('\n');
}
function shareGrocery(){if(!lastWeek)return;logEv('share_week',{what:'grocery'});window.open('https://wa.me/?text='+encodeURIComponent(groceryText(msgLang)),'_blank');}
$('groShareBtn').onclick=shareGrocery;
/* Collapsed days print collapsed, so open them all, print, and put them back. */
function printPack(){
  var ds=[].slice.call(document.querySelectorAll('#weekOut details')),was=ds.map(function(d){return d.open;});ds.forEach(function(d){d.open=true;});
  function back(){ds.forEach(function(d,i){d.open=was[i];});window.removeEventListener('afterprint',back);}
  window.addEventListener('afterprint',back);logEv('pack_printed');window.print();setTimeout(back,1500);
}
$('printBtn').onclick=printPack;$('copyRestoreBtn').onclick=function(){copyRestore();};

/* ---------- kitchens of India ---------- */
var GRID={JK:[1,3],LA:[1,4],PB:[2,2],HP:[2,3],UK:[2,4],SK:[2,7],AR:[2,8],RJ:[3,1],HR:[3,2],DL:[3,3],UP:[3,4],BR:[3,5],AS:[3,7],NL:[3,8],GJ:[4,1],MP:[4,2],CG:[4,3],JH:[4,4],WB:[4,5],ML:[4,7],MN:[4,8],MH:[5,2],TS:[5,3],OD:[5,4],TR:[5,7],MZ:[5,8],GA:[6,1],KA:[6,2],AP:[6,3],KL:[7,2],TN:[7,3]};
function tiles(host,sel,got,cb){
  host.innerHTML=Object.keys(GRID).map(function(s){var g=got&&got[s],c=g?FOODCOL[g.c]||FOODCOL.y:null,light=g&&/[wytk]/.test(g.c);
    return '<button type="button" data-st="'+s+'" style="grid-row:'+GRID[s][0]+';grid-column:'+GRID[s][1]+(c?';background:'+(light?c[0]:c[1])+(light?';color:#22262A':''):'')+'" class="'+(g?'got ':'')+(sel===s?'on':'')+'" aria-label="'+esc(stateName(s))+(g?', '+L('tasted','खाया'):'')+'">'+s+'</button>';}).join('');
  host.onclick=function(e){var b=e.target.closest('button');if(b)cb(b.dataset.st);};
}
var kitSel=null,landSel=null;
function dishRows(s,mine){
  var out=[];F.DISHES.forEach(function(d){if(d.st.indexOf(s)<0)return;var x=F.dish(d,mine?lastPlan.rule:'none');if(!x)return;if(mine&&F.tagsFor(lastPlan.diet).indexOf(x.g)<0)return;out.push(x);});
  return out.sort(function(a,b){return (a.st[0]===s?0:1)-(b.st[0]===s?0:1);});
}
function dishList(list,mine){
  return '<ul class="dishlist">'+list.map(function(x){var t=LANG==='hi'?x.hi:x.t,inner=plateSVG(x.ps,{label:t})+'<div><b>'+esc(t)+'</b><span>'+esc(F.sayAll(x.ps,LANG))+'</span></div>';
    return '<li>'+(mine?'<button type="button" data-dish="'+x.id+'">'+inner+'<i>'+L('Eat today','आज खाएँ')+'</i></button>':'<div class="r">'+inner+'<span>'+nf(x.k)+L(' kcal',' कैलोरी')+'</span></div>')+'</li>';}).join('')+'</ul>';
}
function renderKitchens(){
  if(!lastPlan)return;var n=Object.keys(kit).length;
  $('kitHead').textContent=n?L(n+' of 31 kitchens','31 में से '+n+' रसोई'):L('31 kitchens of India','भारत की 31 रसोइयाँ');
  if(!kitSel)kitSel=F.STATES[lastPlan.home]?lastPlan.home:'PB';
  tiles($('kitTiles'),kitSel,kit,function(s){kitSel=s;buzz(5);renderKitchens();});
  var l=dishRows(kitSel,true),g=kit[kitSel],gd=g&&F.DISHES.filter(function(d){return d.id===g.d;})[0];
  $('kitState').innerHTML='<h3 style="margin-top:16px">'+esc(stateName(kitSel))+'</h3>'+(gd?'<p class="small">'+esc(L('First plate: ','पहली थाली: ')+(LANG==='hi'?gd.hi:gd.t)+', '+dateText(g.i,1))+'</p>':'')+(l.length?dishList(l,true):'<p class="small">'+L('No dish here fits your food rule yet.','आपके नियम के हिसाब से यहाँ अभी कोई व्यंजन नहीं है।')+'</p>');
}
$('kitState').addEventListener('click',function(e){var b=e.target.closest('[data-dish]');if(b)putToday(b.dataset.dish,kitSel);});
function putToday(id,st){
  var d=F.DISHES.filter(function(x){return x.id===id;})[0];
  if(lastPlan.vr&&lastPlan.vr[TODAY]&&!F.dish(d,'vrat')){toast(L('Today is your vrat. Pick this one tomorrow.','आज आपका व्रत है। इसे कल चुनिए।'));return;}
  var order=[nextSlot(),3,1,2,0],s=null;order.forEach(function(k){if(s===null&&!ate(TODAY,k)&&d.s.indexOf(F.SLOTS[k][1])>=0)s=k;});
  order.forEach(function(k){if(s===null&&!ate(TODAY,k))s=k;}); /* its usual meal is over: the next one still to come */
  if(s===null){toast(L('All four plates are eaten today. Try this one tomorrow.','आज की चारों थालियाँ हो चुकीं। इसे कल खाइए।'));return;}
  lastPlan.put=lastPlan.put||{};lastPlan.put[TODAY+'-'+s]=d.id;lastPlan.from=lastPlan.from||{};if(st)lastPlan.from[TODAY+'-'+s]=st;tidy();save('dietai_plan',lastPlan);selSlot=s;buzz(10);
  renderToday('pop');openTab('today');toast(L('On today\'s plate, sized for you.','आज की थाली में, आपकी मात्रा के साथ।'));
}
function landTiles(){
  tiles($('landTiles'),landSel,null,function(s){landSel=landSel===s?null:s;landTiles();});
  $('landState').innerHTML=landSel?'<h3 style="margin-top:14px">'+esc(stateName(landSel))+'</h3>'+dishList(dishRows(landSel).slice(0,7))+'<button type="button" class="btn" style="margin-top:14px" data-start data-home="'+landSel+'">'+esc(L('Make my '+stateName(landSel)+' plan',stateName(landSel)+' का प्लान बनाएँ'))+'</button>':'';
}

/* ---------- the tour ----------
   One kitchen a day. In January the day of the month decides, so friends and families get the same one. */
function dishByTitle(t){return F.DISHES.filter(function(d){return d.t===t;})[0];}
function tourAt(k){ /* the dish of tour stop k that fits this home's diet and rule */
  var t=TOUR[k],free=lastPlan.vd&&lastPlan.vd.indexOf(TODAY%7)>=0,tags=F.tagsFor(lastPlan.diet,free),out=null;
  [lastPlan.diet==='veg'||free?'':t[2],t[1]].forEach(function(n){if(out||!n)return;var x=F.dish(dishByTitle(n),lastPlan.rule);if(x&&tags.indexOf(x.g)>=0)out=x;});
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
  try{history.replaceState(null,'',location.pathname+(location.search.replace(/([?&])tour=1(&|$)/,'$1').replace(/[?&]$/,'')));}catch(e){}
  var t=tourNow();if(t&&t.x&&!eatenFrom(t.st))putToday(t.x.id,t.st);
}
function tourHtml(t){
  var hit=t.jan?eatenFrom(t.st):null,done=!!hit,name=titleOf(hit||t.x),head=t.jan?L('31 kitchens in 31 days','31 दिन, 31 रसोइयाँ'):L('Your next kitchen','आपकी अगली रसोई'),
    sub=(t.jan?L('Day ','दिन ')+t.day+': ':'')+stateName(t.st);
  return '<h3>'+esc(head)+'</h3><div class="stop"><div>'+plateSVG((hit||t.x).ps,{label:name,eaten:done})+'</div><div><p class="small">'+esc(sub)+'</p><b>'+esc(name)+'</b>'+
    (done?'<p class="small">'+esc(L('Eaten. '+stateName(t.st)+' is on your map.','खा लिया। '+stateName(t.st)+' अब आपके नक्शे पर है।'))+'</p>':'<button type="button" class="btn sm" data-tour="'+t.x.id+'" data-st="'+t.st+'">'+L('Put it on my plate','मेरी थाली में रखें')+'</button>')+'</div></div>';
}
function renderTour(){
  var t=lastPlan?tourNow():null;if(t&&!t.x)t=null;
  $('tourBox').innerHTML=t?tourHtml(t)+'<a class="link" href="'+L('/31-kitchens-in-31-days/','/hi/31-din-31-rasoi/')+'">'+L('See all 31 dishes','पूरे 31 व्यंजन देखें')+'</a>':lastPlan&&Object.keys(kit).length>=31?'<h3>'+L('All 31 kitchens. Few people can say that.','पूरी 31 रसोइयाँ। ऐसा कम ही लोग कह सकते हैं।')+'</h3>':'';
  if(t&&t.jan&&lastPlan.vr&&lastPlan.vr[TODAY])t=null; /* a fast is not a day for a tour */
  $('tourToday').hidden=!(t&&t.jan);if(t&&t.jan)$('tourToday').innerHTML=tourHtml(t);
}
['tourBox','tourToday'].forEach(function(id){$(id).addEventListener('click',function(e){var b=e.target.closest('[data-tour]');if(b)putToday(b.dataset.tour,b.dataset.st);});});

/* ---------- you ---------- */
function renderMe(){
  if(!lastPlan)return;var p=lastPlan,r=[[L('Home food','घर का खाना'),homeName(p.home)],[L('You eat','आप खाते हैं'),dietName(p.diet)]];
  if(p.rule!=='none')r.push([L('Food rule','नियम'),ruleName(p.rule)]);
  if((p.vd||[]).length)r.push([L('No non-veg on','इन दिनों नॉन-वेज नहीं'),p.vd.map(function(d){return pickL(DOW[d]);}).join(', ')]);
  if(p.goal)r.push([L('Goal','लक्ष्य'),goalName(p.goal)]);
  r.push([L('Each day','हर दिन'),nf(p.target)+L(' kcal',' कैलोरी')]);
  /* what the plates really hold, not a goal they may miss */
  r.push([L('Protein','प्रोटीन'),L('about ','करीब ')+Math.round(weekDays(0).reduce(function(s,d){return s+d.totP;},0)/7)+L(' g a day',' ग्राम रोज़')]);
  if(p.tdee)r.push([L('To stay the same weight','वज़न वही रखने के लिए'),L('about ','करीब ')+nf(p.tdee)+L(' kcal',' कैलोरी')]);
  $('meRows').innerHTML=r.map(function(x){return '<li><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></li>';}).join('')+(p.floored?'<li><span class="small">'+L('This is the lowest this planner goes. For less, talk to a doctor or dietitian.','यह प्लानर इससे नीचे नहीं जाता। कम चाहिए तो डॉक्टर या डाइटीशियन से बात कीजिए।')+'</span></li>':'');
  $('moreBox').hidden=p.goal==='gain'||!p.pmore;$('moreBtn').textContent=p.more?L('Back to the usual amount','पहले जितना ही रखें'):L('Give me more protein','ज़्यादा प्रोटीन दें');
  $('moreText').textContent=p.more?L('Soya, paneer, eggs or dahi are added on most days.','ज़्यादातर दिन सोया, पनीर, अंडा या दही जोड़ा जाता है।'):L('For when you train, or stay hungry. Adds soya, paneer, eggs or dahi on most days, inside the same calories.','कसरत करते हों या भूख बनी रहती हो तो। उतनी ही कैलोरी में सोया, पनीर, अंडा या दही जुड़ जाता है।');
  renderWeight();
}
$('moreBtn').onclick=function(){
  var p=lastPlan;p.more=p.more?0:1;if(!p.pusual)p.pusual=p.protein;p.protein=p.more?p.pmore:p.pusual;p.at=Date.now();save('dietai_plan',p);buzz(8);renderAll();accountTouch();
  toast(p.more?L('More protein from the next plate.','अगली थाली से ज़्यादा प्रोटीन।'):L('Back to the usual plates.','पहले जैसी थालियाँ।'));
};
$('wipeBtn').onclick=function(){
  if(!confirm(L('Erase your plan, plates and logs from this phone? A paid week stays, because it is tied to your payment ID.','इस फ़ोन से आपका प्लान, थालियाँ और लॉग मिटा दें? ख़रीदा हुआ पैक रहेगा, क्योंकि वह आपके Payment ID से जुड़ा है।')))return;
  try{Object.keys(localStorage).forEach(function(k){if(/^dietai_/.test(k)&&!/^dietai_(unlock|premium|pay_on|pending_order|ev_|src)/.test(k))localStorage.removeItem(k);});}catch(e){}
  location.href=location.pathname;
};
/* a link that carries the plan to another phone; it sits after the #, which browsers never send to a server */
function packPlan(){var p=lastPlan;return {h:p.home,d:p.diet,r:p.rule,v:p.vd,g:p.goal,t:p.target,p:p.pusual||p.protein,o:p.more?1:0,w:p.water,m:p.pmin,x:p.pmore,k:Object.keys(kit).map(function(s){return [s,kit[s].d,kit[s].i,kit[s].c];})};}
function unpackPlan(o){
  if(!o||!(F.REGIONS[o.h]||F.STATES[o.h])||!/^(veg|egg|nonveg)$/.test(o.d)||!F.RULES[o.r]||!(o.t>=1000&&o.t<=9000)||!(o.p>=20&&o.p<=400))return false;
  lastPlan={v:3,ck:1,home:o.h,diet:o.d,rule:o.r,vd:(o.v||[]).filter(function(x){return x>=0&&x<7;}),goal:o.g||null,target:+o.t,protein:+o.p,water:+o.w||2.5,pmin:+o.m||0,pmore:+o.x||0,more:o.o&&+o.x?1:0,pusual:+o.p,sw:{},put:{},vr:{}};
  (o.k||[]).forEach(function(k){if(F.STATES[k[0]]&&!kit[k[0]])kit[k[0]]={d:String(k[1]),i:+k[2]||TODAY,c:/^[tbygrowpk]$/.test(k[3])?k[3]:'y'};});
  if(lastPlan.more)lastPlan.protein=lastPlan.pmore;
  save('dietai_plan',lastPlan);save('dietai_kitchens',kit);form.home=lastPlan.home;form.diet=lastPlan.diet;form.rule=lastPlan.rule;form.vd=lastPlan.vd.slice();form.goal=lastPlan.goal;return true;
}
function b64(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function unb64(s){return decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));}
$('moveBtn').onclick=function(){
  var url='https://dietai.in'+(LANG==='hi'?'/hi/':'/')+'#plan='+b64(JSON.stringify(packPlan())),t=L('My Diet AI plan. Open this on my other phone: ','मेरा Diet AI प्लान। इसे मेरे दूसरे फ़ोन पर खोलें: ')+url;
  if(navigator.share){navigator.share({text:t}).catch(function(){});return;}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){toast(L('Link copied.','लिंक कॉपी हो गया।'));},function(){prompt('',url);});return;}
  prompt('',url);
};
(function(){
  var m=/^#plan=([A-Za-z0-9_-]{20,6000})$/.exec(location.hash);if(!m)return;
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  var o=null;try{o=JSON.parse(unb64(m[1]));}catch(e){}
  if(lastPlan&&!confirm(L('Replace the plan on this phone with the one in the link?','इस फ़ोन के प्लान की जगह लिंक वाला प्लान रखें?')))return;
  if(!unpackPlan(o))toast(L("That link didn't open. Copy it again from your other phone.",'लिंक नहीं खुला। दूसरे फ़ोन से फिर कॉपी कीजिए।'));
})();
