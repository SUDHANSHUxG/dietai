var PAY_API='https://dietai-events.sudhanshuxg.workers.dev';
var RZP_JS='https://checkout.razorpay.com/v1/checkout.js';
var UNLOCK_KEY='dietai_unlock',PENDING_KEY='dietai_pending_order';
var RECHECK_MS=7*864e5;            /* re-confirm a saved unlock with the server once a week */
var TOKEN_FMT=/^v1\.pay_[A-Za-z0-9]{6,40}\.\d{9,11}\.[a-f0-9]{64}$/;
var PAY_LABEL=L('Get the week for ₹99','₹99 में पूरा हफ़्ता पाएँ');
function readUnlock(){try{var u=JSON.parse(localStorage.getItem(UNLOCK_KEY)||'null');return u&&typeof u.t==='string'&&TOKEN_FMT.test(u.t)?u:null;}catch(e){return null;}}
/* Bridge, until the Razorpay keys are on the Worker: the Worker answers "payments off", so
   the button sends buyers to the old Razorpay payment page (as the site did before this
   update) and its /?premium=unlocked return link still unlocks. The moment /api/health says
   payments are configured, this browser remembers it (PAY_ON_KEY), the old flag stops
   counting and everything below runs the verified flow — no second deploy needed. */
var OLD_PAY_PAGE='https://pages.razorpay.com/dietai-premium';
var LEGACY_KEY='dietai_premium',PAY_ON_KEY='dietai_pay_on';
function payKnownOn(){try{return localStorage.getItem(PAY_ON_KEY)==='1';}catch(e){return false;}}
function legacyUnlocked(){try{return !payKnownOn()&&localStorage.getItem(LEGACY_KEY)==='1';}catch(e){return false;}}
/* Resolves true (keys are on), false (keys are missing) or null (couldn't tell). */
function payHealth(){
  return fetch(PAY_API+'/api/health',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
    var on=!!(d&&d.payments&&d.payments.configured);
    if(on){try{localStorage.setItem(PAY_ON_KEY,'1');localStorage.removeItem(LEGACY_KEY);}catch(e){}}
    return on;
  }).catch(function(){return payKnownOn()?true:null;});
}
function isPremium(){return !!readUnlock()||legacyUnlocked();}
function unlockPayId(){var u=readUnlock();return u?u.t.split('.')[1]:null;}
function saveUnlock(token){try{localStorage.setItem(UNLOCK_KEY,JSON.stringify({t:token,v:Date.now()}));localStorage.removeItem(PENDING_KEY);}catch(e){}}
function dropUnlock(){try{localStorage.removeItem(UNLOCK_KEY);}catch(e){}}
function readPending(){try{var p=JSON.parse(localStorage.getItem(PENDING_KEY)||'null');return p&&/^order_[A-Za-z0-9]{6,40}$/.test(p.id)?p:null;}catch(e){return null;}}
function clearPending(){try{localStorage.removeItem(PENDING_KEY);}catch(e){}}
/* The old flag unlocked from the URL alone. It stops counting once the keys are on. */
if(payKnownOn()){try{localStorage.removeItem(LEGACY_KEY);}catch(e){}}

/* POST JSON to the Worker. Resolves with the parsed body plus _status; rejects only on
   a network failure or a 15-second timeout. */
