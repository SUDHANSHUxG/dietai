/* Diet AI. No build step on the phone, no framework, nothing uploaded that you type. */
var F=window.FOOD;
var LANG=/^hi/.test(document.documentElement.lang)?'hi':'en';
function L(en,hi){return LANG==='hi'?hi:en;}
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function toast(msg){var t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show');},Math.max(2400,String(msg).length*60));}
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v===null?d:v;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function buzz(ms){try{if(navigator.vibrate)navigator.vibrate(ms);}catch(e){}}
function nf(n){return Math.round(n).toLocaleString('en-IN');}
function markField(id,msg){var el=$(id);if(el){el.setAttribute('aria-invalid','true');el.focus();}toast(msg);}
var STATE_HI={PB:'पंजाब',HR:'हरियाणा',DL:'दिल्ली',UP:'उत्तर प्रदेश',UK:'उत्तराखंड',HP:'हिमाचल प्रदेश',JK:'जम्मू-कश्मीर',LA:'लद्दाख',RJ:'राजस्थान',GJ:'गुजरात',MH:'महाराष्ट्र',GA:'गोवा',MP:'मध्य प्रदेश',CG:'छत्तीसगढ़',WB:'पश्चिम बंगाल',BR:'बिहार',OD:'ओडिशा',JH:'झारखंड',TN:'तमिलनाडु',KL:'केरल',KA:'कर्नाटक',AP:'आंध्र प्रदेश',TS:'तेलंगाना',AS:'असम',AR:'अरुणाचल प्रदेश',MN:'मणिपुर',ML:'मेघालय',MZ:'मिज़ोरम',NL:'नागालैंड',SK:'सिक्किम',TR:'त्रिपुरा'};
var REGION_HI={north:['उत्तर','पराठा, राजमा, साग'],south:['दक्षिण','इडली, सांभर, मछली करी'],east:['पूर्व','माछेर झोल, लिट्टी, दालमा'],west:['पश्चिम','थेपला, भाकरी, उसळ'],central:['मध्य','पोहा, दाल बाफला, फरा'],northeast:['पूर्वोत्तर','टेंगा, थुकपा, गल्हो'],pan:['पूरा भारत','थोड़ा-थोड़ा हर जगह का']};
var RULE_HI={none:['कोई ख़ास नियम नहीं','जो भी आपकी डाइट में है, सब'],jain:['जैन','प्याज़, लहसुन, आलू या ज़मीन के नीचे की सब्ज़ी नहीं'],satvik:['बिना प्याज़-लहसुन','जैसा वैष्णव, स्वामिनारायण और कई घर मानते हैं'],halal:['हलाल','लिस्ट और संदेश में मांस के साथ हलाल लिखा जाता है'],sikh:['हलाल (कुठा) मांस नहीं','जो सिख घर यह मानते हैं'],vegan:['वीगन','दूध, दही, पनीर या घी नहीं'],vrat:['व्रत का खाना','गेहूँ, चावल, दाल, प्याज़ या लहसुन नहीं']};
function stateName(c){return L(F.STATES[c],STATE_HI[c]);}
function regionName(r){return L(F.REGIONS[r].n,REGION_HI[r][0]);}
function homeName(h){return F.REGIONS[h]?(h==='pan'?regionName(h):L(F.REGIONS[h].n+' India',REGION_HI[h][0]+' भारत')):stateName(h);}
function dietName(d){return d==='veg'?L('Veg','शाकाहारी'):d==='egg'?L('Veg and egg','शाकाहारी और अंडा'):L('Non-veg','नॉन-वेज');}
function goalName(g){return g==='lose'?L('Lose fat','वज़न घटाना'):g==='gain'?L('Build muscle','मसल बनाना'):L('Stay steady','वज़न बनाए रखना');}
function ruleName(r){return L(F.RULES[r].n,RULE_HI[r][0]);}
var DOW=[['Mon','सोम'],['Tue','मंगल'],['Wed','बुध'],['Thu','गुरु'],['Fri','शुक्र'],['Sat','शनि'],['Sun','रवि']];
var DOWL=[['Monday','सोमवार'],['Tuesday','मंगलवार'],['Wednesday','बुधवार'],['Thursday','गुरुवार'],['Friday','शुक्रवार'],['Saturday','शनिवार'],['Sunday','रविवार']];
var MON=[['January','जनवरी'],['February','फ़रवरी'],['March','मार्च'],['April','अप्रैल'],['May','मई'],['June','जून'],['July','जुलाई'],['August','अगस्त'],['September','सितंबर'],['October','अक्टूबर'],['November','नवंबर'],['December','दिसंबर']];
function pickL(a){return a[LANG==='hi'?1:0];}
/* Days are counted from a Monday, so i%7 is the weekday (0 = Monday) in this phone's own time. */
var EPOCH=Date.UTC(1970,0,5);
function dayIdx(d){d=d||new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-EPOCH)/864e5);}
function idxDate(i){return new Date(EPOCH+i*864e5);}
function dateText(i,short){var d=idxDate(i);return short?d.getUTCDate()+'\u00a0'+pickL(MON[d.getUTCMonth()]).slice(0,LANG==='hi'?9:3):pickL(DOWL[i%7])+', '+d.getUTCDate()+'\u00a0'+pickL(MON[d.getUTCMonth()]);}
var TODAY=dayIdx();

