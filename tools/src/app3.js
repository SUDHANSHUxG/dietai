/* ---------- something else you ate, water, weight ---------- */
var OUTSIDE=[['Chai with milk and sugar (1 cup)',80,2],['Coffee with milk and sugar (1 cup)',70,2],['Black coffee or green tea (1 cup)',4,0],['Marie biscuits (2)',56,1],['Samosa (1)',250,4],['Vada pav (1)',290,7],['Pakora (4 pieces)',220,5],['Chips (small packet, 30 g)',160,2],['Cold drink (300 ml)',130,0],['Pizza (1 slice)',270,11],['Burger, veg (1)',350,9],['Burger, chicken (1)',430,19],['French fries (small)',230,3],['Noodles, fried (1 plate)',480,11],['Gulab jamun (1)',150,2],['Rasgulla (1)',110,2],['Jalebi (2 small)',200,2],['Ice cream (1 scoop)',140,2],['Chocolate (4 squares, 20 g)',107,2],['Whey protein (1 scoop)',120,24],['Peanut butter (1 tablespoon)',95,4],['Namkeen (30 g)',160,4]];
var QUICK=[];
(function(){
  Object.keys(F.PARTS).forEach(function(id){var c=F.part(id,'none'),q=c.P.u==='g'?100:1,n=F.say({c:c,q:q},LANG);QUICK.push([n,Math.round(c.k*q),Math.round(c.p*q)]);});
  F.DISHES.forEach(function(d){var x=F.dish(d,'none');QUICK.push([(LANG==='hi'?x.hi:x.t)+L(' (1 plate)',' (1 थाली)'),x.k,Math.round(x.p)]);});
  QUICK=OUTSIDE.concat(QUICK);
  $('foodDB').innerHTML=QUICK.map(function(f){return '<option value="'+esc(f[0])+'">';}).join('');
})();
$('fName').addEventListener('input',function(){var v=this.value,f=QUICK.filter(function(x){return x[0]===v;})[0];if(f){$('fCal').value=f[1];$('fProt').value=f[2];}});
var foods=load('dietai_foods',[]);if(!Array.isArray(foods))foods=[];
var todayStr=new Date().toLocaleDateString();
try{if(localStorage.getItem('dietai_day')!==todayStr){foods=[];localStorage.setItem('dietai_day',todayStr);localStorage.setItem('dietai_foods','[]');}}catch(e){}
/* A phone keeps a tab open for days: every action, and every return to the tab, checks the date first. */
function rollDay(){
  var now=new Date().toLocaleDateString();if(now===todayStr)return false;
  todayStr=now;TODAY=dayIdx();foods=[];waterN=0;selSlot=null;try{localStorage.setItem('dietai_day',todayStr);localStorage.setItem('dietai_foods','[]');saveWater();}catch(e){}
  return true;
}
function addFood(){
  if(rollDay())renderAll();
  var n=$('fName').value.trim(),k=parseInt($('fCal').value,10)||0,p=parseInt($('fProt').value,10)||0;
  if(!n||k<=0){toast(L('Write what it was and its calories.','क्या खाया और उसकी कैलोरी लिखिए।'));return;}
  foods.push({n:n.slice(0,80),k:Math.min(k,20000),p:Math.min(p,2000),id:Date.now()});save('dietai_foods',foods);
  ['fName','fCal','fProt'].forEach(function(id){$(id).value='';});renderTracker();
}
$('addFood').onclick=addFood;
function delFood(id){foods=foods.filter(function(f){return f.id!==id;});save('dietai_foods',foods);renderTracker();}
$('log').addEventListener('click',function(e){var b=e.target.closest('button');if(b)delFood(+b.dataset.id);});
function renderTracker(){
  var k=0,p=0,d=lastPlan?dayOf(TODAY):null;
  if(d)d.meals.forEach(function(m,s){if(ate(TODAY,s)){k+=m.k;p+=m.p;}});
  foods.forEach(function(f){k+=+f.k||0;p+=+f.p||0;});
  $('log').innerHTML=foods.map(function(f){return '<div class="item"><span class="nm">'+esc(f.n)+'</span><span class="small">'+(+f.k||0)+L(' kcal',' कैलोरी')+'</span><button type="button" data-id="'+(+f.id||0)+'" aria-label="'+esc(L('Remove ','हटाएँ ')+f.n)+'">×</button></div>';}).join('')+
    (d?'<p class="small" style="padding-top:12px" id="sofar">'+L('Eaten so far today: ','आज अब तक: ')+nf(k)+L(' kcal, ',' कैलोरी, ')+p+L(' g protein. Your plan for the day is ',' ग्राम प्रोटीन। पूरे दिन का प्लान: ')+nf(d.totK)+L(' kcal, ',' कैलोरी, ')+d.totP+L(' g.',' ग्राम।')+'</p>':'');
}
function loadWater(){var o=load('dietai_water',0),n=0,d=null;if(typeof o==='number')n=o;else if(o&&typeof o==='object'){n=+o.n||0;d=o.date||null;}if(d&&d!==todayStr)n=0;return Math.max(0,Math.min(24,n));}
var waterN=loadWater();
function saveWater(){save('dietai_water',{date:todayStr,n:waterN});}
function waterGoal(){return lastPlan&&lastPlan.water?Math.round(lastPlan.water*4):8;}
function renderWater(){
  var g=waterGoal(),h='';
  for(var i=0;i<g;i++){var on=i<waterN;h+='<button type="button" data-w="'+i+'" aria-pressed="'+on+'" aria-label="'+L('Glass ','गिलास ')+(i+1)+'"><svg viewBox="0 0 34 44"><path d="M5 6h24l-3 32H8z" fill="'+(on?'#8CC7E8':'#fff')+'" stroke="#8E9AA2" stroke-width="2" stroke-linejoin="round"/>'+(on?'<path d="M7 13q5-4 10 0t10 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>':'')+'</svg></button>';}
  $('glasses').innerHTML=h;$('waterLbl').textContent=waterN+L(' of ',' / ')+g+L(' glasses',' गिलास');
}
$('glasses').onclick=function(e){var b=e.target.closest('button');if(!b)return;if(rollDay())renderAll();var i=+b.dataset.w;waterN=i<waterN?i:i+1;saveWater();buzz(6);renderWater();};
function loadWeights(){var a=load('dietai_weightlog',[]),o=[];if(Array.isArray(a))a.forEach(function(x){if(typeof x==='number')o.push({d:'',w:x});else if(x&&(+x.w||+x.kg))o.push({d:x.d||x.date||'',w:+x.w||+x.kg});});return o;}
var weights=loadWeights();
$('wBtn').onclick=function(){
  rollDay();var v=parseFloat($('wIn').value);if(!v||v<20||v>400){toast(L('Enter a weight from 20 to 400 kg.','20 से 400 किलो के बीच वज़न लिखिए।'));return;}
  var l=weights[weights.length-1];if(l&&l.d===todayStr)l.w=v;else weights.push({d:todayStr,w:v});weights=weights.slice(-120);save('dietai_weightlog',weights);$('wIn').value='';renderWeight();toast(L('Saved on this phone.','इस फ़ोन में सेव हो गया।'));
};
function renderWeight(){
  var s=$('spark'),ws=weights.slice(-30);s.innerHTML='';s.style.display=ws.length>1?'':'none';
  if(!ws.length){$('wHint').textContent='';return;}
  var last=ws[ws.length-1].w;if(ws.length<2){$('wHint').textContent=L('Last entry: ','आख़िरी: ')+last+L(' kg',' किलो');return;}
  var lo=Math.min.apply(0,ws.map(function(p){return p.w;})),hi=Math.max.apply(0,ws.map(function(p){return p.w;}));if(hi-lo<1){var m=(hi+lo)/2;lo=m-.5;hi=m+.5;}
  s.innerHTML='<polyline points="'+ws.map(function(p,i){return (8+i*284/(ws.length-1)).toFixed(1)+','+(48-(p.w-lo)/(hi-lo)*40).toFixed(1);}).join(' ')+'" fill="none" stroke="#0B6B3A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
  $('wHint').textContent=L('Last entry: ','आख़िरी: ')+last+L(' kg. First of these: ',' किलो। इनमें पहली: ')+ws[0].w+L(' kg.',' किलो।');
}

