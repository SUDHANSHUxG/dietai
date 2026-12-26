/* ---------- Plus: what it costs, buying it, keeping it, stopping it, giving it ----------
   The server decides the price and checks every payment. The page never shows a price the server would not charge,
   says when anything renews, and has no countdowns, no "only today" and no hidden way out. */
var PAY_API='https://dietai-events.sudhanshuxg.workers.dev';
var RZP_JS='https://checkout.razorpay.com/v1/checkout.js';
var UNLOCK_KEY='dietai_unlock',PENDING_KEY='dietai_pending_order';
var RECHECK_MS=7*864e5;            /* re-confirm a saved unlock with the server once a week */
var TOKEN_FMT=/^(v1\.pay_[A-Za-z0-9]{6,40}\.\d{9,11}|v2\.(pay|sub)_[A-Za-z0-9]{6,40}\.[a-z0-9_]{2,14}\.\d{1,11}\.\d{9,11})\.[a-f0-9]{64}$/;
var REF_FMT=/^(pay|sub)_[A-Za-z0-9]{6,40}$/;
/* v1 is the pack sold for ₹99 until December 2026: Plus for one person, for good */
function tokenBits(t){var a=t.split('.');return a[0]==='v1'?{ref:a[1],plan:'old',until:0}:{ref:a[1],plan:a[2],until:+a[3]};}
function readUnlock(){try{var u=JSON.parse(localStorage.getItem(UNLOCK_KEY)||'null');if(!u||typeof u.t!=='string'||!TOKEN_FMT.test(u.t))return null;var b=tokenBits(u.t);return {t:u.t,v:u.v,ref:b.ref,plan:b.plan,until:b.until,renews:u.r,next:u.n};}catch(e){return null;}}
function plusNow(){var u=readUnlock();return u&&(!u.until||u.until*1000>Date.now())?u:null;}
/* Bridge, until the Razorpay keys are on the Worker: the Worker answers "payments off", so the button sends
   buyers to the old Razorpay payment page (₹99, as the site did before) and its /?premium=unlocked return link
   still unlocks. The moment /api/health says payments are on, this browser remembers it (PAY_ON_KEY), the old
   flag stops counting and the plans below are sold through the checked flow. No second deploy needed. */
var OLD_PAY_PAGE='https://pages.razorpay.com/dietai-premium';
var LEGACY_KEY='dietai_premium',PAY_ON_KEY='dietai_pay_on';
/* until the server has said that the plans are open (keys, the seller's name and contact, and a switch that is turned after a
   run in test mode), nobody is shown a price that cannot be bought yet */
var PAY=load('dietai_pay_state',null)||{on:payKnownOn(),renew:false,guess:1};
function payKnownOn(){try{return localStorage.getItem(PAY_ON_KEY)==='1';}catch(e){return false;}}
function legacyUnlocked(){try{return !payKnownOn()&&localStorage.getItem(LEGACY_KEY)==='1';}catch(e){return false;}}
/* the pages say nothing about the plans until they are built with them (tools/src/flags.js), so neither does this one */
var SELL=/*flag:plans*/false;
/* the rehearsal on Razorpay's test keys: the plans show only to whoever opened the page with ?plans=test */
var TRYING=/[?&]plans=test\b/.test(location.search);try{if(TRYING)sessionStorage.setItem('dietai_plans','test');else TRYING=sessionStorage.getItem('dietai_plans')==='test';}catch(e){}
var healthAsk=null;
/* Resolves true (keys are on), false (keys are missing) or null (couldn't tell). */
function payHealth(){
  return healthAsk||(healthAsk=fetch(PAY_API+'/api/health',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
    var on=!!(d&&d.payments&&d.payments.configured&&((SELL&&d.payments.open===true)||(d.payments.open==='test'&&TRYING))),was=JSON.stringify([PAY.on,PAY.renew]);
    if(on){try{localStorage.setItem(PAY_ON_KEY,'1');localStorage.removeItem(LEGACY_KEY);}catch(e){}}
    PAY={on:on,renew:on&&d.payments.renewals===true,seller:on&&d.payments.seller||null};save('dietai_pay_state',PAY);
    if(was!==JSON.stringify([PAY.on,PAY.renew])){renderPrices();renderOffer();if(lastPlan){renderFamToday();renderPlusCard();}}
    return on;
  }).catch(function(){healthAsk=null;return payKnownOn()?true:null;}));
}
function isPremium(){return !!plusNow()||legacyUnlocked();}
/* how many people the plan covers: 0 without Plus */
function plusPeople(){var u=plusNow();return u?((PLANS[u.plan]||{}).home?6:1):legacyUnlocked()?1:0;}
function saveUnlock(d){
  var t=typeof d==='string'?{token:d}:d,o={t:t.token,v:Date.now()},was=readUnlock(),same=was&&was.ref===tokenBits(o.t).ref;
  if(t.renews!==undefined){o.r=t.renews&&!(same&&was.renews===false);o.n=o.r?t.next:null;}else if(same&&was.renews!==undefined){o.r=was.renews;o.n=was.next;}
  var pd=readPending();if(pd&&pd.old&&pd.old.length)save('dietai_pay_two',pd.old);
  wasPlus=true;try{localStorage.setItem(UNLOCK_KEY,JSON.stringify(o));localStorage.removeItem(PENDING_KEY);}catch(e){}}
function dropUnlock(){try{localStorage.removeItem(UNLOCK_KEY);}catch(e){}}
function readPending(){try{var p=JSON.parse(localStorage.getItem(PENDING_KEY)||'null');return p&&/^(order|sub)_[A-Za-z0-9]{6,40}$/.test(p.id)?p:null;}catch(e){return null;}}
function clearPending(){try{localStorage.removeItem(PENDING_KEY);}catch(e){}}
/* the newest try, and the ones before it that could still come through */
function addPending(id){var p=readPending(),old=p?[{id:p.id,at:+p.at||0}].concat(Array.isArray(p.old)?p.old:[]).filter(function(x){return Date.now()-x.at<KEEP_MS;}).slice(0,3):[];try{localStorage.setItem(PENDING_KEY,JSON.stringify({id:id,at:Date.now(),old:old}));}catch(e){}}
/* an earlier try can come through after a later one was paid. Then there are two payments, and the buyer is told */
function checkTwice(){
  var l=load('dietai_pay_two',[]);if(!Array.isArray(l)||!l.length)return;l=l.filter(function(x){return x&&Date.now()-x.at<KEEP_MS;});save('dietai_pay_two',l);
  l.forEach(function(x){payApi('/pay/status',{order_id:x.id,look:true}).then(function(d){if(!d.captured)return;
    save('dietai_pay_two',load('dietai_pay_two',[]).filter(function(y){return y.id!==x.id;}));
    payMsg(L('An earlier payment has also come through, so there are two. Write to us with this payment ID and the second one goes back: <b>','पहले वाला पेमेंट भी पूरा हो गया है, यानी दो भुगतान हो गए। यह Payment ID लिखकर हमें भेजिए, दूसरा वापस हो जाएगा: <b>')+esc(d.payment_id)+'</b>','warn');},function(){});});
}
/* The old flag unlocked from the URL alone. It stops counting once the keys are on. */
if(payKnownOn()){try{localStorage.removeItem(LEGACY_KEY);}catch(e){}}