function payApi(path,body){
  var ctl=window.AbortController?new AbortController():null,tm=null;
  if(ctl)tm=setTimeout(function(){ctl.abort();},15000);
  return fetch(PAY_API+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{}),cache:'no-store',signal:ctl?ctl.signal:undefined})
    .then(function(r){return r.json().catch(function(){return {};}).then(function(d){if(tm)clearTimeout(tm);d=d&&typeof d==='object'?d:{};d._status=r.status;return d;});},
          function(e){if(tm)clearTimeout(tm);throw e;});
}
/* the offer lives on the Week tab; somebody without a plan yet sees the same message on the first page */
function payMsg(html,kind){['payStatus','topNote'].forEach(function(id){var s=$(id);if(!s)return;if(!html||(id==='topNote'&&lastPlan)){s.hidden=true;s.innerHTML='';return;}s.className='paystatus'+(kind?' '+kind:'');s.innerHTML=html;s.hidden=false;});}
function payBusy(on,label){var b=$('payBtn');if(!b)return;b.disabled=!!on;b.setAttribute('aria-busy',on?'true':'false');b.textContent=on?(label||L('Opening secure checkout…','सुरक्षित पेमेंट खुल रहा है…')):PAY_LABEL;}
var SWITCHING=L('Payments are being switched on right now. Please try again in a few minutes.','पेमेंट अभी चालू किया जा रहा है। कुछ मिनट बाद कोशिश कीजिए।');
var NO_MONEY=L('<b>No money was taken.</b>','<b>आपके पैसे नहीं कटे।</b>');
function failText(er){
  er=er||{};
  if(er.reason==='payment_timed_out')return L('The payment request timed out before it was approved in your UPI app. ','UPI ऐप में मंज़ूरी से पहले समय ख़त्म हो गया। ')+NO_MONEY+L(' Tap the button again and approve within a few minutes, or pick a different app.',' फिर से बटन दबाइए और कुछ मिनट में मंज़ूर कीजिए, या दूसरा ऐप चुनिए।');
  if(er.reason==='payment_cancelled')return L('The payment was cancelled. ','पेमेंट रद्द हो गया। ')+NO_MONEY+L(' You can try again whenever you like.',' जब चाहें फिर कोशिश कीजिए।');
  var d=er.description?esc(String(er.description).slice(0,160))+' ':'';
  return L("That payment didn't go through. ",'पेमेंट पूरा नहीं हुआ। ')+d+NO_MONEY+L(' Try again, or use another UPI app, card or netbanking.',' फिर कोशिश कीजिए, या दूसरा UPI ऐप, कार्ड या नेटबैंकिंग लीजिए।');
}

/* Razorpay's checkout script is fetched early — when the offer scrolls into view or the
   finger lands on the button — so tapping "Unlock" opens checkout without a wait. */