/* ---------- pictures to share ----------
   The day's four plates, or the map of kitchens. No calories, weight, goal or food rule on them.
   Made on the phone; nothing leaves it unless the person shares it. */
var DEFS=document.querySelector('defs').innerHTML;
function svgImg(svg){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i);};i.onerror=no;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" ').replace('>','><defs>'+DEFS+'</defs>'));});}
function frame(title,sub){
  var c=document.createElement('canvas');c.width=1080;c.height=1350;var x=c.getContext('2d'),f='Anek,"Noto Sans Devanagari",system-ui,sans-serif';
  x.fillStyle='#EEF1F3';x.fillRect(0,0,1080,1350);x.fillStyle='#22262A';x.font='700 76px '+f;x.fillText(title,64,124);x.fillStyle='#58626A';x.font='500 40px '+f;x.fillText(sub,64,184);
  x.fillStyle='#0B6B3A';x.fillRect(0,1216,1080,134);x.fillStyle='#fff';x.font='700 50px '+f;x.fillText(L('Make yours free at dietai.in','अपनी थाली मुफ़्त बनाएँ: dietai.in'),64,1300);
  return {c:c,x:x,f:f};
}
function fit(x,t,w){if(x.measureText(t).width<=w)return t;while(t.length>1&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t.trim()+'…';}
function planImage(){
  var d=dayOf(TODAY),h=lastPlan.home,g=frame(L("Today's plate",'आज की थाली'),h==='pan'?L('Home food from all over India','भारत भर का घर का खाना'):L('Home food from ','घर का खाना: ')+homeName(h));
  return Promise.all(d.meals.map(function(m){return svgImg(plateOf(m));})).then(function(im){
    im.forEach(function(i,n){var cx=n%2?556:44,cy=n<2?208:716;g.x.drawImage(i,cx+30,cy,420,420);g.x.textAlign='center';g.x.fillStyle='#22262A';g.x.font='650 38px '+g.f;g.x.fillText(fit(g.x,titleOf(d.meals[n]),472),cx+240,cy+462);g.x.textAlign='left';});
    return new Promise(function(ok,no){g.c.toBlob(function(b){b?ok(b):no(new Error('no image'));},'image/png');});
  });
}
function mapImage(){
  var n=Object.keys(kit).length,g=frame(L(n+' of 31 kitchens','31 में से '+n+' रसोई'),L('The states I have eaten from so far','जिन राज्यों का खाना मैं खा चुका/चुकी हूँ')),s=116,x=g.x;
  Object.keys(GRID).forEach(function(k){var X=64+(GRID[k][1]-1)*(s+5),Y=260+(GRID[k][0]-1)*(s+8),t=kit[k],c=t?FOODCOL[t.c]||FOODCOL.y:null,light=t&&/[wytk]/.test(t.c);
    x.beginPath();if(x.roundRect)x.roundRect(X,Y,s,s,22);else x.rect(X,Y,s,s);x.fillStyle=c?(light?c[0]:c[1]):'#fff';x.fill();if(!c){x.strokeStyle='#D3DADE';x.lineWidth=3;x.stroke();}
    x.fillStyle=c&&!light?'#fff':c?'#22262A':'#8E9AA2';x.font='650 40px '+g.f;x.textAlign='center';x.fillText(k,X+s/2,Y+s/2+14);x.textAlign='left';});
  return new Promise(function(ok,no){g.c.toBlob(function(b){b?ok(b):no(new Error('no image'));},'image/png');});
}
function sendPicture(make,name,text,as){
  if(!lastPlan)return;logEv('share_plan',{region:regionOf(lastPlan),as:as});
  make().then(function(blob){
    var file=null;try{file=new File([blob],name,{type:'image/png'});}catch(e){}
    if(file&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file],text:text}).catch(function(e){if(!e||e.name!=='AbortError')throw e;});
    var a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove();},1500);toast(L('Picture saved.','तस्वीर सेव हो गई।'));
  }).catch(function(){toast(L("This phone couldn't make the picture. The WhatsApp message still works.",'इस फ़ोन पर तस्वीर नहीं बनी। WhatsApp संदेश काम करेगा।'));});
}
function shareImage(){sendPicture(planImage,'my-plate.png',L("Today's plate. Make yours free: ",'आज की थाली। अपनी मुफ़्त बनाएँ: ')+'https://dietai.in/?utm_source=image','image');}
$('mapBtn').onclick=function(){sendPicture(mapImage,'my-kitchens.png',L('My kitchens of India. Start yours: ','भारत की मेरी रसोइयाँ। अपनी शुरू करें: ')+'https://dietai.in/?utm_source=map','map');};