/* ---------- what is saved on this phone ---------- */
function regionOf(p){return F.REGIONS[p.home]?p.home:F.REGION_OF[p.home];}
var lastPlan=load('dietai_plan',null);
/* Plans from before this version hold no goal, height or protein minimum, so they can't be held against today's safety
   rules: none is shown. Their region and diet are kept as answers, and six questions make a new one. */
var oldPlan=false,oldSaid=null;
if(lastPlan&&!(lastPlan.ck===1&&lastPlan.v===3)){oldSaid={home:lastPlan.region,diet:lastPlan.diet};dropPlan();oldPlan=true;}
if(lastPlan&&(!(F.REGIONS[lastPlan.home]||F.STATES[lastPlan.home])||!F.RULES[lastPlan.rule]||!(lastPlan.target>=1200&&lastPlan.target<=9000))){lastPlan=null;}
function dropPlan(){
  try{if(lastPlan&&localStorage.getItem('dietai_target')===String(lastPlan.target))localStorage.removeItem('dietai_target');localStorage.removeItem('dietai_plan');}catch(e){}
  lastPlan=null;
}
var eaten=load('dietai_eaten',{}),kit=load('dietai_kitchens',{}),me=load('dietai_me',{});
Object.keys(eaten).forEach(function(k){if(+k<TODAY-60)delete eaten[k];});