var rzpLoading=null;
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
function startCheckout(){
  logEv('premium_click',{hasPlan:!!lastPlan,region:lastPlan?regionOf(lastPlan):null});
  if(isPremium()){renderPremium();return;}
  payMsg('');payBusy(true);
  Promise.all([payApi('/pay/order',{region:regionOf(lastPlan||form),diet:(lastPlan||form).diet}),loadRzp()]).then(function(r){
    var o=r[0];
    if(!o.order_id||!o.key_id)throw o;
    try{localStorage.setItem(PENDING_KEY,JSON.stringify({id:o.order_id,at:Date.now()}));}catch(e){}
    openCheckout(o);
  }).catch(function(e){
    payBusy(false);
    var why=(e&&e.error)||(e&&e.message)||'network';
    if(why==='payments_not_configured'&&!payKnownOn()){
      logEv('checkout_opened',{via:'payment_page'});
      payMsg(L("Taking you to Razorpay's secure payment page…",'Razorpay के सुरक्षित पेज पर ले जा रहे हैं…'),'ok');
      setTimeout(function(){location.href=OLD_PAY_PAGE;},150);
      return;
    }
    logEv('checkout_error',{why:String(why).slice(0,40)});
    payMsg(why==='payments_not_configured'
      ?SWITCHING
      :L("We couldn't open the secure checkout. Check your internet and tap the button again. <b>Nothing was charged.</b>",'सुरक्षित पेमेंट नहीं खुला। इंटरनेट देखकर फिर बटन दबाइए। <b>कोई पैसा नहीं कटा।</b>'),'err');
  });
}
function openCheckout(o){
  var settled=false;
  var rz=new Razorpay({
    key:o.key_id,order_id:o.order_id,amount:o.amount,currency:o.currency||'INR',
    name:'Diet AI',description:'7-day plan + grocery list',image:'https://dietai.in/icon-192.png',
    notes:{product:'dietai'},
    theme:{color:'#0B6B3A'},
    retry:{enabled:true,max_count:4},
    /* UPI first: almost every Indian buyer pays by UPI. Cards and netbanking stay below it. */
    config:{display:{blocks:{upi:{name:'Pay with any UPI app',instruments:[{method:'upi'}]}},sequence:['block.upi'],preferences:{show_default_blocks:true}}},
    /* ask before closing — a stray tap while waiting for the UPI app used to lose the sale */
    modal:{confirm_close:true,escape:false,backdropclose:false,ondismiss:function(){
      checkoutOpen=false;if(settled)return;payBusy(false);logEv('checkout_closed');
      checkPending({reason:'closed'});
    }},
    handler:function(resp){settled=true;checkoutOpen=false;confirmPayment(o.order_id,resp,0);}
  });
  rz.on('payment.failed',function(r){
    var er=(r&&r.error)||{};
    logEv('payment_failed',{reason:String(er.reason||'').slice(0,40),step:String(er.step||'').slice(0,30),source:String(er.source||'').slice(0,20)});
    payMsg(failText(er),'err');
  });
  logEv('checkout_opened');
  checkoutOpen=true;payBusy(false);
  rz.open();
}
function confirmPayment(orderId,resp,attempt){
  payBusy(true,L('Confirming your payment…','पेमेंट की पुष्टि हो रही है…'));
  payMsg(L('Payment received. Confirming it with Razorpay…','पेमेंट मिल गया। Razorpay से पुष्टि हो रही है…'),'ok');
  payApi('/pay/verify',{order_id:orderId,payment_id:resp.razorpay_payment_id,signature:resp.razorpay_signature}).then(function(d){
    if(d.ok&&d.token){unlockNow(d.token,'checkout');return;}
    if(d._status>=500&&attempt<3){setTimeout(function(){confirmPayment(orderId,resp,attempt+1);},1500*(attempt+1));return;}
    payBusy(false);
    checkPending({reason:'verify_failed',paymentId:resp.razorpay_payment_id});
  },function(){
    if(attempt<3){setTimeout(function(){confirmPayment(orderId,resp,attempt+1);},1500*(attempt+1));return;}
    payBusy(false);
    payMsg(L("Your payment went through, but we couldn't reach our server to confirm it. Keep this payment ID: <b>",'पेमेंट हो गया, पर पुष्टि के लिए सर्वर तक नहीं पहुँच पाए। यह Payment ID संभालकर रखें: <b>')+esc(resp.razorpay_payment_id)+L('</b>. Reload the page in a minute, or enter it under "Already paid?" below.','</b>। एक मिनट बाद पेज फिर खोलिए, या नीचे "पहले भुगतान किया है?" में यह ID डालिए।'),'err');
  });
}
function unlockNow(token,via){
  var first=!isPremium();
  saveUnlock(token);
  if(via==='checkout'||via==='recovery'){try{if(first&&window.dietaiLogOnce)window.dietaiLogOnce('premium_unlocked',{via:via});}catch(e){}}
  else logEv('restore_used',{via:via});
  payMsg('');payBusy(false);
  var paid=via==='checkout'||via==='recovery';
  if(!lastPlan){ /* bought or restored on a phone that has no plan yet: ask for one, then open the week */
    afterPlan='week';openSetup({keep:1});
    toast(paid?L('Payment confirmed. Six quick questions and your week opens.','पेमेंट हो गया। छह छोटे सवाल, और आपका हफ़्ता खुल जाएगा।'):L('Purchase restored. Six quick questions and your week opens.','आपका पैक वापस आ गया। छह छोटे सवाल, और हफ़्ता खुल जाएगा।'));
    return;
  }
  renderPremium();
  toast(paid?L('Payment confirmed. Your week is open.','पेमेंट हो गया। आपका हफ़्ता खुल गया।'):L('Purchase restored. Your week is open.','आपका पैक वापस आ गया। हफ़्ता खुल गया।'));
  openTab('week');
}
var afterPlan=null;

/* Ask the Worker whether the saved order got paid. Used after checkout closes, after a
   failed confirmation, and on every page load while an order is pending — the case where
   the UPI app took over the phone and the browser dropped this tab. */