/* ---------- a nudge tied to something already in the day ----------
   "When I have my morning chai, I'll look at my plate" works better than "I'll remember"
   (implementation intentions, Gollwitzer). A calendar entry does it without any server. */
$('nudge').onclick=function(e){
  var b=e.target.closest('button');if(!b)return;var h=+b.dataset.h,p=function(n){return ('0'+n).slice(-2);},d=new Date(),day=d.getFullYear()+p(d.getMonth()+1)+p(d.getDate()),s=day+'T'+p(h)+'0000',en=day+'T'+p(h)+'1000',t=L("Look at today's plate",'आज की थाली देखें');
  if(/iPhone|iPad|Macintosh/.test(navigator.userAgent)){
    var ics='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//dietai.in//EN\r\nBEGIN:VEVENT\r\nUID:plate-'+h+'@dietai.in\r\nDTSTART:'+s+'\r\nDTEND:'+en+'\r\nRRULE:FREQ=DAILY\r\nSUMMARY:'+t+'\r\nURL:https://dietai.in/?source=pwa\r\nBEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY\r\nDESCRIPTION:'+t+'\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR';
    var a=document.createElement('a');a.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);a.download='diet-ai.ics';document.body.appendChild(a);a.click();a.remove();
  }else window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(t)+'&dates='+s+'/'+en+'&recur='+encodeURIComponent('RRULE:FREQ=DAILY')+'&details='+encodeURIComponent('https://dietai.in/?source=pwa'),'_blank');
};