/* ---------- the offer ---------- */
var who='me',pick='y',once=false,gifting=false;
function rs(n){return '₹'+n.toLocaleString('en-IN');}
function day(sec){var d=new Date(sec*1000);return d.getDate()+'\u00a0'+pickL(MON[d.getMonth()])+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'');}
function planKey(){return gifting?'gift_'+who:who+'_'+pick;}
function freeDays(k){return PAY.renew&&PLANS[k].free||0;}
function setWho(w){who=w;renderOffer();}
/* one line of the list: what, a tag, what happens to the money, the price, per what */
function planLine(k){
  var P=PLANS[k],p=k.split('_').pop(),R=PAY.renew,mo=PLANS[(P.home?'home':'me')+'_m'].r;
  if(P.gift)return {b:P.home?L('A year for a family','परिवार के लिए एक साल'):L('A year for one person','एक व्यक्ति के लिए एक साल'),s:P.home?L('Up to six adults','छह बड़े लोग तक'):L('Starts on the day they open it','जिस दिन वे खोलें, उसी दिन से'),r:P.r};
  if(p==='y')return {b:R?L('Yearly','सालाना'):L('One year','एक साल'),em:P.free&&R?L(P.free+' days free',P.free+' दिन मुफ़्त'):L('Save '+Math.round((1-P.r/(mo*12))*100)+'%',Math.round((1-P.r/(mo*12))*100)+'% बचत'),s:R?L(rs(Math.round(P.r/12))+' a month, billed once a year',rs(Math.round(P.r/12))+' महीना, साल में एक बार'):L(rs(Math.round(P.r/12))+' a month. Paid once, ends by itself',rs(Math.round(P.r/12))+' महीना। एक बार भुगतान, अपने आप ख़त्म'),r:P.r,u:R?L('a year','साल'):''};
  if(p==='m')return {b:R?L('Monthly','मासिक'):L('30 days','30 दिन'),s:R?L('Stop any time','जब चाहें रोकें'):L('Paid once, ends by itself','एक बार भुगतान, अपने आप ख़त्म'),r:P.r,u:R?L('a month','महीना'):''};
  if(p==='30')return {b:L('30 days','30 दिन'),s:L('Paid once, ends by itself','एक बार भुगतान, अपने आप ख़त्म'),r:P.r};
  return {b:L('For good','हमेशा के लिए'),s:L('Paid once, for as long as Diet AI runs','एक बार भुगतान, जब तक Diet AI चलता है'),r:P.r};
}
function payLabel(){
  if(PAY.on===false)return L('Get the week for ₹99','₹99 में पूरा हफ़्ता पाएँ');
  var k=planKey(),P=PLANS[k],p=pick;
  if(gifting)return L('Buy this gift for ','यह तोहफ़ा ख़रीदें: ')+rs(P.r);
  if(p==='y')return freeDays(k)?L('Start my '+P.free+' free days',P.free+' दिन मुफ़्त शुरू करें'):L('Get the year for ','पूरा साल पाएँ: ')+rs(P.r);
  if(p==='m')return PAY.renew?L('Get Plus for '+rs(P.r)+' a month','Plus पाएँ: '+rs(P.r)+' महीना'):L('Get 30 days for ','30 दिन पाएँ: ')+rs(P.r);
  return p==='30'?L('Get 30 days for ','30 दिन पाएँ: ')+rs(P.r):L('Keep it for ','हमेशा के लिए पाएँ: ')+rs(P.r);
}
/* what the money does, said before anybody pays: today, later, how to stop, how to get it back, and who is selling */
var SOLD=/*seller*/null; /* name, email and phone from seller.json, once they are there */
function payTerms(){
  if(PAY.on===false)return [[L('Today','आज'),L('₹99, once, on Razorpay\'s page','₹99, एक बार, Razorpay के पेज पर')],[L('Open','खुला रहेगा'),L('For as long as Diet AI runs','जब तक Diet AI चलता है')],[L('Renews','रिन्यू'),L('Never','कभी नहीं')],[L('Money back','पैसे वापस'),L('In full, if you ask within 7 days of paying','पूरे, अगर भुगतान के 7 दिन के अंदर माँगें')],
    [L('Sold by','बेचने वाला'),SOLD?SOLD.n+', '+SOLD.e+', '+SOLD.p:L('DIETAI Pvt Ltd, as Razorpay\'s page shows it. Its email is there, under Contact Us.','DIETAI Pvt Ltd, जैसा Razorpay के पेज पर लिखा है। उनका ईमेल वहीं है, Contact Us में।')]];
  var k=planKey(),P=PLANS[k],o=[],now=Date.now()/1000,back=[L('Money back','पैसे वापस'),L('In full, if you ask within 7 days of a payment','पूरे, अगर भुगतान के 7 दिन के अंदर माँगें')];
  if(gifting)o.push([L('Today','आज'),L(rs(P.r)+', once',rs(P.r)+', एक बार')],[L('Their year','उनका साल'),L('Starts on the day they open your link','जिस दिन वे आपका लिंक खोलें, उसी दिन से')],[L('Renews','रिन्यू'),L('Never','कभी नहीं')]);
  else if(PAY.renew&&P.every&&!once){
    var f=freeDays(k),y=P.every==='yearly',per=y?L('every year on the same date','हर साल उसी तारीख़ को'):L('every month on the same date','हर महीने उसी तारीख़ को');
    if(f)o.push([L('Today','आज'),L('Only a small amount to check your account. The payment screen shows it before you approve.','सिर्फ़ खाता जाँचने की छोटी रकम। मंज़ूरी से पहले पेमेंट स्क्रीन पर दिखेगी।')],[day(now+f*864e2),L(rs(P.r)+', the first payment',rs(P.r)+', पहला भुगतान')],[L('After that','उसके बाद'),L(rs(P.r)+' '+per+', until you stop',rs(P.r)+' '+per+', जब तक आप न रोकें')]);
    else o.push([L('Today','आज'),rs(P.r)],[L('After that','उसके बाद'),L(rs(P.r)+' '+per+', until you stop',rs(P.r)+' '+per+', जब तक आप न रोकें')]);
    o.push([L('To stop','रोकना हो'),L('Two taps under You, or in your UPI app under Autopay. Plus stays open for the time already paid.','"आप" में दो बार छूकर, या अपने UPI ऐप में Autopay से। जितने समय के पैसे दिए हैं, Plus उतने दिन खुला रहेगा।')]);
  }else o.push([L('Today','आज'),L(rs(P.r)+', once',rs(P.r)+', एक बार')],[L('Open','खुला रहेगा'),P.d?L((P.d===365?'One year':P.d+' days')+', to '+day(now+P.d*86400),(P.d===365?'एक साल':P.d+' दिन')+', '+day(now+P.d*86400)+' तक'):L('For as long as Diet AI runs','जब तक Diet AI चलता है')],[L('Renews','रिन्यू'),L('Never','कभी नहीं')]);
  o.push(back);if(PAY.seller)o.push([L('Sold by','बेचने वाला'),PAY.seller.name+', '+PAY.seller.contact]);
  return o;
}
function renderOffer(){
  var old=PAY.on===false,box=$('planList');if(!box)return;
  $('offerTitle').textContent=gifting?L('Give a year of Plus','Plus का एक साल तोहफ़े में'):old?L('The ₹99 week pack','₹99 का हफ़्ते वाला पैक'):'Diet AI Plus';
  $('offerSub').textContent=gifting?L('For parents, a friend who has moved cities, or a couple setting up a kitchen.','माता-पिता के लिए, नए शहर गए दोस्त के लिए, या नई रसोई बसा रहे जोड़े के लिए।'):old?L('Every day at once, with one grocery list.','सारे दिन एक साथ, और एक किराने की लिस्ट।'):who==='home'?L('One pot, and an amount for each plate. Up to six adults.','एक ही खाना, और हर थाली की अपनी मात्रा। छह बड़े लोग तक।'):L('Your whole week, decided and shopped for in one go.','पूरा हफ़्ता तय, और एक ही बार में ख़रीदारी।');
  $('whoSeg').hidden=old;[].forEach.call($('whoSeg').children,function(b){var on=b.dataset.who===who,me_=b.dataset.who==='me';b.textContent=gifting?(me_?L('One person','एक व्यक्ति'):L('A family','पूरा परिवार')):me_?L('Just me','सिर्फ़ मेरे लिए'):L('My family','पूरा घर');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  var keys=old?[]:gifting?['gift_'+who]:PAY.renew?(once?[who+'_30',who+'_ever']:[who+'_y',who+'_m']):[who+'_y',who+'_m',who+'_ever'];
  if(!gifting&&keys.length&&keys.indexOf(planKey())<0)pick=keys[0].split('_').pop();
  box.innerHTML=old?'<button type="button" class="on" role="radio" aria-checked="true"><b>'+L('This week and the next','यह हफ़्ता और अगला')+'</b><span>'+L('Paid once','एक बार भुगतान')+'</span><strong>₹99</strong></button>'
    :keys.map(function(k){var l=planLine(k),on=k===planKey();return '<button type="button" role="radio" aria-checked="'+on+'" class="'+(on?'on':'')+'" data-k="'+k+'"><b>'+esc(l.b)+(l.em?' <em>'+esc(l.em)+'</em>':'')+'</b><span>'+esc(l.s)+'</span><strong>'+rs(l.r)+(l.u?'<small>'+esc(l.u)+'</small>':'')+'</strong></button>';}).join('');
  var b=$('payBtn');if(!b.disabled)b.textContent=payLabel();
  $('payNote').innerHTML=payTerms().map(function(x){return '<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd></div>';}).join('');
  $('onceBtn').hidden=old||gifting||!PAY.renew;$('onceBtn').textContent=once?L('Back to yearly and monthly','सालाना और मासिक पर लौटें'):L('Rather pay just once?','सिर्फ़ एक बार भुगतान करना है?');
  $('giftBtn').hidden=old;$('giftBtn').textContent=gifting?L('Back to Plus for myself','अपने लिए Plus पर लौटें'):L('Give it to somebody','किसी को तोहफ़े में दें');
  $('restoreForm').hidden=old;$('restoreOld').hidden=!old;
  $('restoreOld').textContent=L('The pack stays open in the browser you paid with. To open it on another phone, go to You on the first one and tap "Open it on my other phone". Lost it? Write to the seller with your payment ID, which starts with pay_. The address is on Razorpay\'s page, under Contact Us.','जिस ब्राउज़र से भुगतान किया, पैक उसी में खुला रहता है। दूसरे फ़ोन पर खोलने के लिए पहले फ़ोन में "आप" खोलिए और "मेरे दूसरे फ़ोन पर खोलें" दबाइए। पैक खो गया? अपनी Payment ID लिखकर बेचने वाले को ईमेल कीजिए, वह pay_ से शुरू होती है। पता Razorpay के पेज पर है, Contact Us में।');
  var t=[L('Every day at once: these seven and the next seven','सारे दिन एक साथ: ये सात और अगले सात'),L('Swap any dish on any day','किसी भी दिन का कोई भी व्यंजन बदलें'),L('One grocery list, ready for WhatsApp','एक किराने की लिस्ट, WhatsApp के लिए तैयार'),L('Print it, or keep it as a PDF','प्रिंट करें, या PDF रखें')];
  /* the fourth line speaks about this home's own food: nobody offers a Jain family a chicken day */
  var eats=!gifting&&lastPlan?lastPlan.diet:'veg';
  if(who==='home'&&!old)t=[L('Everybody\'s own plate, from one pot','एक ही खाने से सबकी अपनी थाली'),L('How much to cook in all, for every meal','हर खाने के लिए कुल कितना पकाना है'),L('One grocery list for the whole house','पूरे घर की एक किराने की लिस्ट'),eats==='nonveg'?L('A veg plate for whoever wants one on a chicken day','चिकन वाले दिन भी जिसे चाहिए उसकी शाकाहारी थाली'):eats==='egg'?L('A veg plate for whoever does not eat egg','जो अंडा नहीं खाते, उनकी शाकाहारी थाली'):L('A small, usual or big plate for each adult','हर बड़े के लिए छोटी, आम या बड़ी थाली')].concat(t.slice(0,2));
  $('plusTicks').innerHTML=t.map(function(x){return '<li>'+esc(x)+'</li>';}).join('');
}
$('whoSeg').onclick=function(e){var b=e.target.closest('button');if(b){buzz(5);setWho(b.dataset.who);}};
$('planList').onclick=function(e){var b=e.target.closest('[data-k]');if(!b||gifting)return;pick=b.dataset.k.split('_').pop();buzz(5);logEv('plan_chosen',{plan:planKey()});renderOffer();var n=$('planList').querySelector('.on');if(n)n.focus({preventScroll:true});};
$('onceBtn').onclick=function(){once=!once;pick=once?'30':'y';renderOffer();};
$('giftBtn').onclick=function(){gifting=!gifting;renderOffer();showOffer();};
/* the same prices on the first page */
function renderPrices(){
  var h=$('priceCols');if(!h)return;var P=PLANS,mo=function(k){return rs(Math.round(P[k].r/12));},free=[L('Free, for as long as you like','मुफ़्त, जब तक चाहें'),L('Today\'s four plates with estimated amounts, every day. Every state, every food rule, swaps for today, plates for the other adults at home, the message to the kitchen and your map.','हर दिन की चार थालियाँ, अनुमानित मात्रा के साथ। हर राज्य, हर नियम, आज के बदलाव, घर के बाकी बड़ों की थालियाँ, रसोई का संदेश और आपका नक्शा।'),'₹0'];
  var c=PAY.on===false?[free,[L('The week pack','हफ़्ते का पैक'),L('These seven days and the next seven at once, with one grocery list and a page to print. Paid once.','ये सात दिन और अगले सात एक साथ, एक किराने की लिस्ट और प्रिंट के लिए एक पेज। एक बार भुगतान।'),'₹99']]
    :[free,[L('Plus, for one','Plus, एक के लिए'),L('Every day at once, swaps on any day, one grocery list and a page to print. '+rs(P.me_m.r)+' by the month, '+rs(P.me_ever.r)+' once.','सारे दिन एक साथ, किसी भी दिन बदलाव, एक किराने की लिस्ट और प्रिंट। महीने का '+rs(P.me_m.r)+', या एक बार '+rs(P.me_ever.r)+'।'),mo('me_y'),L('a month, '+rs(P.me_y.r)+' for the year','महीना, साल का '+rs(P.me_y.r))],
      [L('Plus, for the family','Plus, परिवार के लिए'),L('Up to six adults: everybody\'s own plate from one pot, and one list for the house. '+rs(P.home_m.r)+' by the month, '+rs(P.home_ever.r)+' once.','छह बड़े लोग तक: एक ही खाने से सबकी अपनी थाली, और पूरे घर की एक लिस्ट। महीने का '+rs(P.home_m.r)+', या एक बार '+rs(P.home_ever.r)+'।'),mo('home_y'),L('a month, '+rs(P.home_y.r)+' for the year','महीना, साल का '+rs(P.home_y.r))]];
  h.innerHTML=c.map(function(x){return '<div class="card price"><h3>'+esc(x[0])+'</h3><p class="big"><b>'+x[2]+'</b>'+(x[3]?' <span>'+esc(x[3])+'</span>':'')+'</p><p>'+esc(x[1])+'</p></div>';}).join('');
  h.classList.toggle('two',c.length<3);document.documentElement.classList.toggle('oldpay',PAY.on===false);
}

/* ---------- talking to the server ----------
   POST JSON to the Worker. Resolves with the parsed body plus _status; rejects only on a network failure or a
   15-second timeout. */
function payApi(path,body){
  var ctl=window.AbortController?new AbortController():null,tm=null;
  if(ctl)tm=setTimeout(function(){ctl.abort();},15000);
  return fetch(PAY_API+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{}),cache:'no-store',signal:ctl?ctl.signal:undefined})
    .then(function(r){return r.json().catch(function(){return {};}).then(function(d){if(tm)clearTimeout(tm);d=d&&typeof d==='object'?d:{};d._status=r.status;return d;});},
          function(e){if(tm)clearTimeout(tm);throw e;});
}
/* the offer lives on the Week tab; somebody without a plan yet sees the same message on the first page */
function payMsg(html,kind){['payStatus','topNote'].forEach(function(id){var s=$(id);if(!s)return;if(!html||(id==='topNote'&&lastPlan)){s.hidden=true;s.innerHTML='';return;}s.className='paystatus'+(kind?' '+kind:'');s.innerHTML=html;s.hidden=false;});}
function payBusy(on,label){var b=$('payBtn');if(!b)return;b.disabled=!!on;b.setAttribute('aria-busy',on?'true':'false');b.textContent=on?(label||L('Opening secure checkout…','सुरक्षित पेमेंट खुल रहा है…')):payLabel();}
var SWITCHING=L('Payments are being switched on right now. Please try again in a few minutes.','पेमेंट अभी चालू किया जा रहा है। कुछ मिनट बाद कोशिश कीजिए।');
/* Razorpay can show a payment as failed and still hear a yes from the bank for up to three days (late authorisation), so
   the page never says that no money moved. It says what Razorpay shows now, and checks before anybody pays twice. */