/* ---------- the questions ---------- */
var form={home:null,diet:null,rule:null,vd:[],no:[],goal:null,sex:me.sex||null};
if(oldSaid){if(F.REGIONS[oldSaid.home])form.home=oldSaid.home;if(/^(veg|egg|nonveg)$/.test(oldSaid.diet))form.diet=oldSaid.diet;}
if(lastPlan){form.home=lastPlan.home;form.diet=lastPlan.diet;form.rule=lastPlan.rule;form.vd=(lastPlan.vd||[]).slice();form.no=(lastPlan.no||[]).slice();form.goal=lastPlan.goal;}
var given={},wantTour=0;
/* Guides link here as /?state=KL&rule=jain#planner, already answered. Unknown values are ignored. */
(function(){
  var q;try{q=new URLSearchParams(location.search);}catch(e){return;}
  var s=(q.get('state')||'').toUpperCase(),r=q.get('region'),d=q.get('diet'),g=q.get('goal'),u=q.get('rule');
  if(F.STATES[s]){form.home=s;given.home=given.state=1;}else if(r&&F.REGIONS[r]){form.home=r;given.home=1;if(r==='pan')given.state=1;}
  if(/^(veg|egg|nonveg)$/.test(d||'')){form.diet=d;given.diet=1;}
  if(/^(lose|maintain|gain)$/.test(g||'')){form.goal=g;given.goal=1;}
  if(u&&F.RULES[u])presetRule(u);
  if(q.get('tour')==='1')wantTour=1;
})();
function presetRule(u){
  if(u==='vrat'){form.vrat=1;if(form.diet==='veg'&&(form.rule==='jain'||form.rule==='vegan'))form.rule='none';return;}
  if(u==='days'){form.diet='nonveg';form.rule='none';form.vd=[1];given.diet=1;return;}
  form.rule=u;given.rule=1;
  if(F.RULES[u].veg){form.diet='veg';given.diet=1;form.vd=[];}
  else if(F.RULES[u].meat){form.diet='nonveg';given.diet=1;given.rule=0;}
}
var STEPS=['home','state','diet','rule','goal','body'],stepNow='home',stepBackTo=[];
function nextStep(from){
  for(var i=STEPS.indexOf(from)+1;i<STEPS.length;i++){var s=STEPS[i];
    if(s==='state'&&(form.home==='pan'||given.state))continue;
    if(given[s]&&s!=='body')continue;return s;}
  return 'body';
}
function showStep(s,back){
  stepNow=s;var box=$('planner');box.classList.toggle('rev',!!back);
  [].forEach.call(document.querySelectorAll('.step'),function(el){el.hidden=el.dataset.step!==s;});
  if(s==='state')drawStates();if(s==='rule')drawRules();if(s==='goal')drawGoals();
  $('steps').scrollTop=0;
  var pc=Math.round((STEPS.indexOf(s)+1)/(STEPS.length+.4)*100);$('prog').firstElementChild.style.width=pc+'%';$('prog').setAttribute('aria-valuenow',pc);
  var h=document.querySelector('.step[data-step="'+s+'"] h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});h.style.outline='none';}
}
/* The phone's Back button. Every question and every tab a person opens is a stop of its own: Back goes one question back,
   then closes the questions, then returns to Today, and only then leaves. */
var qStops=0,tStop=0,popped=0,afterPop=null;
function addStop(st){try{history.scrollRestoration='manual';history.pushState(st,'');return 1;}catch(e){return 0;}}
function dropStops(n){if(!n)return;popped++;try{history.go(-n);}catch(e){popped--;}}
window.addEventListener('popstate',function(e){
  if(popped){popped--;if(!popped&&afterPop){afterPop();afterPop=null;}return;}
  var st=e.state||{},q=st.q||0;
  while(qStops>q){qStops--;stepBack();}
  if(tStop&&!st.t&&!q){tStop=0;if(lastPlan&&curTab!=='today'&&!checkoutOpen)openTab('today');}
});
function go(from){stepBackTo.push(from);showStep(nextStep(from));if(qStops)qStops+=addStop({q:qStops+1,t:tStop});}
function stepBack(){if(stepBackTo.length)showStep(stepBackTo.pop(),true);else closeSetup();}
function openSetup(opt){
  opt=opt||{};stepBackTo=[];$('planner').hidden=false;document.body.style.overflow='hidden';
  if(lastPlan&&!opt.keep)given={};
  $('lowStop').hidden=$('shortStop').hidden=true;drawHome();markOn();
  showStep(nextStep('')||'home');if(!qStops)qStops=addStop({q:1,t:tStop});
}
function closeSetup(){$('planner').hidden=true;document.body.style.overflow='';$('making').hidden=true;var n=qStops;qStops=0;dropStops(n);}
function optBtn(attr,val,on,b,d,pre){return '<button type="button" data-'+attr+'="'+val+'" class="'+(on?'on':'')+'" aria-pressed="'+!!on+'">'+(pre||'')+'<span><b>'+esc(b)+'</b>'+(d?'<span class="d">'+esc(d)+'</span>':'')+'</span></button>';}
/* the state's own plate beside its name; no state: the plate most homes know */
function platePic(s){var x=s?stateDish(s):F.dish(dishById('dal-roti-sabzi-dahi'),'none');return '<div class="pic disc">'+plateSVG(x.ps,{s:1})+'</div>';}
/* the same dal, roti and sabzi, as much of it as each goal means */
function drawGoals(){
  [['lose',1450],['maintain',2000],['gain',2700]].forEach(function(g){var b=document.querySelector('[data-goal='+g[0]+']');if(b.querySelector('.pic'))return;
    var m=F.buildDay({home:'pan',diet:'veg',rule:'none',vd:[],target:g[1],protein:0,put:{'0-1':'dal-roti-sabzi-dahi'}},0).meals[1];b.insertAdjacentHTML('afterbegin','<div class="pic disc">'+plateSVG(all(m),{s:1})+'</div>');});
}
function drawHome(){
  var cur=form.home&&(F.REGIONS[form.home]?form.home:F.REGION_OF[form.home]);
  $('regionSeg').innerHTML=['north','south','east','west','central','northeast','pan'].map(function(r){
    var R=F.REGIONS[r],names=r==='pan'?L('Mixed kitchens, or you moved cities','मिली-जुली रसोई, या शहर बदला है'):R.st.map(stateName).slice(0,4).join(', ')+(R.st.length>4?L(' and more',' और भी'):'');
    return optBtn('region',r,cur===r,regionName(r),names,platePic(r==='pan'?null:R.st[r==='west'?1:0]));}).join('');
}
function drawStates(){
  var r=F.REGIONS[form.home]?form.home:F.REGION_OF[form.home];
  $('stateSeg').innerHTML=F.REGIONS[r].st.map(function(s){return optBtn('state',s,form.home===s,stateName(s),'',platePic(s));}).join('')+optBtn('state',r,false,L('All of these','ये सभी'),'',platePic(null));
}
function drawRules(){
  var list=form.diet==='veg'?['none','jain','satvik','vegan']:form.diet==='egg'?['none','satvik']:['none','satvik','halal','sikh'];
  if(list.indexOf(form.rule)<0)form.rule='none';
  $('ruleSeg').innerHTML=list.map(function(r){return optBtn('rule',r,form.rule===r,ruleName(r),L(F.RULES[r].s,RULE_HI[r][1]));}).join('');
  $('dayBlock').hidden=form.diet==='veg';
  $('daySeg').innerHTML=DOW.map(function(d,i){var on=form.vd.indexOf(i)>=0;return '<button type="button" data-d="'+i+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'" aria-label="'+pickL(DOWL[i])+'">'+pickL(d)+'</button>';}).join('');
  $('noSeg').innerHTML=noChips(form.diet,form.no,form.rule);
  var b=$('b12Note'),by=$(form.rule==='vegan'?'ruleSeg':'noSeg');b.hidden=!noB12(form.diet,form.rule,form.no);b.textContent=b12Text();if(b.previousElementSibling!==by)by.insertAdjacentElement('afterend',b); /* next to the choice that brought it up */
}
/* Plants hold no vitamin B12 of their own (NIH Office of Dietary Supplements, vitamin B12). Whoever has no milk, egg, fish
   or meat left on the plate is told so, where they choose it and under You. */
function noB12(diet,rule,no){
  function has(k){return no.indexOf(k)<0;}
  return !(rule!=='vegan'&&has('milk')||diet!=='veg'&&has('egg')||diet==='nonveg'&&(has('chicken')||has('mutton')||has('fish')));
}
function b12Text(){return L('Without milk, eggs, fish or meat there is almost no vitamin B12 on the plate. Ask a doctor about a B12 supplement or fortified food.','दूध, अंडे, मछली या मांस के बिना थाली में विटामिन B12 लगभग नहीं होता। B12 की गोली या B12 मिलाए हुए खाने के बारे में डॉक्टर से पूछिए।');}
/* foods somebody never eats: a choice for each kind that their diet could bring */
function noList(diet,rule){return Object.keys(F.NEVER).filter(function(k){return !(diet!=='nonveg'&&/^(egg|chicken|mutton|fish)$/.test(k)||rule==='jain'&&/^(potato|brinjal|mushroom)$/.test(k)||rule==='vegan'&&k==='milk');});}
function noChips(diet,no,rule){return noList(diet,rule).map(function(k){var on=no.indexOf(k)>=0;return '<button type="button" class="chip'+(on?' on':'')+'" data-no="'+k+'" aria-pressed="'+on+'">'+esc(pickL(F.NEVER[k]))+'</button>';}).join('');}
function flipNo(no,k){var at=no.indexOf(k);if(at>=0)no.splice(at,1);else no.push(k);return no;}
function markOn(){
  [['dietSeg','diet'],['goalSeg','goal'],['sexSeg','sex']].forEach(function(x){[].forEach.call($(x[0]).children,function(b){var on=form[x[1]]===b.dataset[x[1]];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});});
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('button');if(!b)return;var d=b.dataset;
  if('start' in d){given={};if(d.rule)presetRule(d.rule);if(d.home){form.home=d.home;given.home=given.state=1;}openSetup({keep:1});return;}
  if(b.closest('#regionSeg')){form.home=d.region;delete given.state;buzz(6);drawHome();go('home');}
  else if(b.closest('#stateSeg')){form.home=d.state;buzz(6);go('state');}
  else if(b.closest('#dietSeg')){form.diet=d.diet;if(form.diet==='veg')form.vd=[];buzz(6);markOn();go('diet');}
  else if(b.closest('#ruleSeg')){form.rule=d.rule;buzz(6);drawRules();}
  else if(b.closest('#noSeg')){flipNo(form.no,d.no);buzz(6);drawRules();}
  else if(b.closest('#daySeg')){var n=+d.d,at=form.vd.indexOf(n);if(at>=0)form.vd.splice(at,1);else if(form.vd.length<6)form.vd.push(n);form.vd.sort();buzz(6);drawRules();}
  else if(b.closest('#goalSeg')){form.goal=d.goal;$('lowStop').hidden=$('shortStop').hidden=true;buzz(6);markOn();go('goal');}
  else if(b.closest('#sexSeg')){form.sex=d.sex;markOn();}
});
$('ruleNext').onclick=function(){go('rule');};
$('stepBack').onclick=function(){if(stepBackTo.length){stepBack();if(qStops>1){qStops--;dropStops(1);}}else closeSetup();};
$('stepClose').onclick=closeSetup;
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('planner').hidden)closeSetup();});

