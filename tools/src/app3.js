/* ---------- something else you ate, water, weight ---------- */
/* what is eaten outside; the last 1 marks meat */
var OUTSIDE=[[L('Chai with milk and sugar (1 cup)','दूध-चीनी वाली चाय (1 कप)'),80,2],[L('Coffee with milk and sugar (1 cup)','दूध-चीनी वाली कॉफ़ी (1 कप)'),70,2],[L('Black coffee or green tea (1 cup)','ब्लैक कॉफ़ी या ग्रीन टी (1 कप)'),4,0],[L('Marie biscuits (2)','मैरी बिस्किट (2)'),56,1],[L('Samosa (1)','समोसा (1)'),250,4],[L('Vada pav (1)','वड़ा पाव (1)'),290,7],[L('Pakora (4 pieces)','पकौड़े (4)'),220,5],[L('Chips (small packet, 30 g)','चिप्स (छोटा पैकेट, 30 ग्राम)'),160,2],[L('Cold drink (300 ml)','कोल्ड ड्रिंक (300 मिली)'),130,0],[L('Pizza (1 slice)','पिज़्ज़ा (1 स्लाइस)'),270,11],[L('Burger, veg (1)','वेज बर्गर (1)'),350,9],[L('Burger, chicken (1)','चिकन बर्गर (1)'),430,19,1],[L('French fries (small)','फ़्रेंच फ़्राइज़ (छोटा)'),230,3],[L('Noodles, fried (1 plate)','चाउमीन (1 प्लेट)'),480,11],[L('Gulab jamun (1)','गुलाब जामुन (1)'),150,2],[L('Rasgulla (1)','रसगुल्ला (1)'),110,2],[L('Jalebi (2 small)','जलेबी (2 छोटी)'),200,2],[L('Ice cream (1 scoop)','आइसक्रीम (1 स्कूप)'),140,2],[L('Chocolate (4 squares, 20 g)','चॉकलेट (4 टुकड़े, 20 ग्राम)'),107,2],[L('Whey protein (1 scoop)','व्हे प्रोटीन (1 स्कूप)'),120,24],[L('Peanut butter (1 tablespoon)','पीनट बटर (1 बड़ा चम्मच)'),95,4],[L('Namkeen (30 g)','नमकीन (30 ग्राम)'),160,4]];
var QUICK=[],quickFor='';
/* the names offered while somebody types, made when the box is first touched: a veg home is not offered chicken, nor an egg */
function quickFoods(){
  var t=lastPlan?F.tagsFor(lastPlan.diet):'ven';if(t===quickFor)return;quickFor=t;QUICK=OUTSIDE.filter(function(f){return !f[3]||t==='ven';});
  Object.keys(F.PARTS).forEach(function(id){var c=F.part(id,'none'),q=c.P.u==='g'?100:1;if(/M/.test(c.f)&&t!=='ven'||/E/.test(c.f)&&t==='v')return;QUICK.push([F.say({c:c,q:q},LANG),Math.round(c.k*q),Math.round(c.p*q)]);});
  F.DISHES.forEach(function(d){var x=F.dish(d,'none');if(t.indexOf(x.g)<0)return;QUICK.push([(LANG==='hi'?x.hi:x.t)+L(' (1 plate)',' (1 थाली)'),x.k,Math.round(x.p)]);});
  $('foodDB').innerHTML=QUICK.map(function(f){return '<option value="'+esc(f[0])+'">';}).join('');
}
$('fName').addEventListener('focus',quickFoods);
$('fName').addEventListener('input',function(){quickFoods();var v=this.value,f=QUICK.filter(function(x){return x[0]===v;})[0];if(f){$('fCal').value=f[1];$('fProt').value=f[2];}});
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
  if(lastPlan&&lastPlan.plain)d=null;
  $('log').innerHTML=foods.map(function(f){return '<div class="item"><span class="nm">'+esc(f.n)+'</span><span class="small">'+(+f.k||0)+L(' kcal',' कैलोरी')+'</span><button type="button" data-id="'+(+f.id||0)+'" aria-label="'+esc(L('Remove ','हटाएँ ')+f.n)+'">×</button></div>';}).join('')+
    (d?'<p class="small" style="padding-top:12px" id="sofar">'+L('Eaten so far today: ','आज अब तक: ')+nf(k)+L(' kcal, ',' कैलोरी, ')+p+L(' g protein. Your plan for the day is ',' ग्राम प्रोटीन। पूरे दिन का प्लान: ')+nf(d.totK)+L(' kcal, ',' कैलोरी, ')+d.totP+L(' g.',' ग्राम।')+'</p>':'');
}
function loadWater(){var o=load('dietai_water',0),n=0,d=null;if(typeof o==='number')n=o;else if(o&&typeof o==='object'){n=+o.n||0;d=o.date||null;}if(d&&d!==todayStr)n=0;return Math.max(0,Math.min(24,n));}
var waterN=loadWater();
function saveWater(){save('dietai_water',{date:todayStr,n:waterN});}
function waterGoal(){return lastPlan&&lastPlan.water?Math.round(lastPlan.water*4):8;}
function renderWater(){
  var g=waterGoal(),h='';
  for(var i=0;i<g;i++){var on=i<waterN;h+='<button type="button" data-w="'+i+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'" aria-label="'+L('Glass ','गिलास ')+(i+1)+'"><svg viewBox="0 0 34 44"><path class="g" d="M5 6h24l-3 32H8z" stroke-width="2" stroke-linejoin="round"/>'+(on?'<path d="M7 13q5-4 10 0t10 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>':'')+'</svg></button>';}
  $('glasses').style.setProperty('--n',g>8?Math.ceil(g/2):g);$('glasses').innerHTML=h;$('waterLbl').textContent=waterN+L(' of ',' / ')+g+L(' glasses',' गिलास');
}
$('glasses').onclick=function(e){var b=e.target.closest('button');if(!b)return;if(rollDay())renderAll();var i=+b.dataset.w;waterN=i<waterN?i:i+1;saveWater();buzz(6);renderWater();};
function loadWeights(){var a=load('dietai_weightlog',[]),o=[];if(Array.isArray(a))a.forEach(function(x){if(typeof x==='number')o.push({d:'',w:x});else if(x&&(+x.w||+x.kg))o.push({d:x.d||x.date||'',w:+x.w||+x.kg});});return o;}
var weights=loadWeights();
$('wIn').oninput=function(){this.removeAttribute('aria-invalid');$('wErr').hidden=true;};
$('wBtn').onclick=function(){
  rollDay();var box=$('wIn'),v=parseFloat(box.value);
  if(!(v>=20&&v<=400)){box.setAttribute('aria-invalid','true');$('wErr').textContent=L('Not saved. Write your weight in kilograms, a number from 20 to 400.','सेव नहीं हुआ। अपना वज़न किलो में लिखिए, 20 से 400 के बीच।');$('wErr').hidden=false;box.focus();return;}
  box.oninput();
  var l=weights[weights.length-1];if(l&&l.d===todayStr)l.w=v;else weights.push({d:todayStr,w:v});weights=weights.slice(-120);save('dietai_weightlog',weights);box.value='';
  /* The weight just logged decides, and no other. Where it no longer fits the lines in app1.js the plan changes at once: a cut stops
     in the healthy range; outside 18.5 to 40, or for a weight that the formulas do not take, amounts are not worked out at all and
     the answers about the body no longer count as confirmed. A plan that went this way never comes back by itself, also not for
     the right weight typed a minute later: only the questions, answered and confirmed again, make a new one. */
  var p=lastPlan,now=p&&bodyOf(Object.assign({},me,{weight:v})),why=now?stopFor(p.goal,now,foodOf(p)):'';
  if(p&&me.ok===1&&(!now||why)){
    if(!now||why==='light'||why==='high'){me.weight=v;$('weight').value=v;unsure();}
    else if(!p.plain){me.weight=v;$('weight').value=v;me.why={d:todayStr,c:why};save('dietai_me',me);change(settle(foodOf(p),p.goal,p.more,now));}
  }else if(p&&me.ok===0){me.weight=v;$('weight').value=v;save('dietai_me',me);} /* only what stands in the box when the questions are asked again */
  renderWeight();toast(L('Saved on this phone.','इस फ़ोन में सेव हो गया।'));
};
/* what the weight log changed, and the way to a new plan; past two kilos either way, the plates can be fitted again */
function renderWeightAsk(last){
  var a=$('wAsk'),p=lastPlan,l=weights[weights.length-1],n=p&&last?bodyOf(Object.assign({},me,{ok:1,weight:last})):null,light=last&&me.height&&last/Math.pow(me.height/100,2)<LIM.low,high=!light&&(!n||n.bmi>=LIM.high),
    off=p&&p.plain&&me.ok===0&&last,ended=p&&me.why&&me.why.d===todayStr?me.why.c:'',
    far=n&&!p.plain&&me.ok===1&&Math.abs(last-me.weight)>=2&&l.d+' '+l.w!==me.log,
    again='<button type="button" class="link" id="wAgain">'+(far?L('Want your earlier plan back? Answer again','पहले वाला प्लान चाहिए? फिर से जवाब दें'):off&&!light&&!high?L('Answer again','फिर से जवाब दें'):L('Typed it wrong? Answer again','ग़लत लिखा गया? फिर से जवाब दें'))+'</button>',
    now=p&&p.plain?L('These are ordinary home plates now.','अब ये घर की आम थालियाँ हैं।'):L('Your plates now keep you steady.','अब थालियाँ वज़न बनाए रखेंगी।'),t='';
  if(off)t=light?L('That is below the usual healthy range for your height, so Diet AI does not work out amounts any more. Please talk to a doctor or a registered dietitian.','यह आपके कद के हिसाब से सामान्य सीमा से कम है, इसलिए Diet AI अब मात्रा नहीं निकालता। किसी डॉक्टर या रजिस्टर्ड डाइटीशियन से बात कीजिए।')+' '+now
    :high?L('At this weight a doctor or a registered dietitian should plan with you, so Diet AI does not work out amounts any more.','इस वज़न पर प्लान डॉक्टर या रजिस्टर्ड डाइटीशियन के साथ बनना चाहिए, इसलिए Diet AI अब मात्रा नहीं निकालता।')+' '+now
    :now+' '+L('For amounts of your own, answer the questions again.','अपनी मात्रा के लिए सवालों के जवाब फिर से दीजिए।');
  else if(ended&&!far)t=(ended==='fine'&&n&&n.bmi<LIM.cut?L('That is in the healthy range for your height, so the fat-loss plan stops here.','यह आपके कद के हिसाब से ठीक सीमा में है, इसलिए वज़न घटाने का प्लान यहीं रुकता है।')
    :last===me.weight?L('Diet AI does not work out your earlier plan for this weight.','इस वज़न के लिए Diet AI पहले वाला प्लान नहीं निकालता।')
    :L('Your earlier plan stopped with the weight you wrote before this one.','इससे पहले लिखे वज़न पर आपका पुराना प्लान रुक गया था।'))+' '+now;
  a.hidden=!(t||far);
  if(t)a.innerHTML='<p>'+t+'</p>'+again;
  else if(far){a.innerHTML='<p>'+L('Your plates were made for '+me.weight+' kg.','आपकी थालियाँ '+me.weight+' किलो के लिए बनी थीं।')+'</p><button type="button" class="btn wide" id="wFit">'+L('Fit them to '+last+' kg','उन्हें '+last+' किलो के हिसाब से करें')+'</button>'+(ended?again:'');
    $('wFit').onclick=function(){me.weight=last;$('weight').value=last;delete me.why;save('dietai_me',me);change(settle(foodOf(p),p.goal,p.more,n));buzz(10);toast(L('Done. Your plates now fit '+last+' kg.','हो गया। थालियाँ अब '+last+' किलो के हिसाब से हैं।'));};}
  if($('wAgain'))$('wAgain').onclick=askBody;
}
function renderWeight(){
  var s=$('spark'),ws=weights.slice(-30);s.innerHTML='';s.style.display=ws.length>1?'':'none';
  renderWeightAsk(ws.length?ws[ws.length-1].w:0);if(!ws.length){$('wHint').textContent='';return;}
  var last=ws[ws.length-1].w;if(ws.length<2){$('wHint').textContent=L('Last entry: ','आख़िरी: ')+last+L(' kg',' किलो');return;}
  var lo=Math.min.apply(0,ws.map(function(p){return p.w;})),hi=Math.max.apply(0,ws.map(function(p){return p.w;}));if(hi-lo<1){var m=(hi+lo)/2;lo=m-.5;hi=m+.5;}
  s.innerHTML='<polyline points="'+ws.map(function(p,i){return (8+i*284/(ws.length-1)).toFixed(1)+','+(48-(p.w-lo)/(hi-lo)*40).toFixed(1);}).join(' ')+'" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
  $('wHint').textContent=L('Last entry: ','आख़िरी: ')+last+L(' kg. First of these: ',' किलो। इनमें पहली: ')+ws[0].w+L(' kg.',' किलो।');
}