var KEEP_MS=72*36e5;
function checkBtn(){return L(' If money has left your account, do not pay again: ',' अगर पैसे कट गए हैं तो दोबारा भुगतान मत कीजिए: ')+'<button type="button" class="link" data-check="1">'+L('check my payment','मेरा पेमेंट देखें')+'</button>';}
function failText(er){
  er=er||{};
  if(er.reason==='payment_timed_out')return L('Razorpay did not get a yes from your UPI app in time.','Razorpay को आपके UPI ऐप से समय पर मंज़ूरी नहीं मिली।')+checkBtn();
  if(er.reason==='payment_cancelled')return L('Razorpay shows this payment as cancelled.','Razorpay में यह पेमेंट रद्द दिख रहा है।')+checkBtn();
  return L('Razorpay shows that this payment did not go through. ','Razorpay में यह पेमेंट पूरा नहीं दिख रहा। ')+(er.description?esc(String(er.description).slice(0,160)):'')+checkBtn();
}
['payStatus','topNote'].forEach(function(id){$(id).addEventListener('click',function(e){if(e.target.dataset&&e.target.dataset.check)checkPending();});});

/* Razorpay's checkout script is fetched early, when the offer scrolls into view or the finger lands on the
   button, so checkout opens without a wait. */
var rzpLoading=null;
/* fetched early, and only where its window will be used: the ₹99 pack is paid on Razorpay's own page */
function warmRzp(){if(PAY.on!==false||SELL||TRYING)loadRzp().catch(function(){});}
function loadRzp(){
  if(window.Razorpay)return Promise.resolve();
  if(rzpLoading)return rzpLoading;
  rzpLoading=new Promise(function(res,rej){
    var s=document.createElement('script');s.src=RZP_JS;s.async=true;
    s.onload=function(){window.Razorpay?res():(rzpLoading=null,rej(new Error('checkout unavailable')));};
    s.onerror=function(){rzpLoading=null;s.remove();rej(new Error('checkout unavailable'));};
    document.head.appendChild(s);
  });
  return rzpLoading;
}