/* Height in feet and inches first: most people here know "5 ft 7", not "170 cm". */
var hUnit=load('dietai_hunit2','ft');
function setHUnit(u,keep){
  if(!keep&&u!==hUnit){
    if(u==='cm'){var c=ftInToCm();if(c)$('height').value=c;}
    else{var cm=parseFloat($('height').value);if(cm){var tot=Math.round(cm/2.54);$('hFt').value=Math.floor(tot/12);$('hIn').value=tot%12;}}
  }
  hUnit=u;save('dietai_hunit2',u);$('height').hidden=u!=='cm';$('ftin').hidden=u!=='ft';
  [['uFt','ft'],['uCm','cm']].forEach(function(x){$(x[0]).classList.toggle('on',u===x[1]);$(x[0]).setAttribute('aria-pressed',u===x[1]);});
}
function ftInToCm(){var f=parseFloat($('hFt').value)||0,i=parseFloat($('hIn').value)||0;return f?Math.round(f*30.48+i*2.54):0;}
$('uFt').onclick=function(){setHUnit('ft');};$('uCm').onclick=function(){setHUnit('cm');};setHUnit(hUnit,true);
if(me.age)$('age').value=me.age;if(me.weight)$('weight').value=me.weight;if(me.act)$('activity').value=me.act;
if(me.height){$('height').value=me.height;var tIn=Math.round(me.height/2.54);$('hFt').value=Math.floor(tIn/12);$('hIn').value=tIn%12;}

