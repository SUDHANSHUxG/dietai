/* ---------- the optional account ----------
   Asked for only after there is something worth keeping. One touch of the phone's own Face ID, fingerprint
   or screen lock; no password, email or phone number. The plan is locked on this phone first, with a key
   that lives inside the passkey and is handed back only on the owner's next phone. The server keeps a box
   it cannot open. Everything here stays hidden until the server says accounts are on. */
var ACCT=load('dietai_acct',null),acctOn=false,acctCh=null,acctT=null;
if(ACCT&&!(ACCT.s&&ACCT.k))ACCT=null;
function bytesTo64(b){var s='',a=new Uint8Array(b);for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function toBytes(s){var r=atob(s.replace(/-/g,'+').replace(/_/g,'/')),a=new Uint8Array(r.length);for(var i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a;}
function boxKey(k){return crypto.subtle.importKey('raw',toBytes(k),'AES-GCM',false,['encrypt','decrypt']);}
function lockBox(k,o){var iv=crypto.getRandomValues(new Uint8Array(12));return boxKey(k).then(function(key){return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,new TextEncoder().encode(JSON.stringify(o)));}).then(function(c){return bytesTo64(iv)+'.'+bytesTo64(c);});}
function openBox(k,b){var p=String(b).split('.');return boxKey(k).then(function(key){return crypto.subtle.decrypt({name:'AES-GCM',iv:toBytes(p[0])},key,toBytes(p[1]));}).then(function(c){return JSON.parse(new TextDecoder().decode(c));});}
function keepAcct(){save('dietai_acct',ACCT);}
/* what goes into the box: the plan, food rule, plates eaten, kitchens, the family list and the paid unlock.
   Not age, height or weight. */
function boxOf(){var u=readUnlock();return {v:1,t:lastPlan&&lastPlan.at||0,p:lastPlan?packPlan():null,k:kit,e:eaten,u:u?u.t:null,f:fam.p.length?{at:fam.at||0,p:fam.p}:null};}
/* two phones may both have moved on: plates and kitchens are added together, the newer plan wins */
function mergeBox(o){
  if(!o||o.v!==1)return false;var changed=false;
  Object.keys(o.k||{}).forEach(function(s){var a=o.k[s];if(F.STATES[s]&&a&&(!kit[s]||a.i<kit[s].i)){kit[s]={d:String(a.d),i:+a.i||TODAY,c:/^[tbygrowpk]$/.test(a.c)?a.c:'y'};changed=true;}});
  Object.keys(o.e||{}).forEach(function(i){if(!(+i>TODAY-61))return;Object.keys(o.e[i]||{}).forEach(function(s){if(/^[0-3]$/.test(s)&&!(eaten[i]&&eaten[i][s])){eaten[i]=eaten[i]||{};eaten[i][s]=String(o.e[i][s]);changed=true;}});});
  /* the food answers travel, a body never does: this phone works the plan out from its own, or asks */
  if(o.p&&(!lastPlan||(+o.t||0)>(lastPlan.at||0))){var f=unpackPlan(o.p),b=bodyOf(me);if(f){if(lastPlan&&(lastPlan.plain||b)){lastPlan=lastPlan.plain?plainPlan(f,lastPlan.z):settle(f,lastPlan.goal,lastPlan.more,b);lastPlan.at=+o.t||0;save('dietai_plan',lastPlan);form.goal=lastPlan.goal||null;}changed=true;}}
  if(o.f&&Array.isArray(o.f.p)&&(+o.f.at||0)>(fam.at||0)){fam={on:fam.on||TODAY-1,at:+o.f.at,p:o.f.p.filter(function(w){return w&&w.z>=1&&w.z<4;}).slice(0,5).map(function(w){return {n:String(w.n||'').slice(0,24),z:+w.z,v:w.v?1:0};})};save('dietai_fam',fam);changed=true;}
  if(o.u&&TOKEN_FMT.test(o.u)&&!plusNow()){try{localStorage.setItem(UNLOCK_KEY,JSON.stringify({t:o.u,v:0}));}catch(e){}recheckUnlock();changed=true;}
  save('dietai_kitchens',kit);save('dietai_eaten',eaten);return changed;
}
function acctSay(){toast(L("That didn't work. Your plan is still on this phone; try again in a minute.",'यह नहीं हो पाया। आपका प्लान इस फ़ोन पर है ही, एक मिनट बाद फिर कीजिए।'));}
/* the challenge is fetched before the tap, because iPhones only open the passkey sheet straight from a tap */
function acctPrime(){if(!acctOn||acctCh&&Date.now()-acctCh.at<6e5)return Promise.resolve(acctCh);return payApi('/acct/start').then(function(d){acctCh=d.challenge?{c:d.challenge,at:Date.now()}:null;return acctCh;},function(){acctCh=null;});}
function withCh(fn){var c=acctCh;acctCh=null;if(c)return fn(c.c);return payApi('/acct/start').then(function(d){if(!d.challenge)throw d;return fn(d.challenge);});}
function rpId(){return location.hostname.replace(/^www\./,'');}
function acctFail(e){acctPrime();if(e&&(e.name==='NotAllowedError'||e.name==='AbortError'))return;if(e&&e.error==='no_account'){toast(L('That passkey has no plan any more. Make a new one here.','उस पासकी में अब कोई प्लान नहीं है। यहाँ नया बनाइए।'));return;}acctSay();}
function acctNew(){
  var key=crypto.getRandomValues(new Uint8Array(32)),uid=new Uint8Array(33),k=bytesTo64(key);uid[0]=1;uid.set(key,1);
  return withCh(function(c){return navigator.credentials.create({publicKey:{challenge:toBytes(c),rp:{id:rpId(),name:'Diet AI'},user:{id:uid,name:L('My Diet AI plan','मेरा Diet AI प्लान'),displayName:L('My Diet AI plan','मेरा Diet AI प्लान')},
      pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',requireResidentKey:true,userVerification:'required'},attestation:'none',timeout:180000}});})
  .then(function(cr){var r=cr.response;return lockBox(k,boxOf()).then(function(box){return payApi('/acct/new',{id:cr.id,pk:bytesTo64(r.getPublicKey()),alg:r.getPublicKeyAlgorithm(),ad:bytesTo64(r.getAuthenticatorData()),cdj:bytesTo64(r.clientDataJSON),box:box});});})
  .then(function(d){if(!d.ok)throw d;ACCT={s:d.session,k:k,rev:d.rev,at:Date.now()};keepAcct();logEv('account_made');buzz(14);renderAcct();toast(L('Saved. Another phone that has this passkey can open it.','सेव हो गया। जिस दूसरे फ़ोन में यह पासकी है, उस पर भी खुलेगा।'));},acctFail);
}
function acctOpen(){
  return withCh(function(c){return navigator.credentials.get({publicKey:{challenge:toBytes(c),rpId:rpId(),userVerification:'required',timeout:180000}});})
  .then(function(cr){var r=cr.response,h=r.userHandle?new Uint8Array(r.userHandle):null;if(!h||h.length!==33||h[0]!==1)throw {error:'no_account'};
    /* the key stays here; the server only gets the signature */
    return payApi('/acct/in',{id:cr.id,ad:bytesTo64(r.authenticatorData),cdj:bytesTo64(r.clientDataJSON),sig:bytesTo64(r.signature)}).then(function(d){if(!d.ok)throw d;var k=bytesTo64(h.slice(1));return openBox(k,d.box).then(function(o){
      ACCT={s:d.session,k:k,rev:d.rev,at:Date.now()};keepAcct();var had=!!lastPlan;mergeBox(o);logEv('account_opened');buzz(14);
      if(lastPlan){if(had){renderAll();}else enter();toast(L('Welcome back. Your plan is here.','फिर से स्वागत है। आपका प्लान आ गया।'));acctSync();}else if(form.home)askBody(L('Your kitchen is here. Your goal and your body are never in the account, so please answer those once.','आपकी रसोई आ गई। लक्ष्य और शरीर की जानकारी अकाउंट में नहीं होती, इसलिए एक बार यहाँ जवाब दीजिए।'));else openSetup();renderAcct();});});},function(e){throw e;}).catch(acctFail);
}
/* after every change, a few seconds later, in the background */
function accountTouch(){if(lastPlan&&!ACCT)renderAsk();if(!ACCT)return;clearTimeout(acctT);acctT=setTimeout(acctSync,4000);}
function acctSync(again){
  if(!ACCT)return Promise.resolve();
  return lockBox(ACCT.k,boxOf()).then(function(box){return payApi('/acct/save',{session:ACCT.s,box:box,rev:ACCT.rev});}).then(function(d){
    if(!ACCT)return;
    if(d.ok){ACCT.rev=d.rev;ACCT.at=Date.now();keepAcct();renderAcct();return;}
    if(d.error==='newer'&&!again)return openBox(ACCT.k,d.box).then(function(o){ACCT.rev=d.rev;if(mergeBox(o))renderAll();return acctSync(true);});
    if(d.error==='signed_out'||d.error==='no_account'){ACCT=null;try{localStorage.removeItem('dietai_acct');}catch(e){}renderAcct();}
  },function(){});
}
function acctPull(){
  if(!ACCT||Date.now()-(ACCT.at||0)<6e5)return;
  payApi('/acct/load',{session:ACCT.s}).then(function(d){
    if(d.ok)return openBox(ACCT.k,d.box).then(function(o){ACCT.rev=d.rev;ACCT.s=d.session;ACCT.at=Date.now();keepAcct();if(mergeBox(o))renderAll();renderAcct();});
    if(d.error==='signed_out'||d.error==='no_account'){ACCT=null;try{localStorage.removeItem('dietai_acct');}catch(e){}renderAcct();}
  },function(){}).catch(function(){});
}
function acctDelete(){
  if(!confirm(L('Delete your account? This phone keeps your plan.','अकाउंट मिटा दें? इस फ़ोन पर प्लान रहेगा।')))return;
  payApi('/acct/delete',{session:ACCT.s}).then(function(d){if(!d.ok&&d.error!=='signed_out')throw d;ACCT=null;try{localStorage.removeItem('dietai_acct');}catch(e){}renderAcct();acctPrime();toast(L('Deleted. You can also remove the Diet AI passkey in your phone\'s password settings.','मिट गया। फ़ोन की पासवर्ड सेटिंग से Diet AI की पासकी भी हटा सकते हैं।'));}).catch(acctSay);
}
function renderAcct(){
  $('acctBox').hidden=!acctOn;$('haveBtn').hidden=!acctOn||!!lastPlan;if(!acctOn){$('askBox').hidden=true;return;}
  $('acctText').textContent=ACCT?L('Saved. On another phone, open dietai.in and tap "I already have a plan".','सेव है। दूसरे फ़ोन पर dietai.in खोलिए और "मेरा प्लान पहले से है" दबाइए।'):
    L('Save it with your face, fingerprint or screen lock. No password, no email, no phone number. It is locked on your phone first, with a key we never receive. So if the passkey is lost, nobody can open it, not even us.','चेहरे, उँगली या स्क्रीन लॉक से सेव कीजिए। न पासवर्ड, न ईमेल, न फ़ोन नंबर। पहले आपके फ़ोन में ताला लगता है, और उसकी चाबी हमें कभी नहीं मिलती। इसलिए पासकी खो गई तो इसे कोई नहीं खोल सकता, हम भी नहीं।');
  $('acctBtn').hidden=!!ACCT;$('acctBtn').textContent=L('Save my plan','मेरा प्लान सेव करें');
  $('acctIn').hidden=!!ACCT;$('acctIn').textContent=L('I already saved one. Open it here','पहले से सेव है। यहाँ खोलें');
  $('acctOut').hidden=!ACCT;$('acctOut').textContent=L('Delete my account','मेरा अकाउंट मिटाएँ');
  $('linkBox').hidden=!!ACCT;renderAsk();
}
/* offered once there is something to lose, and not again for two weeks after "Not now" */
function renderAsk(){
  var n=0;Object.keys(eaten).forEach(function(i){n+=count(i);});var k=Object.keys(kit).length,no=load('dietai_ask_no',0);
  var show=acctOn&&!ACCT&&!!lastPlan&&n>=3&&Date.now()-no>14*864e5;$('askBox').hidden=!show;if(!show)return;
  $('askText').textContent=L(n+' plates and '+k+(k===1?' kitchen':' kitchens')+' are saved on this phone only.',n+' थालियाँ और '+k+(k===1?' रसोई':' रसोइयाँ')+' सिर्फ़ इसी फ़ोन पर सेव हैं।');acctPrime();
}
$('acctBtn').onclick=$('askYes').onclick=acctNew;$('acctIn').onclick=$('haveBtn').onclick=acctOpen;$('acctOut').onclick=acctDelete;
$('askNo').onclick=function(){save('dietai_ask_no',Date.now());renderAsk();};
/* ask the server once a day whether accounts are on; phones without passkeys never ask */
function acctStart(){
  if(!(window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable&&window.crypto&&crypto.subtle))return;
  function on(){acctOn=true;renderAcct();if(!ACCT)acctPrime();else acctPull();}
  PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function(ok){
    if(!ok)return;var c=load('dietai_acct_on',null);if(c&&Date.now()-c.at<864e5){if(c.on)on();return;}
    return fetch(PAY_API+'/api/health',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){var y=d&&d.accounts===true;save('dietai_acct_on',{at:Date.now(),on:y});if(y)on();});
  }).catch(function(){});
}