var checkoutOpen=false;
/* before a second payment, the one started earlier is looked up: it may have come through, or still be waiting */
function lastPayment(then){
  var pd=readPending();if(!pd||Date.now()-(+pd.at||0)>KEEP_MS){then();return;}
  payBusy(true,L('Checking your last payment…','पिछला पेमेंट देख रहे हैं…'));
  payApi('/pay/status',{order_id:pd.id}).then(function(d){
    if(d.paid&&(d.token||d.gift)){granted(d,'recovery');return;}
    if(d.state==='created'){payBusy(false);payMsg(L('Your last payment is still waiting for a yes in your UPI app. Approve it there, or wait a few minutes before you pay again.','आपका पिछला पेमेंट अभी UPI ऐप में मंज़ूरी का इंतज़ार कर रहा है। वहीं मंज़ूर कीजिए, या कुछ मिनट रुककर ही दोबारा भुगतान कीजिए।'),'warn');return;}
    if(d._status>=500||d._status===429)throw d;
    then();
  }).catch(function(){payBusy(false);payMsg(L('We could not check your last payment just now, so checkout stays closed. Please try again in a minute.','पिछला पेमेंट अभी जाँच नहीं पाए, इसलिए पेमेंट नहीं खोला। एक मिनट बाद फिर कोशिश कीजिए।'),'warn');});
}
function toOldPage(){
  logEv('checkout_opened',{via:'payment_page'});
  payMsg(L("Taking you to Razorpay's secure payment page…",'Razorpay के सुरक्षित पेज पर ले जा रहे हैं…'),'ok');
  setTimeout(function(){location.href=OLD_PAY_PAGE;},150);
}
function startCheckout(){if(PAY.on===false)openPay();else lastPayment(openPay);}
function openPay(){
  var k=planKey(),old=PAY.on===false;logEv('premium_click',{hasPlan:!!lastPlan,region:lastPlan?regionOf(lastPlan):null,plan:PAY.on===false?'old':k});
  if(isPremium()&&!gifting&&!(who==='home'&&plusPeople()<2)){renderPremium();return;}
  payMsg('');
  if(old&&!SELL&&!TRYING){toOldPage();return;} /* only the ₹99 pack is sold: straight to its page, whatever the server is able to do by now */
  payBusy(true);
  Promise.all([payApi('/pay/order',{plan:k}),loadRzp()]).then(function(r){
    var o=r[0];
    if(!(o.order_id||o.subscription_id)||!o.key_id)throw o;
    if(old)throw {error:'now_open'}; /* the page still showed the week pack, but the plans have opened: show them, charge nothing */
    /* the server decides the price; if this page is older than a price change, say so instead of charging it */
    if(o.amount!==PLANS[k].r*100||o.plan!==k)throw {error:'old_page'};
    addPending(o.subscription_id||o.order_id);
    openCheckout(o,k);
  }).catch(function(e){
    payBusy(false);
    var why=(e&&e.error)||(e&&e.message)||'network';
    if(why==='now_open'){healthAsk=null;PAY={on:true,renew:false};payHealth();renderPrices();renderOffer();payMsg(L('The new plans have just opened. Choose the one you want. Checkout was not opened, so no payment was asked for.','नए प्लान अभी खुले हैं। जो चाहिए उसे चुनिए। पेमेंट खोला नहीं गया, इसलिए कोई भुगतान नहीं माँगा गया।'),'ok');return;}
    if(why==='payments_not_configured'&&!payKnownOn()){
      if(PAY.on!==false){PAY={on:false,renew:false};save('dietai_pay_state',PAY);renderOffer();renderPrices();payMsg(L('The plans are not open. There is the week pack, paid once.','प्लान अभी खुले नहीं हैं। हफ़्ते का पैक है, एक बार भुगतान।'),'warn');return;}
      toOldPage();return;
    }
    logEv('checkout_error',{why:String(why).slice(0,40)});
    payMsg(why==='payments_not_configured'?SWITCHING
      :why==='old_page'?L('The price has changed since this page was opened. Please reload it. Checkout was not opened, so no payment was asked for.','यह पेज खुलने के बाद दाम बदल गया है। पेज फिर से खोलिए। पेमेंट खोला नहीं गया, इसलिए कोई भुगतान नहीं माँगा गया।')
      :L("We couldn't open the secure checkout, so no payment was asked for. Check your internet and tap the button again.",'सुरक्षित पेमेंट नहीं खुला, इसलिए कोई भुगतान नहीं माँगा गया। इंटरनेट देखकर फिर बटन दबाइए।'),'err');
  });
}
function openCheckout(o,k){
  var settled=false,l=planLine(k),opt={
    key:o.key_id,name:'Diet AI',description:'Plus: '+l.b+((PLANS[k]||{}).home&&!gifting?L(', family',', परिवार'):''),image:'https://dietai.in/app-192.png',
    notes:{product:'dietai'},theme:{color:'#0B6B3A'},retry:{enabled:true,max_count:4},
    /* ask before closing: a stray tap while waiting for the UPI app used to lose the sale */
    modal:{confirm_close:true,escape:false,backdropclose:false,ondismiss:function(){
      checkoutOpen=false;if(settled)return;payBusy(false);logEv('checkout_closed');
      checkPending({reason:'closed'});
    }},
    handler:function(resp){settled=true;checkoutOpen=false;confirmPayment(o,resp,0);}
  };
  if(o.subscription_id)opt.subscription_id=o.subscription_id;
  else{
    opt.order_id=o.order_id;opt.amount=o.amount;opt.currency=o.currency||'INR';
    /* UPI first: almost every Indian buyer pays by UPI. Cards and netbanking stay below it. */
    opt.config={display:{blocks:{upi:{name:'Pay with any UPI app',instruments:[{method:'upi'}]}},sequence:['block.upi'],preferences:{show_default_blocks:true}}};
  }
  var rz=new Razorpay(opt);
  rz.on('payment.failed',function(r){
    var er=(r&&r.error)||{};
    logEv('payment_failed',{reason:String(er.reason||'').slice(0,40),step:String(er.step||'').slice(0,30),source:String(er.source||'').slice(0,20)});
    payMsg(failText(er),'err');
  });
  logEv('checkout_opened',{plan:k});
  checkoutOpen=true;payBusy(false);
  rz.open();
}
function confirmPayment(o,resp,attempt){
  payBusy(true,L('Confirming your payment…','पेमेंट की पुष्टि हो रही है…'));
  payMsg(L('Razorpay has answered. Confirming the payment…','Razorpay का जवाब आ गया। पेमेंट की पुष्टि हो रही है…'),'ok');
  payApi('/pay/verify',{order_id:o.order_id,subscription_id:o.subscription_id,payment_id:resp.razorpay_payment_id,signature:resp.razorpay_signature}).then(function(d){
    if(d.ok&&(d.token||d.gift)){granted(d,'checkout');return;}
    if(d._status>=500&&attempt<3){setTimeout(function(){confirmPayment(o,resp,attempt+1);},1500*(attempt+1));return;}
    payBusy(false);
    checkPending({reason:'verify_failed',paymentId:resp.razorpay_payment_id});
  },function(){
    if(attempt<3){setTimeout(function(){confirmPayment(o,resp,attempt+1);},1500*(attempt+1));return;}
    payBusy(false);
    payMsg(L("Razorpay says you have paid, but we couldn't confirm it yet. Do not pay again. Keep this payment ID: <b>",'Razorpay के अनुसार भुगतान हो गया है, पर हम अभी पुष्टि नहीं कर पाए। दोबारा भुगतान मत कीजिए। यह Payment ID संभालकर रखिए: <b>')+esc(resp.razorpay_payment_id)+L('</b>. Reload the page in a minute, or enter it under "Already paid?" below.','</b>। एक मिनट बाद पेज फिर खोलिए, या नीचे "पहले भुगतान किया है?" में यह ID डालिए।'),'err');
  });
}
/* what a finished payment brings: Plus on this phone, or a gift to pass on */
function granted(d,via){if(d.gift)giftReady(d);else unlockNow(d,via);}
function unlockNow(d,via){
  var first=!isPremium(),paid=via==='checkout'||via==='recovery',prev=readUnlock();
  saveUnlock(d);var u=readUnlock()||{},trial=paid&&u.renews&&u.next&&PLANS[u.plan]&&PLANS[u.plan].free&&u.next*1000-Date.now()<9*864e5;
  if(paid){try{if(first&&window.dietaiLogOnce)window.dietaiLogOnce('premium_unlocked',{via:via,plan:u.plan});}catch(e){}}
  else logEv('restore_used',{via:via,plan:u.plan});
  /* moving up to the family plan: the earlier one is told not to renew, so nobody pays twice */
  if(paid&&prev&&prev.renews&&prev.ref!==u.ref)payApi('/pay/cancel',{token:prev.t}).catch(function(){});
  payMsg('');payBusy(false);forceOffer=false;
  if(!lastPlan){ /* bought, given or restored on a phone that has no plan yet: ask for one, then open the week */
    afterPlan='week';openSetup({keep:1});
    toast(via==='gift'?L('Your gift is open. Six quick questions and your week is ready.','आपका तोहफ़ा खुल गया। छह छोटे सवाल, और आपका हफ़्ता तैयार।'):paid?L('Payment confirmed. Six quick questions and your week opens.','पेमेंट हो गया। छह छोटे सवाल, और आपका हफ़्ता खुल जाएगा।'):L('Purchase restored. Six quick questions and your week opens.','आपका पैक वापस आ गया। छह छोटे सवाल, और हफ़्ता खुल जाएगा।'));
    return;
  }
  renderPremium();renderFamToday();renderTomorrow();renderMsg();accountTouch();
  toast(via==='gift'?L('Your gift is open. Your week is ready.','आपका तोहफ़ा खुल गया। हफ़्ता तैयार है।'):trial?L('Your free days have started. Your week is open.','आपके मुफ़्त दिन शुरू हो गए। हफ़्ता खुल गया।'):paid?L('Payment confirmed. Your week is open.','पेमेंट हो गया। आपका हफ़्ता खुल गया।'):L('Purchase restored. Your week is open.','आपका पैक वापस आ गया। हफ़्ता खुल गया।'));
  openTab('week');
}
var afterPlan=null;