var pendingPoll=null;
function checkPending(opt){
  opt=opt||{};
  var pd=readPending();if(!pd||isPremium())return;
  var age=Date.now()-(+pd.at||0);
  if(age>36*3600e3){clearPending();return;}
  if(!opt.quiet)payMsg(L('Checking your payment…','पेमेंट देख रहे हैं…'),'ok');
  payApi('/pay/status',{order_id:pd.id}).then(function(d){
    if(d.paid&&d.token){unlockNow(d.token,'recovery');return;}
    var tries=opt.tries||0;
    if(d.state==='created'&&age<15*60e3&&tries<24){
      /* a UPI request is out and not answered yet — keep checking for about two minutes */
      payMsg(L('Waiting for your UPI app to confirm. Keep this page open. If you already approved it, this updates by itself.','UPI ऐप की पुष्टि का इंतज़ार है। यह पेज खुला रखिए। मंज़ूरी दे चुके हैं तो यह अपने आप बदल जाएगा।'),'ok');
      clearTimeout(pendingPoll);
      pendingPoll=setTimeout(function(){checkPending({quiet:true,tries:tries+1,reason:opt.reason});},5000);
      return;
    }
    if(d.state==='failed'){clearPending();payMsg(failText({reason:d.reason,description:d.description}),'err');return;}
    if(d._status===503){if(!opt.quiet)payMsg(SWITCHING,'warn');return;}
    if(d._status>=400&&d._status!==404){if(!opt.quiet)payMsg(L('We couldn\'t check your payment just now. If money left your account, reload in a minute or use "Already paid?" with the payment ID from Razorpay\'s SMS or email.','अभी पेमेंट की जाँच नहीं हो पाई। पैसे कट गए हैं तो एक मिनट बाद पेज फिर खोलिए, या Razorpay के SMS या ईमेल की Payment ID "पहले भुगतान किया है?" में डालिए।'),'warn');return;}
    if(opt.reason==='verify_failed'){
      payMsg(L("We couldn't confirm that payment yet. If money left your account, enter the payment ID <b>",'उस पेमेंट की पुष्टि अभी नहीं हुई। पैसे कट गए हैं तो यह Payment ID <b>')+esc(opt.paymentId||'')+L('</b> under "Already paid?" below, or reload in a minute.','</b> नीचे "पहले भुगतान किया है?" में डालिए, या एक मिनट बाद पेज फिर खोलिए।'),'err');
      return;
    }
    clearPending();
    if(opt.reason==='closed')payMsg(L("Checkout closed, and <b>nothing was charged</b>. Tap the button whenever you're ready.",'पेमेंट बंद हो गया, <b>कोई पैसा नहीं कटा</b>। जब मन हो, बटन दबाइए।'),'');
    else if(!opt.quiet)payMsg('');
  },function(){
    if(!opt.quiet)payMsg(L("We couldn't reach our server to check your payment. It will check again when you come back to this page.",'पेमेंट देखने के लिए सर्वर तक नहीं पहुँच पाए। आप इस पेज पर लौटेंगे तो फिर जाँच होगी।'),'warn');
  });
}

/* Restore on a new phone: by payment ID (from Razorpay's receipt) or with a restore link. */
function restoreById(){
  var inp=$('restoreId'),v=(inp.value||'').trim();
  inp.removeAttribute('aria-invalid');
  if(!/^pay_[A-Za-z0-9]{6,40}$/.test(v)){markField('restoreId',L("That doesn't look like a payment ID. It starts with pay_ and is in your Razorpay receipt.",'यह Payment ID जैसा नहीं लगता। यह pay_ से शुरू होता है और Razorpay की रसीद में है।'));return;}
  var b=$('restoreBtn');b.disabled=true;b.textContent=L('Checking…','देख रहे हैं…');
  payApi('/pay/restore',{payment_id:v}).then(function(d){
    b.disabled=false;b.textContent=L('Restore','वापस लाएँ');
    if(d.ok&&d.token){unlockNow(d.token,'payment_id');return;}
    payMsg(d.error==='refunded'?L("That payment was refunded, so it can't unlock the pack.",'वह पेमेंट वापस हो चुका है, इसलिए उससे पैक नहीं खुलेगा।')
      :d.error==='not_paid'?L("That payment hasn't gone through (Razorpay says: ",'वह पेमेंट पूरा नहीं हुआ (Razorpay के अनुसार: ')+esc(d.status||'pending')+L('). If money left your account, banks usually return it within 5 to 7 working days.',')। पैसे कट गए हों तो बैंक आम तौर पर 5 से 7 कामकाजी दिनों में लौटा देता है।')
      :d.error==='payments_not_configured'?SWITCHING
      :d.error==='too_many_requests'?L('Too many tries. Please wait a few minutes and try again.','बहुत बार कोशिश हो गई। कुछ मिनट रुककर फिर कीजिए।')
      :L("We couldn't find a Diet AI payment with that ID. Check it against your Razorpay email or SMS.",'इस ID से कोई Diet AI पेमेंट नहीं मिला। Razorpay के ईमेल या SMS से मिलाकर देखिए।'),'err');
  },function(){b.disabled=false;b.textContent=L('Restore','वापस लाएँ');payMsg(L("Couldn't reach our server. Check your connection and try again.",'सर्वर तक नहीं पहुँच पाए। इंटरनेट देखकर फिर कोशिश कीजिए।'),'err');});
}
function copyRestore(){
  var u=readUnlock();if(!u&&!legacyUnlocked()){toast(L('Open the pack first.','पहले पैक खोलिए।'));return;}
  var url=u?'https://dietai.in/?restore='+encodeURIComponent(u.t):'https://dietai.in/?premium=unlocked';
  function done(){toast(L('Restore link copied. Send it to yourself on WhatsApp.','रिस्टोर लिंक कॉपी हो गया। ख़ुद को WhatsApp कर लीजिए।'));logEv('restore_copied');}
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(done,function(){prompt(L('Copy your restore link:','अपना रिस्टोर लिंक कॉपी कीजिए:'),url);});return;}
  }catch(e){}
  prompt(L('Copy your restore link:','अपना रिस्टोर लिंक कॉपी कीजिए:'),url);
}
/* Re-confirm a saved unlock once a week. A rejected token (e.g. after the Razorpay key
   was rotated) is re-issued from the payment ID inside it; only a payment Razorpay says
   is refunded, unpaid or not ours locks the pack again. Offline: keep the unlock. */