/* Adult formulas only. 18.5 is the WHO and Indian cut-off for underweight; calories are not cut below a BMI of 20, so
   nobody is led up to that line. The check comes before any sum, clears whatever was on screen or saved, and shows no number. */
var MIN_AGE=18,UNDER_BMI=18.5,MIN_LOSS_BMI=20,LIGHT_BMI=23,PROTEIN={lose:1.2,maintain:1,gain:1.6},PROTEIN_MORE=1.6,PROTEIN_MIN=.83;
function fieldOk(id,v,lo,hi,msg){if(!(v>=lo&&v<=hi)){markField(id,msg);return false;}return true;}
function readBody(){
  ['age','height','weight','hFt','hIn'].forEach(function(id){$(id).removeAttribute('aria-invalid');});
  if(!form.sex){toast(L('Choose female or male. The formula needs it.','महिला या पुरुष चुनिए। फ़ॉर्मूले को इसकी ज़रूरत है।'));return null;}
  var age=parseFloat($('age').value),w=parseFloat($('weight').value);
  if(!fieldOk('age',age,MIN_AGE,100,age<MIN_AGE?L("These formulas are for adults. If you're under 18, please ask a doctor or dietitian, because growing bodies need different amounts.",'ये फ़ॉर्मूले बड़ों के लिए हैं। अगर आप 18 से कम हैं, तो डॉक्टर या डाइटीशियन से पूछिए।'):L('Enter an age from 18 to 100.','18 से 100 के बीच उम्र लिखिए।')))return null;
  if(!fieldOk('weight',w,30,300,L('Weight looks off. Enter it in kilograms, like 68.','वज़न ठीक नहीं लग रहा। किलो में लिखिए, जैसे 68।')))return null;
  if(hUnit==='ft'){
    var fs=$('hFt').value.trim(),is=$('hIn').value.trim(),fv=Number(fs),iv=is===''?0:Number(is);
    /* "5.7" is how many people write 5 ft 7; as 5.7 feet it would be 174 cm, not 170. Ask, don't guess. */
    if(fs===''||fv%1!==0||fv<3||fv>7){markField('hFt',L('Put feet in the first box and inches in the second, like 5 and 7.','पहले खाने में फ़ुट और दूसरे में इंच लिखिए, जैसे 5 और 7।'));return null;}
    if(iv%1!==0||iv<0||iv>11){markField('hIn',L('Inches go from 0 to 11.','इंच 0 से 11 के बीच होते हैं।'));return null;}
    $('height').value=ftInToCm();
  }
  var h=parseFloat($('height').value);
  if(!fieldOk(hUnit==='ft'?'hFt':'height',h,120,230,L('Height looks off. Please check it.','कद ठीक नहीं लग रहा। फिर से देखिए।')))return null;
  var bmi=w/Math.pow(h/100,2);
  if(bmi<12||bmi>80){markField('weight',L("Those height and weight numbers don't fit together. Please check both.",'कद और वज़न आपस में मेल नहीं खाते। दोनों फिर से देखिए।'));return null;}
  return {age:age,h:h,w:w,bmi:bmi,act:parseFloat($('activity').value)||1.375};
}
/* Mifflin-St Jeor, then 500 below or 300 above. Somebody who is already in the healthy range for Indians (BMI under 23)
   gets half that cut, so a light person is not led below the line. Protein aims for 1.2 g per kg when losing fat, 1 when
   steady and 1.6 when building (or when more is asked for), on adjusted weight above BMI 25 and never over
   35% of calories. No day is planned under 0.83 g per kg, the ICMR-NIN figure for adults: the engine changes dishes or adds
   a little food until it is over it, and a plan where that can't be done is not made. */