/* Ask the Worker whether the saved order got paid. Used after checkout closes, after a failed confirmation, and on
   every page load while an order is pending: the case where the UPI app took over the phone and the browser
   dropped this tab. */
var pendingPoll=null;
function checkPending(opt){
  opt=opt||{};
  var pd=readPending();if(!pd)return;
  var age=Date.now()-(+pd.at||0);
  if(age>KEEP_MS){clearPending();return;}
  if(!opt.quiet)payMsg(L('Checking your payment…','पेमेंट देख रहे हैं…'),'ok');
  payApi('/pay/status',{order_id:pd.id}).then(function(d){
    if(d.paid&&(d.token||d.gift)){granted(d,'recovery');return;}
    var tries=opt.tries||0;
    if(d.state==='created'&&age<15*60e3&&tries<24){
      /* a UPI request is out and not answered yet: keep checking for about two minutes */
      payMsg(L('Waiting for your UPI app to confirm. Keep this page open. If you already approved it, this updates by itself.','UPI ऐप की पुष्टि का इंतज़ार है। यह पेज खुला रखिए। मंज़ूरी दे चुके हैं तो यह अपने आप बदल जाएगा।'),'ok');
      clearTimeout(pendingPoll);
      pendingPoll=setTimeout(function(){checkPending({quiet:true,tries:tries+1,reason:opt.reason});},5000);
      return;
    }
    if(d.state==='failed'){if(!opt.quiet)payMsg(failText({reason:d.reason,description:d.description}),'err');return;} /* the order is kept: the bank can still say yes */
    if(d._status===503){if(!opt.quiet)payMsg(SWITCHING,'warn');return;}
    if(d._status>=400&&d._status!==404){if(!opt.quiet)payMsg(L('We couldn\'t check your payment just now. If money left your account, reload in a minute or use "Already paid?" with the payment ID from Razorpay\'s SMS or email.','अभी पेमेंट की जाँच नहीं हो पाई। पैसे कट गए हैं तो एक मिनट बाद पेज फिर खोलिए, या Razorpay के SMS या ईमेल की Payment ID "पहले भुगतान किया है?" में डालिए।'),'warn');return;}
    if(opt.reason==='verify_failed'){
      payMsg(L("We couldn't confirm that payment yet. Do not pay again before you have checked it: enter the payment ID <b>",'उस पेमेंट की पुष्टि अभी नहीं हुई। जाँचने से पहले दोबारा भुगतान मत कीजिए: यह Payment ID <b>')+esc(opt.paymentId||'')+L('</b> under "Already paid?" below, or reload in a minute.','</b> नीचे "पहले भुगतान किया है?" में डालिए, या एक मिनट बाद पेज फिर खोलिए।'),'err');
      return;
    }
    if(!opt.quiet)payMsg(L('Checkout is closed, and Razorpay shows no payment on it.','पेमेंट बंद है, और Razorpay में उस पर कोई भुगतान नहीं दिख रहा।')+checkBtn(),'');
  },function(){
    if(!opt.quiet)payMsg(L("We couldn't reach our server to check your payment. It will check again when you come back to this page.",'पेमेंट देखने के लिए सर्वर तक नहीं पहुँच पाए। आप इस पेज पर लौटेंगे तो फिर जाँच होगी।'),'warn');
  });
}