/* ---------- pictures to share ----------
   One plate, big, in the light of its meal; or the map of kitchens. No calories, weight, goal or food rule on
   them. Made on the phone; nothing leaves it unless the person shares it. */
var PICS={};
function pic(n){return PICS[n]||(PICS[n]=new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i);};i.onerror=no;i.src=n.charAt(0)==='/'?n:picUrl(n);}));}
var FONT='Anek,"Noto Sans Devanagari",system-ui,sans-serif',LIGHTS=[['#FFD9AE','#FCE9D3'],['#BFE0EF','#E4F0F3'],['#FFBE8C','#FBE3CD'],['#161D33','#343E5E']];
function board(m){
  var c=document.createElement('canvas');c.width=1080;c.height=1350;var x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1100),n=m===3;
  g.addColorStop(0,LIGHTS[m][0]);g.addColorStop(1,LIGHTS[m][1]);x.fillStyle=g;x.fillRect(0,0,1080,1350);
  return {c:c,x:x,ink:n?'#F6F3EC':'#1D2023',soft:n?'#C6CCDA':'#3F4A52',png:function(){return new Promise(function(ok,no){c.toBlob(function(b){b?ok(b):no(new Error('no image'));},'image/png');});}};
}
function brand(b){return pic('/app-192.png').then(function(i){b.x.save();b.x.beginPath();if(b.x.roundRect)b.x.roundRect(64,1240,60,60,15);else b.x.rect(64,1240,60,60);b.x.clip();b.x.drawImage(i,64,1240,60,60);b.x.restore();b.x.font='650 38px '+FONT;b.x.fillStyle=b.ink;b.x.fillText(L('Make yours free at dietai.in','अपनी थाली मुफ़्त बनाएँ: dietai.in'),144,1283);},function(){});}
/* text in lines no wider than w; the last line that fits ends in three dots */
function lines(x,t,w,max){
  var o=[],l='';String(t).split(' ').forEach(function(p){var n=l?l+' '+p:p;if(l&&x.measureText(n).width>w){o.push(l);l=p;}else l=n;});o.push(l);
  if(o.length>max){o=o.slice(0,max);while(o[max-1].length>1&&x.measureText(o[max-1]+'…').width>w)o[max-1]=o[max-1].slice(0,-1);o[max-1]=o[max-1].replace(/[ ,;]+$/,'')+'…';}
  return o;
}
function drawPlate(x,ps,cx,cy,size){
  var P=layPlate(ps),k=size/360,g=P.glass.length;
  return Promise.all(['thali'].concat(P.food.concat(P.glass).map(function(i){return i.n;})).map(pic)).then(function(im){
    var sh=x.createRadialGradient(cx+size*.02,cy+size*.07,size*.28,cx+size*.02,cy+size*.07,size*.52);sh.addColorStop(0,'rgba(20,23,28,.5)');sh.addColorStop(.72,'rgba(20,23,28,.26)');sh.addColorStop(1,'rgba(20,23,28,0)');x.fillStyle=sh;x.fillRect(cx-size*.6,cy-size*.6,size*1.24,size*1.3);
    function one(i,img){x.save();x.translate(i.x,i.y);if(i.r)x.rotate(i.r*Math.PI/180);x.drawImage(img,-i.w/2,-i.w/2,i.w,i.w);x.restore();if(i.t){x.font='700 24px '+FONT;x.textAlign='center';x.lineWidth=5;x.lineJoin='round';x.strokeStyle='#1D2023';x.strokeText(i.t,i.x,i.y+8);x.fillStyle='#fff';x.fillText(i.t,i.x,i.y+8);x.textAlign='left';}}
    x.save();x.translate(cx-size/2,cy-size/2);x.scale(k,k);x.save();if(g){x.translate(-4,-6);x.scale(.93,.93);}
    x.drawImage(im[0],-1,-1,362,362);P.food.forEach(function(i,n){one(i,im[n+1]);});x.restore();P.glass.forEach(function(i,n){one(i,im[1+P.food.length+n]);});x.restore();
  });
}
function plateImage(){
  var m=dayOf(TODAY).meals[selSlot],st=stateFor(m,TODAY,selSlot),b=board(selSlot),x=b.x,y=1052;
  return document.fonts.ready.then(function(){return drawPlate(x,all(m),540,512,860);}).then(function(){
    x.fillStyle=b.ink;x.font='700 70px '+FONT;var tl=lines(x,titleOf(m),952,2);tl.forEach(function(t){x.fillText(t,64,y);y+=74;});
    x.fillStyle=b.soft;x.font='500 37px '+FONT;y-=16;
    lines(x,(st?L('From '+stateName(st)+'. ',stateName(st)+' से। '):'')+F.sayAll(all(m),LANG,1),952,tl.length>1?1:3).forEach(function(t){x.fillText(t,64,y);y+=46;});return brand(b);
  }).then(b.png);
}
function mapImage(){
  var n=Object.keys(kit).length,b=board(1),x=b.x,s=114;
  x.fillStyle=b.ink;x.font='700 84px '+FONT;x.fillText(L(n+' of 31 kitchens','31 में से '+n+(n===1?' रसोई':' रसोइयाँ')),64,142);x.fillStyle=b.soft;x.font='500 40px '+FONT;x.fillText(L('The states I have eaten from so far','जिन राज्यों का खाना मैंने अब तक खाया है'),64,202);
  var names=Object.keys(kit).map(function(k){return dishPic(kit[k].d)||'dal';});
  return Promise.all([document.fonts.ready].concat(names.map(pic))).then(function(im){
    var by={};Object.keys(kit).forEach(function(k,i){by[k]=im[i+1];});
    Object.keys(GRID).forEach(function(k){var X=64+(GRID[k][1]-1)*(s+6),Y=268+(GRID[k][0]-1)*(s+12),p=by[k];
      x.save();x.beginPath();if(x.roundRect)x.roundRect(X,Y,s,s,30);else x.rect(X,Y,s,s);x.fillStyle=p?'#8B7355':'rgba(255,255,255,.72)';x.fill();
      if(p){x.clip();x.drawImage(p,X+s/2-s*.89,Y+s/2-s*.89,s*1.78,s*1.78);x.fillStyle='rgba(0,0,0,.24)';x.fillRect(X,Y,s,s);}x.restore();
      x.fillStyle=p?'#fff':'#7B868E';x.font='650 38px '+FONT;x.textAlign='center';x.fillText(k,X+s/2,Y+s/2+13);x.textAlign='left';});
    return brand(b);
  }).then(b.png);
}
function sendPicture(make,name,text,as){
  if(!lastPlan)return;logEv('share_plan',{region:regionOf(lastPlan),as:as});
  make().then(function(blob){
    var file=null;try{file=new File([blob],name,{type:'image/png'});}catch(e){}
    if(file&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file],text:text}).catch(function(e){if(!e||e.name!=='AbortError')throw e;});
    var a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove();},1500);toast(L('Picture saved.','तस्वीर सेव हो गई।'));
  }).catch(function(){toast(L("This phone couldn't make the picture. The WhatsApp message still works.",'इस फ़ोन पर तस्वीर नहीं बनी। WhatsApp संदेश काम करेगा।'));});
}
function shareImage(){sendPicture(plateImage,'my-plate.png',L("On my plate today. Make yours free: ",'आज मेरी थाली में। अपनी मुफ़्त बनाएँ: ')+'https://dietai.in/?utm_source=image','image');}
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