function work(b,goal,sex,more){
  var bmr=10*b.w+6.25*b.h-5*b.age+(sex==='male'?5:-161),tdee=bmr*b.act,light=goal==='lose'&&b.bmi<LIGHT_BMI?1:0,t=goal==='lose'?tdee-(light?250:500):goal==='gain'?tdee+300:tdee;
  var floor=sex==='male'?1500:1200,floored=t<floor;if(floored)t=floor;t=Math.round(t/10)*10;
  var ref=b.w;if(b.bmi>25){var ideal=25*Math.pow(b.h/100,2);ref=ideal+.4*(b.w-ideal);}
  var p=Math.min(Math.round((more?PROTEIN_MORE:PROTEIN[goal]||1)*ref),Math.round(t*.35/4));
  return {target:t,protein:p,pmore:Math.min(Math.round(PROTEIN_MORE*ref),Math.round(t*.35/4)),pmin:Math.round(PROTEIN_MIN*ref),tdee:Math.round(tdee),floored:floored,light:light,water:Math.min(6,Math.max(2,Math.round(b.w*35/250)*.25))};
}
/* the same answers for a new weight, from the weight log */
function refit(w,goal){
  var b={age:me.age,h:me.height,w:w,bmi:w/Math.pow(me.height/100,2),act:+me.act||1.375},p=lastPlan,r=work(b,goal,me.sex,p.more);
  ['target','protein','pmin','pmore','water','tdee','floored','light'].forEach(function(k){p[k]=r[k];});p.pusual=work(b,goal,me.sex,0).protein;
  p.goal=form.goal=goal;p.at=Date.now();save('dietai_plan',p);me.weight=w;save('dietai_me',me);$('weight').value=w;renderAll();accountTouch();
}
function generatePlan(quick){
  var b=readBody();if(!b)return false;
  if(form.goal==='lose'&&b.bmi<MIN_LOSS_BMI){stopLowWeight(b.bmi);return false;}
  $('lowStop').hidden=$('shortStop').hidden=true;
  var more=lastPlan&&lastPlan.more&&form.goal!=='gain'?1:0,r=work(b,form.goal||'maintain',form.sex,more);
  var p={v:3,ck:1,home:form.home||'pan',diet:form.diet||'veg',rule:form.rule||'none',vd:form.diet==='veg'?[]:form.vd.slice(),no:form.no.filter(function(k){return noList(form.diet||'veg',form.rule).indexOf(k)>=0;}),goal:form.goal||'maintain',target:r.target,protein:r.protein,pmin:r.pmin,pmore:r.pmore,more:more,water:r.water,tdee:r.tdee,floored:r.floored,light:r.light,sw:{},put:{},vr:{}};
  if(shortDays(p)){stopShort(p,b);return false;}
  me={sex:form.sex,age:b.age,height:b.h,weight:b.w,act:$('activity').value};save('dietai_me',me);lastPlan=p;
  if(form.vrat){if(canVrat())lastPlan.vr[TODAY]=1;form.vrat=0;}
  homeFirst();lastPlan.at=Date.now();
  save('dietai_plan',lastPlan);oldPlan=false;try{localStorage.setItem('dietai_target',String(r.target));}catch(e){}
  /* The state and the food rule are not counted: a food rule can say what someone believes. */
  logEv('plan_generated',{region:regionOf(lastPlan),diet:lastPlan.diet,goal:lastPlan.goal,target:r.target});
  if(quick===true){enter();return true;}
  making();return true;
}
/* The first plates somebody sees are from their own state, whatever day of the week they start on. */
function homeFirst(){
  var h=lastPlan.home;if(!F.STATES[h]||lastPlan.vr[TODAY])return;
  var d=F.buildDay(lastPlan,TODAY),on={};d.meals.forEach(function(m){on[m.id]=1;});
  [[nextSlot()],[1],[3]].forEach(function(x){
    var s=x[0],m=d.meals[s];if(m.st.indexOf(h)>=0||lastPlan.put[TODAY+'-'+s])return;
    var tags=F.tagsFor(lastPlan.diet,d.free),c=F.DISHES.filter(function(q){if(q.st[0]!==h||q.s.indexOf(F.SLOTS[s][1])<0||on[q.id])return false;var y=F.dish(q,lastPlan.rule);return y&&tags.indexOf(y.g)>=0&&!F.hasRefused(y,lastPlan.no);})[0];
    if(c){lastPlan.put[TODAY+'-'+s]=c.id;on[c.id]=1;}
  });
}
/* one fasting day at a time; Jain, vegan, halal and Sikh homes keep their fasts by other rules */
function canVrat(){return lastPlan&&/^(none|satvik)$/.test(lastPlan.rule)&&F.vratOk(lastPlan);}
function stopLowWeight(bmi){
  dropPlan();document.body.classList.remove('home');$('shortStop').hidden=true;
  $('lowWhy').textContent=bmi<UNDER_BMI?L('Your weight is already below the usual healthy range for your height. Choose a plan that keeps you steady, or one that builds you up.','आपका वज़न आपके कद के हिसाब से सामान्य सीमा से पहले ही कम है। वज़न बनाए रखने या बढ़ाने वाला प्लान चुनिए।')
    :L('Your weight is at the light end of the healthy range for your height, so Diet AI does not cut calories here. Choose a plan that keeps you steady, or one that builds muscle.','आपका वज़न आपके कद के हिसाब से ठीक सीमा के हल्के सिरे पर है, इसलिए Diet AI यहाँ कैलोरी नहीं घटाता। वज़न बनाए रखने या मसल बनाने वाला प्लान चुनिए।');
  var b=$('lowStop');b.hidden=false;b.focus({preventScroll:true});b.scrollIntoView({behavior:'smooth',block:'center'});
}
$('lowSteady').onclick=function(){form.goal='maintain';generatePlan();};
$('lowGain').onclick=function(){form.goal='gain';generatePlan();};
/* How many of the next fourteen days would stay under the minimum for protein, whatever the engine tries. Fasting days are the
   person's own choice and are said on the day. */