var MANY=L('This plan is already open on as many phones as it covers. If it is yours, email us with the payment ID.','यह प्लान उतने फ़ोन पर खुल चुका है जितने इसमें आते हैं। अगर यह आपका है, तो Payment ID के साथ हमें ईमेल कीजिए।');
/* Open Plus on a new phone: with the link from the first one, or with the payment ID and the phone number or email that was
   typed at Razorpay. The ID alone is on a receipt that can be forwarded, so it is not proof of who paid. */
function restoreById(){
  var inp=$('restoreId'),v=(inp.value||'').trim(),by=($('restoreWho').value||'').trim();
  inp.removeAttribute('aria-invalid');$('restoreWho').removeAttribute('aria-invalid');
  if(!REF_FMT.test(v)){markField('restoreId',L("That doesn't look like a payment ID. It starts with pay_ and is in your Razorpay receipt.",'यह Payment ID जैसा नहीं लगता। यह pay_ से शुरू होता है और Razorpay की रसीद में है।'));return;}
  if(!/@/.test(by)&&by.replace(/\D/g,'').length<10){markField('restoreWho',L('Type the phone number or the email you paid with.','वह फ़ोन नंबर या ईमेल लिखिए जिससे भुगतान किया था।'));return;}
  var b=$('restoreBtn');b.disabled=true;b.textContent=L('Checking…','देख रहे हैं…');
  payApi('/pay/restore',{payment_id:v,who:by}).then(function(d){
    b.disabled=false;b.textContent=L('Restore','वापस लाएँ');
    if(d.ok&&(d.token||d.gift)){granted(d,'payment_id');return;}
    payMsg(d.error==='refunded'?L("That payment was refunded, so it can't open Plus.",'वह पेमेंट वापस हो चुका है, इसलिए उससे Plus नहीं खुलेगा।')
      :d.error==='too_many_phones'?MANY
      :d.error==='not_yours'?L('That phone number or email is not the one Razorpay has for this payment. Check the receipt and try again.','यह फ़ोन नंबर या ईमेल वह नहीं है जो इस पेमेंट के लिए Razorpay के पास है। रसीद देखकर फिर कोशिश कीजिए।')
      :d.error==='write_us'?L('Razorpay has no phone number or email for this payment, so we can\'t tell whose it is. Write to us with the receipt.','इस पेमेंट के लिए Razorpay के पास कोई फ़ोन नंबर या ईमेल नहीं है, इसलिए पता नहीं चलता कि यह किसका है। रसीद के साथ हमें लिखिए।')
      :d.error==='ended'?L('That plan ended on ','वह प्लान ख़त्म हुआ: ')+day(d.until)+L('. Choose a new one above.','। ऊपर से नया चुनिए।')
      :d.error==='not_paid'?L('Razorpay shows this payment as "','Razorpay में यह पेमेंट "')+esc(d.status||'pending')+L('", not as paid. If money has left your account, check again later or write to us before you pay again.','" दिख रहा है, पूरा नहीं। पैसे कट गए हैं तो दोबारा भुगतान से पहले थोड़ी देर बाद फिर देखिए या हमें लिखिए।')
      :d.error==='payments_not_configured'?SWITCHING
      :d.error==='too_many_requests'?L('Too many tries. Please wait and try again later.','बहुत बार कोशिश हो गई। थोड़ी देर बाद फिर कीजिए।')
      :L("We couldn't find a Diet AI payment with that ID. Check it against your Razorpay email or SMS.",'इस ID से कोई Diet AI पेमेंट नहीं मिला। Razorpay के ईमेल या SMS से मिलाकर देखिए।'),'err');
  },function(){b.disabled=false;b.textContent=L('Restore','वापस लाएँ');payMsg(L("Couldn't reach our server. Check your connection and try again.",'सर्वर तक नहीं पहुँच पाए। इंटरनेट देखकर फिर कोशिश कीजिए।'),'err');});
}
/* the same unlock on another phone: your own, or for a family plan anybody's at home */
function copyRestore(){
  var u=readUnlock();if(!u&&!legacyUnlocked())return;
  var url=u?'https://dietai.in'+(LANG==='hi'?'/hi/':'/')+'?restore='+encodeURIComponent(u.t):'https://dietai.in/?premium=unlocked';logEv('restore_copied');
  handOver(plusPeople()>1?L('Diet AI Plus for our family. Open this on your phone: ','हमारे परिवार का Diet AI Plus। इसे अपने फ़ोन पर खोलें: '):u?L('My Diet AI Plus. Open this on my other phone: ','मेरा Diet AI Plus। इसे मेरे दूसरे फ़ोन पर खोलें: '):L('My Diet AI week pack. Open this on my other phone: ','मेरा Diet AI का हफ़्ते वाला पैक। इसे मेरे दूसरे फ़ोन पर खोलें: '),url);
}
/* Re-confirm a saved unlock: once a week, and for a plan that renews from three days before its date. A payment that was
   refunded, a code its owner has closed, or one the server did not make locks Plus again. Offline: keep the unlock. */
function recheckUnlock(){
  var u=readUnlock();if(!u)return;var sub=u.ref.slice(0,4)==='sub_',late=sub&&u.until*1000-Date.now()<3*864e5&&Date.now()-(+u.v||0)>6*3600e3;
  if(!late&&Date.now()-(+u.v||0)<RECHECK_MS)return;if(!sub&&u.until&&u.until*1000<Date.now())return;
  payApi('/pay/check',{token:u.t}).then(function(d){
    if(d.ok){var was=isPremium();saveUnlock(d.token?d:{token:u.t});if(!was&&isPremium())renderAll();return;}
    if(d._status!==200||d.error==='ended')return;
    dropUnlock();if(lastPlan){renderPremium();renderMe();}
    toast(d.error==='refunded'?L('That payment was refunded, so Plus has closed. Today\'s plate stays free.','वह पेमेंट वापस हो चुका है, इसलिए Plus बंद हो गया। आज की थाली मुफ़्त रहेगी।')
      :d.error==='closed'?L('Plus was closed on this phone by the person who bought it.','जिसने Plus ख़रीदा था, उसने इस फ़ोन पर इसे बंद कर दिया है।')
      :L('We couldn\'t confirm this purchase. If it is yours, open it again under "Already paid?".','इस ख़रीद की पुष्टि नहीं हो पाई। अगर यह आपकी है, तो "पहले भुगतान किया है?" से फिर खोलिए।'));
  },function(){});
}