/* ---------- the first page ---------- */
/* a plate is drawn when it comes near the screen, so its pictures are not fetched for nothing */
function whenNear(els,fn){
  if(!('IntersectionObserver' in window)){[].forEach.call(els,fn);return;}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);fn(e.target);}});},{rootMargin:'300px'});[].forEach.call(els,function(e){io.observe(e);});
}
/* the list of guides: closed lines on a phone, open columns on a computer */
(function(){var q=window.matchMedia('(min-width:900px)'),set=function(){[].forEach.call(document.querySelectorAll('.dir details'),function(d){d.open=q.matches;});};set();if(q.addEventListener)q.addEventListener('change',set);})();
whenNear(document.querySelectorAll('[data-plate]'),function(el){var d=dishById(el.dataset.plate),x=d&&(F.dish(d,el.dataset.pr||'none')||F.dish(d,'none'));if(x)el.innerHTML=plateSVG(x.ps,{s:1});});
(function(){
  var box=$('heroPlate'),cap=$('heroCap'),h=new Date().getHours(),morning=h>=4&&h<11,order='GJ PB TN WB MH KL RJ UP KA AP TS BR OD HR DL MP AS HP UK JK CG JH GA LA SK ML MN NL MZ TR AR'.split(' '),i=0,stop=false;
  function paint(s){var x=stateDish(s,morning);box.innerHTML=plateSVG(x.ps,{label:LANG==='hi'?x.hi:x.t});cap.innerHTML='<b>'+esc((LANG==='hi'?x.hi:x.t)+', '+stateName(s))+'</b><span>'+esc(F.sayAll(x.ps,LANG,1))+'</span>';}
  function pills(){[].forEach.call($('heroPick').children,function(b,n){var on=n===i;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(on){var p=$('heroPick');p.scrollTo({left:b.offsetLeft-(p.clientWidth-b.offsetWidth)/2,behavior:'smooth'});}});}
  function show(n){
    i=n;pills();var x=stateDish(order[n],morning);
    fetchPics(plateUrls(x.ps)).then(function(){
      if(i!==n)return;var o=box.firstElementChild;if(o)o.style.opacity=0;setTimeout(function(){if(i!==n)return;paint(order[n]);var s=box.firstElementChild;s.style.opacity=0;requestAnimationFrame(function(){requestAnimationFrame(function(){s.style.opacity=1;});});},o?300:0);});
  }
  $('heroPick').innerHTML=order.map(function(s,n){return '<button type="button" class="pill'+(n?'':' on')+'" aria-pressed="'+!n+'" data-n="'+n+'">'+esc(stateName(s))+'</button>';}).join('');
  $('heroPick').onclick=function(e){var b=e.target.closest('button');if(!b)return;stop=true;buzz(5);show(+b.dataset.n);};
  /* the light of the hour, as on the Today screen */
  $('hero').dataset.m=h<4||h>=19?3:h<11?0:h<16?1:2;$('bar').classList.toggle('night',h<4||h>=19);
  if(!lastPlan&&(morning||!box.firstElementChild))paint(order[0]);
  markOn();renderPrices();
  whenNear([$('kitchens')],function(){landSel='KL';landTiles();});
  whenNear([$('famDemo')],function(){
    var who=[[1,L('Dadi','दादी')],[2,L('Mummy','मम्मी')],[3,L('Papa','पापा')]],p={home:'UP',diet:'veg',rule:'none',target:2110,protein:0,lean:0,vd:[]};
    var days=who.map(function(w){return F.buildDay(Object.assign({},p,{target:SIZES[w[0]],put:{'20815-3':'dal-roti-sabzi-dahi'}}),20815).meals[3];});
    $('famDemo').innerHTML='<div class="trio">'+days.map(function(m,k){return '<div>'+disc(plateSVG(all(m),{s:1}))+'<b>'+esc(who[k][1])+'</b><span>'+all(m).slice(0,2).map(function(x){return esc(F.say(x,LANG));}).join('<br>')+'</span></div>';}).join('')+'</div>'+potHtml(days.map(function(m){return {d:{meals:[m]}};}),0);
  });
  /* the bar gets its glass, and its button, once the big button has scrolled away */
  if('IntersectionObserver' in window){var t=$('topStart');t.hidden=true;new IntersectionObserver(function(e){var gone=!e[0].isIntersecting&&e[0].boundingClientRect.top<200;t.hidden=!gone;$('bar').classList.toggle('stuck',gone);}).observe(document.querySelector('.hero [data-start]'));}
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  setInterval(function(){if(stop||document.hidden||lastPlan||!$('planner').hidden||window.scrollY>500)return;show((i+1)%(window.innerWidth<860?order.length:10));},4600);
})();