function shortDays(p){var n=0;for(var i=TODAY;i<TODAY+14;i++)try{var d=F.buildDay(p,i);if(d.low&&!d.vrat)n++;}catch(e){n++;}return n;}
/* such a plan is not made: the page says why, and what would make it possible */
function stopShort(p,b){
  $('lowStop').hidden=true;
  var no=p.no||[],back=no.filter(function(k){var q={},z;for(z in p)q[z]=p[z];q.no=p.no.filter(function(x){return x!==k;});return !shortDays(q);}),h='';
  $('shortWhy').textContent=no.length?L('With all of these foods left out, a day would hold less protein than a healthy adult needs. '+(back.length?'Letting one of them back in is enough:':'More than one of them has to come back:'),'इतनी चीज़ें हटाने के बाद दिन में उतना प्रोटीन नहीं बचता जितना एक स्वस्थ बड़े को चाहिए। '+(back.length?'इनमें से एक चीज़ वापस रखना काफ़ी है:':'इनमें से एक से ज़्यादा चीज़ें वापस रखनी होंगी:'))
    :L('At this number of calories a day would hold less protein than a healthy adult needs.','इतनी कैलोरी में दिन में उतना प्रोटीन नहीं बनता जितना एक स्वस्थ बड़े को चाहिए।');
  if(!back.length)h='<button type="button" class="btn sm" data-letin="*">'+(no.length?L('Let them all back in','सब वापस रखें'):L('Keep my weight steady','वज़न बनाए रखें'))+'</button>';
  back.forEach(function(k){h+='<button type="button" class="btn sm" data-letin="'+k+'">'+esc(L('Let '+pickL(F.NEVER[k]).toLowerCase()+' back in',pickL(F.NEVER[k])+' वापस रखें'))+'</button>';});
  $('shortFix').innerHTML=h;$('shortStop').hidden=false;$('shortStop').focus({preventScroll:true});$('shortStop').scrollIntoView({behavior:'smooth',block:'center'});
}
$('shortFix').onclick=function(e){var k=e.target.dataset.letin;if(!k)return;if(k==='*'){if(form.no.length)form.no=[];else form.goal='maintain';}else form.no=form.no.filter(function(x){return x!==k;});drawRules();$('shortStop').hidden=true;generatePlan();};
$('makeBtn').onclick=function(){generatePlan();};
/* A second to show what is really happening: these are the steps the plan just went through. */
function making(){
  var p=lastPlan,li=[L('Dishes from ','व्यंजन: ')+homeName(p.home)];
  if(p.rule==='jain')li.push(L('Onion, garlic and roots left out','प्याज़, लहसुन और जड़ वाली सब्ज़ियाँ हटाईं'));
  else if(p.rule==='satvik')li.push(L('Onion and garlic left out','प्याज़ और लहसुन हटाए'));
  else if(p.rule==='vegan')li.push(L('Milk, curd and ghee left out','दूध, दही और घी हटाए'));
  else if(p.rule==='halal')li.push(L('Halal meat only','सिर्फ़ हलाल मांस'));
  else if(p.rule==='sikh')li.push(L('No halal meat','हलाल मांस नहीं'));
  if(p.no&&p.no.length)li.push(L('Never: ','कभी नहीं: ')+p.no.map(function(k){return pickL(F.NEVER[k]).toLowerCase();}).join(', '));
  if(p.vd.length)li.push(L('Veg on ','शाकाहारी: ')+p.vd.map(function(d){return pickL(DOWL[d]);}).join(', '));
  li.push(L('Portions cut to ','मात्रा ')+nf(p.target)+L(' kcal',' कैलोरी के हिसाब से'));
  var m=$('making');m.hidden=false;
  var d=F.buildDay(p,TODAY).meals[1];m.querySelector('.pl').innerHTML=plateSVG(d.ps,{cls:'pop'});
  m.querySelector('ul').innerHTML=li.map(function(t,i){return '<li style="animation-delay:'+(i*.32)+'s">'+esc(t)+'</li>';}).join('');
  setTimeout(enter,li.length*320+420);
}