/* ---------- your plan, in You ---------- */
/* while only the ₹99 pack is sold, it goes by its own name and nothing speaks of plans that cannot be bought */
function packName(){return PAY.on===false&&!plusNow()?L('The ₹99 week pack','₹99 का हफ़्ते वाला पैक'):'Diet AI Plus';}
var gifts=load('dietai_gifts',[]);if(!Array.isArray(gifts))gifts=[];
function renderPlusCard(){
  var box=$('mePlus'),u=plusNow(),old=readUnlock(),P=u&&PLANS[u.plan],h='',g=gifts.map(function(x,i){return '<button type="button" class="link" data-gift="'+i+'">'+L('Send your gift link again','तोहफ़े का लिंक फिर भेजें')+'</button>';}).join('');
  box.className='card plus';
  if(isPremium()){
    var end=u&&u.until?day(u.until-(u.renews?2*86400:0)):'',say=!u||!u.until?L('Open for as long as Diet AI runs. Nothing renews.','जब तक Diet AI चलता है, खुला रहेगा। अपने आप कुछ नहीं कटता।')
      :u.renews?L(rs(P.r)+(P.every==='yearly'?' a year':' a month')+', next on '+(u.next?day(u.next):end)+'. Your bank tells you a day before.',rs(P.r)+(P.every==='yearly'?' साल':' महीना')+', अगला भुगतान '+(u.next?day(u.next):end)+' को। एक दिन पहले बैंक बताएगा।')
      :L('Open until '+end+'. It ends by itself.',end+' तक खुला है। अपने आप ख़त्म होगा।');
    h='<h3>'+(plusPeople()>1?L('Diet AI Plus, for the family','Diet AI Plus, परिवार के लिए'):packName())+'</h3><p class="small">'+esc(say)+'</p><div class="acts2"><button type="button" class="link" id="copyRestoreBtn">'+(plusPeople()>1?L('Open it on the family\'s phones','घर के बाकी फ़ोन पर खोलें'):L('Open it on my other phone','मेरे दूसरे फ़ोन पर खोलें'))+'</button>'+(u&&PAY.on!==false?'<button type="button" class="link" id="resetBtn">'+L('Close it on every other phone','बाकी सब फ़ोन पर बंद करें')+'</button>':'')+(u&&u.renews?'<button type="button" class="link" id="stopBtn">'+L('Stop the renewal','रिन्यू होना रोकें')+'</button>':'')+
      (plusPeople()<2&&PAY.on!==false?'<button type="button" class="link" data-fam="buy">'+L('See the family plan','परिवार का प्लान देखें')+'</button>':'')+(PAY.on!==false?'<button type="button" class="link" data-give="1">'+L('Give Plus to somebody','किसी को Plus तोहफ़े में दें')+'</button>':'')+g+'</div>'+(u?'<p class="small">'+L('Whoever has that link can open Plus, so send it only to your own people. Payment ID: ','जिसके पास वह लिंक है, वह Plus खोल सकता है, इसलिए सिर्फ़ अपनों को भेजिए। Payment ID: ')+esc(u.ref)+'</p>':'');
  }else h='<h3>'+packName()+'</h3><p class="small">'+esc(old&&old.until?L('Your plan ended on '+day(old.until)+'. Today\'s plate stays free, and your kitchens and plates are all here.','आपका प्लान '+day(old.until)+' को ख़त्म हुआ। आज की थाली मुफ़्त रहेगी, और आपकी रसोइयाँ और थालियाँ यहीं हैं।'):plansOpen()?L('Every day at once, one grocery list, and everybody\'s own plate.','सारे दिन एक साथ, एक किराने की लिस्ट, और सबकी अपनी थाली।'):L('Every day at once, with one grocery list.','सारे दिन एक साथ, और एक किराने की लिस्ट।'))+'</p><button type="button" class="btn wide" data-plans="1">'+(plansOpen()?L('See the plans','प्लान देखें'):L('See the week pack','हफ़्ते का पैक देखें'))+'</button>'+(PAY.on!==false?'<button type="button" class="link" data-give="1">'+L('Give Plus to somebody','किसी को Plus तोहफ़े में दें')+'</button>':'')+g;
  box.innerHTML=h;
}
$('mePlus').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  if(b.id==='copyRestoreBtn')copyRestore();
  else if(b.id==='stopBtn')stopRenewal(b);
  else if(b.id==='resetBtn')closeElsewhere(b);
  else if(b.dataset.gift)sendGift(gifts[+b.dataset.gift]);
  else if(b.dataset.give)openGift();
  else if(b.dataset.fam)openFamilyPlan();
  else if(b.dataset.plans){tabTo('week');showOffer();}
});
/* somebody who already has Plus can still buy the family plan or a gift: the offer comes back for that */
var forceOffer=false;
function openGift(){gifting=true;forceOffer=true;tabTo('week');renderOffer();showOffer();}
function openFamilyPlan(){gifting=false;who='home';forceOffer=true;tabTo('week');renderOffer();showOffer();}
function stopRenewal(b){
  var u=readUnlock();if(!u)return;
  if(!confirm(L('Stop the renewal? Plus stays open for the time already paid.','रिन्यू होना रोकें? जितने समय के पैसे दिए हैं, Plus उतने दिन खुला रहेगा।')))return;
  b.disabled=true;b.textContent=L('Stopping…','रोक रहे हैं…');
  payApi('/pay/cancel',{token:u.t}).then(function(d){
    if(!d.ok||!d.stopped)throw d; /* only after Razorpay has taken the stop */
    save(UNLOCK_KEY,{t:d.token||u.t,v:Date.now(),r:false,n:null});renderPlusCard();
    payMsg(L('Razorpay has taken the stop','Razorpay ने रोक दर्ज कर ली है')+(d.until?L('. Plus stays open to '+day(d.until)+' and does not renew.','। Plus '+day(d.until)+' तक खुला रहेगा और रिन्यू नहीं होगा।'):'.')+L(' If a payment that was already on its way still arrives, write to us and it goes back.',' अगर पहले से चल रहा कोई भुगतान फिर भी आ जाए, तो हमें लिखिए, वह वापस होगा।'),'ok');
    toast(L('The renewal is stopped.','रिन्यू होना रुक गया।'));
  }).catch(function(){renderPlusCard();toast(L("The stop has not gone through. Try again, or stop it in your UPI app under Autopay.",'रोक अभी दर्ज नहीं हुई। फिर कोशिश कीजिए, या अपने UPI ऐप में Autopay से रोकिए।'));});
}
/* a lost phone, or a link that went to the wrong person: a new code for this phone, and every older one stops working */
function closeElsewhere(b){
  var u=readUnlock();if(!u||!confirm(L('Close Plus on every other phone? Links you sent before stop working too.','Plus बाकी सब फ़ोन पर बंद करें? पहले भेजे लिंक भी काम नहीं करेंगे।')))return;b.disabled=true;
  payApi('/pay/reset',{token:u.t}).then(function(d){if(!d.ok||!d.token)throw d;saveUnlock(d);renderPlusCard();toast(L('Done. The other phones lose Plus within a week, and old links open nothing.','हो गया। बाकी फ़ोन पर Plus एक हफ़्ते के अंदर बंद हो जाएगा, और पुराने लिंक से कुछ नहीं खुलेगा।'));})
    .catch(function(){b.disabled=false;toast(L("That didn't work. Try again in a minute.",'यह नहीं हो पाया। एक मिनट बाद फिर कीजिए।'));});
}