/* today's and tomorrow's pictures are kept on the phone, so the plate opens on a train or with no data left */
function keepFood(){
  if(!lastPlan||!window.caches||(navigator.connection&&navigator.connection.saveData))return;var u={};
  [TODAY,TODAY+1].forEach(function(i){dayOf(i).meals.forEach(function(m){plateUrls(all(m)).forEach(function(x){u[x]=1;u[x.replace('/food/','/food/s/')]=1;});});});
  caches.open('dietai-food-1').then(function(c){Object.keys(u).forEach(function(x){c.match(x).then(function(m){if(!m)c.add(x).catch(function(){});});});}).catch(function(){});
}
if(location.protocol==='https:')setTimeout(keepFood,6000);

/* ---------- start ---------- */
$('langLink').onclick=function(){var l=LANG==='hi'?'en':'hi';save('dietai_msg',l);save('dietai_lang',l);};
document.addEventListener('visibilitychange',function(){
  if(document.hidden)return;recheck();if(rollDay())renderAll();
  syncPremium();acctPull();if(!checkoutOpen&&readPending())checkPending({quiet:true});
});
if(lastPlan){
  document.body.classList.add('home');renderAll();toSlide(selSlot,true);tourLink();
  var to=/[?&]tab=(week|kitchens|me)\b/.exec(location.search);if(to)openTab(to[1]); /* a long press on the icon offers these */
}
else if(linkCame)askBody(L('Your kitchen is here. Your goal and your body are not in the link, so please answer those once.','आपकी रसोई आ गई। लक्ष्य और शरीर की जानकारी लिंक में नहीं होती, इसलिए एक बार यहाँ जवाब दीजिए।'));
else if(oldPlan&&oldSaid)askBody(L('We made the planner more careful, so your older plan is not shown any more. Your kitchen is still here: these last two questions make new plates.','हमने प्लानर को और सावधान बनाया है, इसलिए आपका पुराना प्लान अब नहीं दिखता। आपकी रसोई यहीं है: इन आख़िरी दो सवालों से नई थालियाँ बन जाएँगी।'));
if(!lastPlan&&/^#planner\b/.test(location.hash))openSetup({keep:1});
if(isPremium()&&!lastPlan)payMsg(L('What you paid for is open on this phone. Make your plan and your week appears.','जिसके पैसे दिए हैं, वह इस फ़ोन पर खुला है। प्लान बनाइए, आपका हफ़्ता आ जाएगा।'),'ok');
if(readPending())checkPending({quiet:true});checkTwice();light();
recheckUnlock();setTimeout(acctStart,1200);
setTimeout(function(){payHealth().then(function(on){if(on===true&&lastPlan)renderPremium();});},legacyUnlocked()||PAY.guess?0:1500);
if('serviceWorker' in navigator&&location.protocol==='https:')window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});
var deferredInstall=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredInstall=e;$('installBtn').hidden=false;});
$('installBtn').onclick=function(){if(!deferredInstall)return;deferredInstall.prompt();deferredInstall=null;$('installBtn').hidden=true;};