/* ---------- the plate on the first page ---------- */
(function(){
  var ids=['gujarati-thali','rajma-chawal','idli-sambar','khichuri-and-labra','litti-chokha','kerala-meals-matta-rice-sambar-thoran','bharli-vangi-and-bhakri','dalma-and-rice','ragi-mudde-and-soppu-saaru','dal-bafla-light'];
  var list=ids.map(function(id){return F.DISHES.filter(function(d){return d.id===id;})[0];}).filter(Boolean),i=0,box=$('heroPlate'),cap=$('heroCap');
  function show(n){var x=F.dish(list[n],'none');box.innerHTML=plateSVG(x.ps,{label:x.t});cap.innerHTML='<b>'+esc((LANG==='hi'?x.hi:x.t)+', '+stateName(x.st[0]))+'</b><span>'+esc(F.sayAll(x.ps,LANG))+'</span>';}
  show(0);landTiles();markOn();
  /* the button in the top bar appears once the big one has scrolled away */
  if('IntersectionObserver' in window){var top_=$('topStart');top_.hidden=true;new IntersectionObserver(function(e){top_.hidden=e[0].isIntersecting;}).observe(document.querySelector('.hero [data-start]'));}
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  setInterval(function(){if(document.hidden||lastPlan||!$('planner').hidden)return;var s=box.firstElementChild;if(s)s.style.opacity=0;setTimeout(function(){i=(i+1)%list.length;show(i);var n=box.firstElementChild;n.style.opacity=0;requestAnimationFrame(function(){requestAnimationFrame(function(){n.style.opacity=1;});});},340);},4200);
})();

/* ---------- start ---------- */
$('langLink').onclick=function(){try{localStorage.setItem('dietai_msg',JSON.stringify(LANG==='hi'?'en':'hi'));}catch(e){}};
document.addEventListener('visibilitychange',function(){
  if(document.hidden)return;if(rollDay())renderAll();
  syncPremium();acctPull();if(!checkoutOpen&&readPending()&&!isPremium())checkPending({quiet:true});
});
if(lastPlan){document.body.classList.add('home');renderAll();tourLink();}
else if(oldPlan)toast(L('We made the planner safer, so an older plan on this phone is not shown any more. Six quick questions make a new one.','हमने प्लानर को और सुरक्षित बनाया है, इसलिए पुराना प्लान अब नहीं दिखता। छह छोटे सवालों से नया बन जाएगा।'));
if(!lastPlan&&/^#planner\b/.test(location.hash))openSetup({keep:1});
if(isPremium()&&!lastPlan)payMsg(L('Your week pack is active on this phone. Make your plan and it opens.','इस फ़ोन पर आपका पैक चालू है। प्लान बनाइए, वह खुल जाएगा।'),'ok');
if(!isPremium()&&readPending())checkPending({quiet:true});
recheckUnlock();setTimeout(acctStart,1200);
if(legacyUnlocked())payHealth().then(function(on){if(on===true)renderPremium();});
if('serviceWorker' in navigator&&location.protocol==='https:')window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});
var deferredInstall=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredInstall=e;$('installBtn').hidden=false;});
$('installBtn').onclick=function(){if(!deferredInstall)return;deferredInstall.prompt();deferredInstall=null;$('installBtn').hidden=true;};