function recheckUnlock(){
  var u=readUnlock();if(!u||Date.now()-(+u.v||0)<RECHECK_MS)return;
  payApi('/pay/check',{token:u.t}).then(function(d){
    if(d.ok){saveUnlock(u.t);return;}
    if(d._status!==200)return;
    payApi('/pay/restore',{payment_id:u.t.split('.')[1]}).then(function(r){
      if(r.ok&&r.token){saveUnlock(r.token);return;}
      if(r._status===404||r._status===410||r._status===402){dropUnlock();renderPremium();
        toast(L("We couldn't confirm your purchase. If you paid, restore it with your payment ID.",'आपके पैक की पुष्टि नहीं हो पाई। भुगतान किया है तो Payment ID से वापस लाइए।'));}
    },function(){});
  },function(){});
}

/* Links that arrive with a query: ?restore=<token> (a customer's own restore link) and the
   retired ?premium=unlocked (old payment-page redirect, old restore links, people who
   found the trick). Both are removed from the address bar. */
(function(){
  var q;try{q=new URLSearchParams(location.search);}catch(e){return;}
  var t=q.get('restore'),legacy=q.get('premium')==='unlocked';
  if(t!==null||legacy){
    q.delete('restore');q.delete('premium');
    var rest=q.toString();
    try{if(history.replaceState)history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash);}catch(e){}
  }
  if(t&&TOKEN_FMT.test(t)&&!isPremium()){
    payMsg(L('Restoring your purchase…','आपका पैक वापस ला रहे हैं…'),'ok');
    payApi('/pay/check',{token:t}).then(function(d){
      if(d.ok){unlockNow(t,'link');return;}
      if(d._status===200){
        payApi('/pay/restore',{payment_id:t.split('.')[1]}).then(function(r){
          if(r.ok&&r.token)unlockNow(r.token,'link');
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
  if(pay){
    pay.addEventListener('click',startCheckout);
    ['pointerenter','touchstart','focus'].forEach(function(ev){pay.addEventListener(ev,function(){loadRzp().catch(function(){});},{passive:true,once:true});});
  }
  /* premium_seen records whether the offer itself was ever on screen. */
  var premEl=$('premium');
  if(premEl&&'IntersectionObserver' in window){
    var seenIO=new IntersectionObserver(function(es){
      if(!es[0].isIntersecting||!lastPlan||isPremium())return;
      try{if(sessionStorage.getItem('dietai_seen'))return;sessionStorage.setItem('dietai_seen','1');}catch(e){}
      seenIO.disconnect();logEv('premium_seen',{region:regionOf(lastPlan)});
    },{threshold:0.35});
    seenIO.observe(premEl);
  }
  var rb=$('restoreBtn');if(rb)rb.addEventListener('click',restoreById);
  var ri=$('restoreId');if(ri)ri.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();restoreById();}});
  var prem=$('premium');
  if(prem&&'IntersectionObserver' in window&&!isPremium()){
    var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();loadRzp().catch(function(){});}},{rootMargin:'200px'});
    io.observe(prem);
  }
})();
/* Another tab (a restore link, or the same site open twice) unlocking shows up here too. */
function syncPremium(){
  if(isPremium()&&$('premLocked').style.display!=='none'){
    renderPremium();
    if(lastPlan)toast(L('Your week is open.','आपका हफ़्ता खुल गया।'));
  }
}
window.addEventListener('storage',function(e){if(e.key===UNLOCK_KEY&&e.newValue)syncPremium();});
window.addEventListener('focus',syncPremium);