/* ---------- gifts ---------- */
function giftReady(d){
  payBusy(false);clearPending();gifts.push({c:d.gift,p:d.plan,at:Date.now()});save('dietai_gifts',gifts);logEv('gift_sent',{plan:d.plan});
  gifting=false;forceOffer=isPremium()?false:forceOffer;if(lastPlan){renderPremium();renderPlusCard();}
  payMsg('<b>'+L('Your gift is ready.','आपका तोहफ़ा तैयार है।')+'</b> '+L('Send the link. Their year starts on the day they open it. You can also find it under You.','लिंक भेजिए। उनका साल उसी दिन शुरू होगा जिस दिन वे खोलेंगे। यह "आप" में भी मिलेगा।')+' <button type="button" class="link" id="giftSend">'+L('Send the gift','तोहफ़ा भेजें')+'</button>','ok');
  $('giftSend').onclick=function(){sendGift(gifts[gifts.length-1]);};
  toast(L('Your gift is ready to send.','तोहफ़ा भेजने के लिए तैयार है।'));if(isPremium())openTab('me');
}
function sendGift(g){if(!g)return;handOver(L('A gift for you: a year of Diet AI Plus, home food worked out for your own kitchen. Open it here: ','आपके लिए एक तोहफ़ा: Diet AI Plus का एक साल, आपकी अपनी रसोई के हिसाब से। यहाँ खोलें: '),'https://dietai.in'+(LANG==='hi'?'/hi/':'/')+'?gift='+encodeURIComponent(g.c));}
function openGiftLink(code){
  payMsg(L('Opening your gift…','आपका तोहफ़ा खुल रहा है…'),'ok');
  payApi('/pay/gift',{code:code}).then(function(d){
    if(d.ok&&d.token){unlockNow(d,'gift');return;}
    payMsg(d.error==='already_opened'?L('This gift has been opened on five phones already.','यह तोहफ़ा पाँच फ़ोन पर खुल चुका है।'):d.error==='refunded'?L('This gift was refunded, so it no longer opens.','यह तोहफ़ा वापस कर दिया गया था, इसलिए अब नहीं खुलता।'):d.error==='ended'?L('The year in this gift is over.','इस तोहफ़े का साल पूरा हो गया है।'):d._status>=500?L("We couldn't open it just now. Try the link again in a few minutes.",'अभी नहीं खुल पाया। कुछ मिनट बाद लिंक फिर खोलिए।'):L("That gift link isn't complete. Ask for it again and open the whole link.",'यह लिंक पूरा नहीं है। फिर से मँगवाइए और पूरा लिंक खोलिए।'),'err');
  },function(){payMsg(L("Couldn't reach our server. Open the gift again when you're online.",'सर्वर तक नहीं पहुँच पाए। इंटरनेट आने पर तोहफ़ा फिर खोलिए।'),'warn');});
}

/* Links that arrive with a query: ?restore=<token> (a customer's own restore link), ?gift=<code>, and the retired
   ?premium=unlocked (old payment-page redirect, old restore links, people who found the trick). All are removed
   from the address bar. */
(function(){
  var q;try{q=new URLSearchParams(location.search);}catch(e){return;}
  var t=q.get('restore'),g=q.get('gift'),legacy=q.get('premium')==='unlocked';
  if(t!==null||g!==null||legacy){
    q.delete('restore');q.delete('gift');q.delete('premium');
    var rest=q.toString();
    try{if(history.replaceState)history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash);}catch(e){}
  }
  if(g&&/^g1\.pay_[A-Za-z0-9]{6,40}\.gift_[a-z]{2,6}\.[a-f0-9]{64}$/.test(g))setTimeout(function(){openGiftLink(g);},0);
  if(t&&TOKEN_FMT.test(t)&&!isPremium()){
    var ref=tokenBits(t).ref;
    payMsg(L('Restoring your purchase…','आपका पैक वापस ला रहे हैं…'),'ok');
    payApi('/pay/check',{token:t,new_phone:true}).then(function(d){
      if(d.ok){unlockNow(d.token?d:{token:t},'link');return;}
      if(d.error==='too_many_phones'){payMsg(MANY,'err');return;}
      if(d.error==='ended'){payMsg(L('That plan ended on ','वह प्लान ख़त्म हुआ: ')+day(d.until)+L('. You can choose a new one on the Week tab.','। हफ़्ता टैब में नया चुन सकते हैं।'),'warn');return;}
      if(d._status===200){
        payApi('/pay/restore',{payment_id:ref}).then(function(r){
          if(r.ok&&r.token)unlockNow(r,'link');
          else payMsg(L("That restore link didn't check out. If you paid, enter your payment ID under \"Already paid?\" on the Week tab.",'यह रिस्टोर लिंक सही नहीं निकला। भुगतान किया है तो हफ़्ता टैब में "पहले भुगतान किया है?" में Payment ID डालिए।'),'err');
        },function(){payMsg(L("Couldn't reach our server. Open your restore link again when you're online.",'सर्वर तक नहीं पहुँच पाए। इंटरनेट आने पर रिस्टोर लिंक फिर खोलिए।'),'warn');});
        return;
      }
      payMsg(L("Couldn't restore right now. Please open your restore link again in a few minutes.",'अभी वापस नहीं ला पाए। कुछ मिनट बाद रिस्टोर लिंक फिर खोलिए।'),'warn');
    },function(){payMsg(L("Couldn't reach our server. Open your restore link again when you're online.",'सर्वर तक नहीं पहुँच पाए। इंटरनेट आने पर रिस्टोर लिंक फिर खोलिए।'),'warn');});
  }
  if(legacy&&!isPremium()){
    payHealth().then(function(on){
      if(on===true){
        logEv('legacy_unlock_link');
        var rb=$('restoreBox');if(rb)rb.open=true;
        payMsg(L('That old unlock link no longer works on its own. If you paid, open the Week tab, tap "Already paid?" and enter the payment ID from your Razorpay receipt. Your pack comes straight back.','वह पुराना लिंक अब अपने आप काम नहीं करता। भुगतान किया है तो हफ़्ता टैब में "पहले भुगतान किया है?" दबाकर Razorpay रसीद की Payment ID डालिए। पैक तुरंत वापस आ जाएगा।'),'warn');
        return;
      }
      try{localStorage.setItem(LEGACY_KEY,'1');}catch(e){}
      try{if(window.dietaiLogOnce)window.dietaiLogOnce('premium_unlocked',{via:'payment_page'});}catch(e){}
      payMsg('');payBusy(false);
      if(!lastPlan){afterPlan='week';openSetup({keep:1});toast(L('Your pack is open. Six quick questions and your week is ready.','आपका पैक खुल गया। छह छोटे सवाल, और हफ़्ता तैयार।'));return;}
      renderPremium();toast(L('Your week is open.','आपका हफ़्ता खुल गया।'));openTab('week');
    });
  }
})();

(function(){
  var pay=$('payBtn');
  pay.addEventListener('click',startCheckout);
  ['pointerenter','touchstart','focus'].forEach(function(ev){pay.addEventListener(ev,function(){warmRzp();},{passive:true,once:true});});
  /* premium_seen records whether the offer itself was ever on screen. */
  var offer=$('offer');
  if('IntersectionObserver' in window){
    var seenIO=new IntersectionObserver(function(es){
      if(!es[0].isIntersecting||!lastPlan||isPremium())return;
      try{if(sessionStorage.getItem('dietai_seen'))return;sessionStorage.setItem('dietai_seen','1');}catch(e){}
      seenIO.disconnect();logEv('premium_seen',{region:regionOf(lastPlan)});
    },{threshold:0.35});
    seenIO.observe(offer);
    if(!isPremium()){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();warmRzp();}},{rootMargin:'200px'});io.observe(offer);}
  }
  $('restoreBtn').addEventListener('click',restoreById);
  $('restoreId').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();restoreById();}});
})();
/* Another tab (a restore link, or the same site open twice) unlocking shows up here too. */
var wasPlus=isPremium();
function syncPremium(){
  var on=isPremium();if(on===wasPlus)return;wasPlus=on;
  if(lastPlan){renderAll();if(on)toast(L('Your week is open.','आपका हफ़्ता खुल गया।'));}
}
window.addEventListener('storage',function(e){if(e.key===UNLOCK_KEY&&e.newValue)syncPremium();});
window.addEventListener('focus',syncPremium);
