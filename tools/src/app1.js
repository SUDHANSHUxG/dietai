/* Diet AI. No build step on the phone, no framework, nothing uploaded that you type. */
var F=window.FOOD;
var LANG=/^hi/.test(document.documentElement.lang)?'hi':'en';
function L(en,hi){return LANG==='hi'?hi:en;}
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function toast(msg){var t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show');},Math.max(2400,String(msg).length*60));}
var mine={}; /* what this page last read or wrote, so that it notices when another tab changed it */
function load(k,d){try{var s=localStorage.getItem(k),v=JSON.parse(s||'null');mine[k]=s;return v===null?d:v;}catch(e){return d;}}
function save(k,v){try{var s=JSON.stringify(v);localStorage.setItem(k,s);mine[k]=s;}catch(e){}}
function moved(k){try{return k in mine&&localStorage.getItem(k)!==mine[k];}catch(e){return false;}}
function buzz(ms){try{if(navigator.vibrate)navigator.vibrate(ms);}catch(e){}}
function nf(n){return Math.round(n).toLocaleString('en-IN');}
function markField(id,msg){var el=$(id);if(el){el.setAttribute('aria-invalid','true');el.focus();}toast(msg);}
var STATE_HI={PB:'पंजाब',HR:'हरियाणा',DL:'दिल्ली',UP:'उत्तर प्रदेश',UK:'उत्तराखंड',HP:'हिमाचल प्रदेश',JK:'जम्मू-कश्मीर',LA:'लद्दाख',RJ:'राजस्थान',GJ:'गुजरात',MH:'महाराष्ट्र',GA:'गोवा',MP:'मध्य प्रदेश',CG:'छत्तीसगढ़',WB:'पश्चिम बंगाल',BR:'बिहार',OD:'ओडिशा',JH:'झारखंड',TN:'तमिलनाडु',KL:'केरलम',KA:'कर्नाटक',AP:'आंध्र प्रदेश',TS:'तेलंगाना',AS:'असम',AR:'अरुणाचल प्रदेश',MN:'मणिपुर',ML:'मेघालय',MZ:'मिज़ोरम',NL:'नागालैंड',SK:'सिक्किम',TR:'त्रिपुरा'};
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
/* Two parts make a plan: the answers about food, and a body. Its numbers are never believed from storage, from a link or from an
   account. They are worked out again, from the body answers given on this phone, every time the page opens. */
var me=load('dietai_me',{}),eaten=load('dietai_eaten',{}),kit=load('dietai_kitchens',{});if(!me||typeof me!=='object')me={};
Object.keys(eaten).forEach(function(k){if(+k<TODAY-60)delete eaten[k];});

/* ---------- who gets amounts worked out for their own body ----------
   Healthy adults, inside these lines. Everybody else sees ordinary home plates, and is told why and who can help.
   Fat loss: BMI from 23, where overweight begins for Indian adults (Indian consensus 2009), to 40; age 18 to 64 (ESPEN: diets
   that reduce weight are not for older people in general); and not in a kitchen that leaves out a lot: Jain, vegan, or two
   everyday sources of protein. Such a kitchen is also not planned under 1,500 kcal. These wait for a dietitian's reading.
   Building: BMI 20 to 30, because whoever is lighter should first know why. Steady: BMI 18.5 to 40. The lines may be made tighter,
   never looser, without that reading. */
var LIM={age:18,low:18.5,near:20,cut:23,gain:30,high:40,cutAge:65,narrow:1500},VRAT=/*flag:vrat*/false;
var PROTEIN={lose:1.2,maintain:1,gain:1.6},PROTEIN_MORE=1.6,PROTEIN_MIN=.83,PROTEIN_OLD=1,ACTS=[1.2,1.375,1.55,1.725,1.9];
/* three adult plates, from the calories ICMR-NIN gives for Indian adults (2020): a woman who mostly sits (1,660), a man who mostly
   sits or a woman on her feet (2,110 and 2,130), a man on his feet (2,710). Least protein: 0.83 g for each of their 55 or 65 kg */
var SIZES=[0,1660,2110,2710],SIZE_P=[0,46,54,54];
/* the answers about food, one by one; what does not exist is dropped */
function foodOf(x){
  if(!x||typeof x!=='object'||!(F.REGIONS[x.home]||F.STATES[x.home]))return null;
  var d=/^(veg|egg|nonveg)$/.test(x.diet)?x.diet:'veg',q=Object.prototype.hasOwnProperty.call(F.RULES,x.rule)&&x.rule!=='vrat'?x.rule:'none';
  if(F.RULES[q].veg)d='veg';if(F.RULES[q].meat&&d!=='nonveg')q='none';var can=noList(d,q);
  return {home:x.home,diet:d,rule:q,vd:d==='veg'||!Array.isArray(x.vd)?[]:x.vd.filter(function(n,i,a){return n>=0&&n<7&&n%1===0&&a.indexOf(n)===i;}).slice(0,6),
    no:Array.isArray(x.no)?x.no.filter(function(k,i,a){return can.indexOf(k)>=0&&a.indexOf(k)===i;}):[]};
}
/* the answers about the body: complete, possible, an adult's, and with the line about health ticked. Anything else is null */
function bodyOf(m){
  var a=+m.age,h=+m.height,w=+m.weight,act=+m.act,b=w/Math.pow(h/100,2);
  if(m.ok!==1||(m.sex!=='male'&&m.sex!=='female')||!(a>=LIM.age&&a<=100)||!(h>=120&&h<=230)||!(w>=30&&w<=300)||ACTS.indexOf(act)<0||!(b>=12&&b<=80))return null;
  return {age:a,h:h,w:w,bmi:b,act:act,sex:m.sex};
}
/* how many everyday sources of protein a home leaves out; chicken, mutton and fish are one, gone when all three are */
function leftOut(f){
  var no=f.no,n=f.rule==='vegan'?1:0,out=function(k){return no.indexOf(k)>=0;};
  ['milk','soya','nuts','wheat'].forEach(function(k){if(out(k))n++;});if(f.diet!=='veg'&&out('egg'))n++;if(f.diet==='nonveg'&&out('chicken')&&out('mutton')&&out('fish'))n++;return n;
}
function narrow(f){return f.rule==='jain'||f.rule==='vegan'||leftOut(f)>1;}
/* why no amounts are worked out for this body, goal and kitchen; empty when nothing stands in the way */
function stopFor(goal,b,f){
  if(b.bmi<LIM.low)return 'light';if(b.bmi>=LIM.high)return 'high';
  if(goal==='lose')return narrow(f)?'narrow':b.bmi<LIM.cut?'fine':b.age>=LIM.cutAge?'older':'';
  if(goal==='gain'&&b.bmi>=LIM.gain)return 'heavy';if(goal==='gain'&&b.bmi<LIM.near)return 'near';
  return narrow(f)&&work(b,goal,0).target<LIM.narrow?'small':'';
}
/* a plan for this body, or the reason there is none */
function fit(f,goal,more,b){
  goal=/^(lose|gain)$/.test(goal)?goal:'maintain';var why=stopFor(goal,b,f);if(why)return {stop:why};
  var p=Object.assign({v:4,goal:goal,more:goal!=='gain'&&more?1:0,sw:{},put:{},from:{},vr:{}},f,work(b,goal,goal!=='gain'&&more));
  return shortDays(p)?{stop:'short'}:{p:p};
}
/* ordinary home plates: one of the three adult sizes, nothing worked out for a body, no calories or protein on the screen */
function plainPlan(f,z){z=z>=1&&z<=3?+z:2;return Object.assign({v:4,plain:1,z:z,goal:'',target:SIZES[z],protein:0,pmin:SIZE_P[z],pmore:0,more:0,water:2,tdee:0,sw:{},put:{},from:{},vr:{}},f);}
/* the same goal if it is still allowed, else steady, else ordinary plates */
function settle(f,goal,more,b){var q=fit(f,goal,more,b);if(!q.p&&goal!=='maintain')q=fit(f,'maintain',more,b);return q.p||plainPlan(f,b.sex==='male'?2:1);}
/* what a person did with a plan stays with it: swaps, dishes put on a day, the day it was made */
function carry(p,o){['sw','put','from'].forEach(function(k){if(o[k]&&typeof o[k]==='object')p[k]=o[k];});p.at=o.at||0;if(shortDays(p)){p.sw={};p.put={};p.from={};}return p;}
/* How many of the next fourteen days would hold too little protein, whatever the engine tries. */
function shortDays(p){var n=0;for(var i=TODAY;i<TODAY+14;i++)try{if(F.buildDay(p,i).low)n++;}catch(e){n++;}return n;}
var oldPlan=false,oldSaid=null,lastPlan=readPlan();
function readPlan(){
  var p=load('dietai_plan',null);if(!p||typeof p!=='object')return null;
  var f=foodOf({home:p.home||p.region,diet:p.diet,rule:p.rule,vd:p.vd,no:p.no}),b=bodyOf(me);oldSaid=f;
  if(p.v===4&&f&&p.plain)return carry(plainPlan(f,p.z),p);
  if(p.v===4&&f&&b)return carry(settle(f,p.goal,p.more,b),p);
  oldPlan=true;return null; /* a plan of an older version, or one without a body on this phone: its food answers are kept, the goal and the body are asked again */
}
function forget(p){try{if(p&&localStorage.getItem('dietai_target')===String(p.target))localStorage.removeItem('dietai_target');localStorage.removeItem('dietai_plan');mine.dietai_plan=null;}catch(e){}}
function dropPlan(){forget(lastPlan);lastPlan=null;}

/* ---------- the questions ---------- */
var form={home:null,diet:null,rule:null,vd:[],no:[],goal:null,sex:me.sex||null};
if(oldSaid){useFood(oldSaid);if(lastPlan)form.goal=lastPlan.goal||null;}
function useFood(f){form.home=f.home;form.diet=f.diet;form.rule=f.rule;form.vd=f.vd.slice();form.no=f.no.slice();}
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
  if(u==='vrat')return;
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
  clearStop();$('okTick').checked=false;$('goalNote').textContent=opt.note||'';drawHome();markOn();
  showStep(nextStep('')||'home');if(!qStops)qStops=addStop({q:1,t:tStop});
}
function closeSetup(){$('planner').hidden=true;document.body.style.overflow='';$('making').hidden=true;var n=qStops;qStops=0;dropStops(n);recheck();}
function optBtn(attr,val,on,b,d,pre){return '<button type="button" data-'+attr+'="'+val+'" class="'+(on?'on':'')+'" aria-pressed="'+!!on+'">'+(pre||'')+'<span><b>'+esc(b)+'</b>'+(d?'<span class="d">'+esc(d)+'</span>':'')+'</span></button>';}
/* the state's own plate beside its name; no state: the plate most homes know */
function platePic(s){var x=s?stateDish(s):F.dish(dishById('dal-roti-sabzi-dahi'),'none');return '<div class="pic disc">'+plateSVG(x.ps,{s:1})+'</div>';}
/* what a kitchen leaves out, in words, for the lines that say why calories are not cut in it yet */
function narrowSay(f){
  return f.rule==='jain'?L('A Jain plate leaves some foods out.','जैन थाली में कुछ चीज़ें नहीं होतीं।'):f.rule==='vegan'?L('A vegan plate leaves some foods out.','वीगन थाली में कुछ चीज़ें नहीं होतीं।')
    :L('Two or more everyday sources of protein are left out here.','यहाँ प्रोटीन की दो या ज़्यादा रोज़ की चीज़ें छोड़ी गई हैं।');
}
/* the same dal, roti and sabzi, as much of it as each goal means */
function drawGoals(){
  var f=foodOf(form),no=!!f&&narrow(f),lose=document.querySelector('[data-goal=lose]'),d=lose.querySelector('.d');if(!d._w)d._w=d.textContent;
  lose.setAttribute('aria-disabled',no?'true':'false');if(no&&form.goal==='lose'){form.goal=null;markOn();}
  d.textContent=no?narrowSay(f)+L(' A dietitian has to read such a plan before it also cuts calories, and that has not happened yet.',' इसमें कैलोरी भी घटाने से पहले किसी डाइटीशियन से जँचवाना ज़रूरी है, और वह अभी हुआ नहीं है।'):d._w;
  [['lose',1600],['maintain',2000],['gain',2700]].forEach(function(g){var b=document.querySelector('[data-goal='+g[0]+']');if(b.querySelector('.pic'))return;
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
  else if(b.closest('#goalSeg')){if(b.getAttribute('aria-disabled')==='true'){buzz(4);b.classList.remove('no');void b.offsetWidth;b.classList.add('no');return;}form.goal=d.goal;clearStop();buzz(6);markOn();go('goal');}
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

function fieldOk(id,v,lo,hi,msg){if(!(v>=lo&&v<=hi)){markField(id,msg);return false;}return true;}
function readBody(){
  ['age','height','weight','hFt','hIn'].forEach(function(id){$(id).removeAttribute('aria-invalid');});
  if(!form.sex){toast(L('Choose female or male. The formula needs it.','महिला या पुरुष चुनिए। फ़ॉर्मूले को इसकी ज़रूरत है।'));return null;}
  var age=parseFloat($('age').value),w=parseFloat($('weight').value);
  if(!fieldOk('age',age,LIM.age,100,age<LIM.age?L("These formulas are for adults. If you're under 18, please ask a doctor or dietitian, because growing bodies need different amounts.",'ये फ़ॉर्मूले बड़ों के लिए हैं। अगर आप 18 से कम हैं, तो डॉक्टर या डाइटीशियन से पूछिए।'):L('Enter an age from 18 to 100.','18 से 100 के बीच उम्र लिखिए।')))return null;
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
  return {age:age,h:h,w:w,bmi:bmi,act:parseFloat($('activity').value)||1.375,sex:form.sex};
}
/* Mifflin-St Jeor, then 300 above to build, or below it to lose: 500 kcal, but never more than a quarter of what the person uses,
   and never under 1,200 for women or 1,500 for men. Protein: 1.2 g per kg when losing, 1 when steady and 1.6 when building (or
   when more is asked for), on adjusted weight above BMI 25 and never over 35% of calories. No day is planned under 0.83 g per kg,
   the ICMR-NIN figure for adults, or under 1 g from the age of 65 (ESPEN): the engine changes dishes or adds a little food until it is
   over it, or the plan is not made. */
function work(b,goal,more){
  var bmr=10*b.w+6.25*b.h-5*b.age+(b.sex==='male'?5:-161),tdee=bmr*b.act,t=goal==='lose'?tdee-Math.min(500,tdee*.25):goal==='gain'?tdee+300:tdee;
  var floor=b.sex==='male'?1500:1200,floored=t<floor;if(floored)t=floor;t=Math.round(t/10)*10;
  var ref=b.w;if(b.bmi>25){var ideal=25*Math.pow(b.h/100,2);ref=ideal+.4*(b.w-ideal);}
  var most=Math.round(t*.35/4),up=Math.min(Math.round(PROTEIN_MORE*ref),most);
  return {target:t,protein:more?up:Math.min(Math.round((PROTEIN[goal]||1)*ref),most),pmore:up,pmin:Math.round((b.age>=LIM.cutAge?PROTEIN_OLD:PROTEIN_MIN)*ref),tdee:Math.round(tdee),floored:floored,water:Math.min(6,Math.max(2,Math.round(b.w*35/250)*.25))};
}
/* another plan in the place of this one; the swaps and dishes chosen by hand stay */
/* the number the site of 23 December kept beside the plan: never left behind by a plan that is gone */
function keepTarget(p){try{if(p.plain)localStorage.removeItem('dietai_target');else localStorage.setItem('dietai_target',String(p.target));}catch(e){}}
function change(p){lastPlan=carry(p,lastPlan||{});lastPlan.at=Date.now();save('dietai_plan',lastPlan);keepTarget(lastPlan);useFood(lastPlan);form.goal=lastPlan.goal||null;renderAll();accountTouch();}
function clearStop(){$('stopBox').hidden=true;$('plainBtn').hidden=false;}
/* The last answers about the body are out of range, incomplete, or the health line is not ticked. A plan worked out from the answers
   before them goes at once, and stays gone after a reload: ordinary home plates take its place until a whole new set of answers is
   given and confirmed. The answers being typed right now are left alone. */
function unsure(){if(me.ok){me.ok=0;delete me.why;save('dietai_me',me);}toPlain();}
function toPlain(){
  if(!lastPlan||lastPlan.plain)return;
  lastPlan=carry(plainPlan(foodOf(lastPlan),me.sex==='male'?2:1),lastPlan);lastPlan.at=Date.now();save('dietai_plan',lastPlan);
  keepTarget(lastPlan);renderAll();accountTouch();
}
/* The English and the Hindi page, or two tabs, share one phone: what was changed or withdrawn in one holds in the other at once. */
function recheck(){
  if(!lastPlan||checkoutOpen||!$('planner').hidden||!(moved('dietai_me')||moved('dietai_plan')))return;
  me=load('dietai_me',{});if(!me||typeof me!=='object')me={};lastPlan=readPlan();
  if(!lastPlan){document.body.classList.remove('home');location.reload();return;}
  weights=loadWeights();useFood(lastPlan);form.goal=lastPlan.goal||null;renderAll();
}
window.addEventListener('storage',function(e){if(!e.key||/^dietai_(me|plan)$/.test(e.key))recheck();});
window.addEventListener('pageshow',function(e){if(e.persisted)recheck();});
function generatePlan(quick){
  clearStop();var b=readBody();if(!b){unsure();return false;}
  var f=foodOf(form)||foodOf({home:'pan',diet:form.diet,rule:form.rule,vd:form.vd,no:form.no}),g=form.goal||'maintain';
  if(!$('okTick').checked){unsure();stop('ask',f,b);return false;}
  var q=fit(f,g,lastPlan&&lastPlan.more,b);
  if(q.stop){
    /* the plan there was stays only if it would also be made for the body just typed */
    if(lastPlan&&!lastPlan.plain&&!fit(foodOf(lastPlan),lastPlan.goal,lastPlan.more,b).p){dropPlan();document.body.classList.remove('home');}
    stop(q.stop,f,b);return false;
  }
  /* the weight just confirmed takes the place of a slip in today's log, and an entry made before it is not offered to fit the plates to */
  var l=weights[weights.length-1];if(l&&l.d===todayStr&&Math.abs(l.w-b.w)>=2){l.w=b.w;save('dietai_weightlog',weights);}
  me={ok:1,sex:b.sex,age:b.age,height:b.h,weight:b.w,act:String(b.act),log:l?l.d+' '+l.w:''};save('dietai_me',me);
  return begin(q.p,quick);
}
/* ordinary home plates, for whoever would rather not answer, or for whom no amounts are worked out */
function goPlain(quick){
  clearStop();var f=foodOf(form)||foodOf({home:'pan',diet:form.diet,rule:form.rule,vd:form.vd,no:form.no});
  return begin(plainPlan(f,lastPlan&&lastPlan.plain?lastPlan.z:form.sex==='female'?1:2),quick);
}
function begin(p,quick){
  lastPlan=p;homeFirst();lastPlan.at=Date.now();save('dietai_plan',lastPlan);oldPlan=false;
  keepTarget(p);
  /* The state and the food rule are not counted: a food rule can say what someone believes. */
  logEv('plan_generated',{region:regionOf(p),diet:p.diet,goal:p.plain?'plain':p.goal,target:p.plain?null:p.target});
  if(quick===true){enter();return true;}
  making();return true;
}
/* The first plates somebody sees are from their own state, whatever day of the week they start on. */
function homeFirst(){
  var h=lastPlan.home;if(!F.STATES[h])return;
  var d=F.buildDay(lastPlan,TODAY),on={};d.meals.forEach(function(m){on[m.id]=1;});
  [[nextSlot()],[1],[3]].forEach(function(x){
    var s=x[0],m=d.meals[s];if(m.st.indexOf(h)>=0||lastPlan.put[TODAY+'-'+s])return;
    var tags=F.tagsFor(lastPlan.diet,d.free),c=F.DISHES.filter(function(q){if(q.st[0]!==h||q.s.indexOf(F.SLOTS[s][1])<0||on[q.id])return false;var y=F.dish(q,lastPlan.rule);return y&&tags.indexOf(y.g)>=0&&!F.hasRefused(y,lastPlan.no);})[0];
    if(!c)return;lastPlan.put[TODAY+'-'+s]=c.id;if(F.buildDay(lastPlan,TODAY).low)delete lastPlan.put[TODAY+'-'+s];else on[c.id]=1;
  });
}
/* Vrat days are built and tested, and switched off until a dietitian has read them. */
function canVrat(){return VRAT&&!!lastPlan&&/^(none|satvik)$/.test(lastPlan.rule)&&F.vratOk(lastPlan);}
/* No plan was made: why, who can help, and what there is instead. Nobody is asked to give up a food rule or a food left out. */
function stop(code,f,b){
  var S={
    ask:[L('Is one of these true for you?','क्या इनमें से कुछ आप पर लागू है?'),L('If you are pregnant or breastfeeding, or an illness, a medicine or a difficulty with food decides what you eat, please plan with your doctor or a dietitian. If none of them is true, tick the line above.','गर्भावस्था, स्तनपान, कोई बीमारी, दवा या खाने से जुड़ी परेशानी हो, तो प्लान अपने डॉक्टर या डाइटीशियन के साथ बनाइए। इनमें से कुछ भी लागू नहीं है, तो ऊपर वाली लाइन पर टिक कीजिए।'),['plain']],
    light:[L('We don\'t work out a plan for this weight.','इस वज़न के लिए हम प्लान नहीं बनाते।'),L('It is below the usual healthy range for your height. That can have a cause that food alone does not fix, so please talk to a doctor or a registered dietitian.','यह आपके कद के हिसाब से सामान्य सीमा से कम है। इसकी वजह ऐसी हो सकती है जो सिर्फ़ खाने से ठीक नहीं होती, इसलिए किसी डॉक्टर या रजिस्टर्ड डाइटीशियन से बात कीजिए।'),['plain']],
    high:[L('We don\'t work out a plan for this weight.','इस वज़न के लिए हम प्लान नहीं बनाते।'),L('At this weight a doctor or a registered dietitian should plan with you, so that it goes well.','इस वज़न पर प्लान डॉक्टर या रजिस्टर्ड डाइटीशियन के साथ बनना चाहिए, ताकि सब ठीक रहे।'),['plain']],
    fine:[L('Your weight is already in the healthy range.','आपका वज़न पहले से ठीक सीमा में है।'),L('For your height, that is, so Diet AI does not cut calories here. Choose a plan that keeps you steady, or one that builds muscle.','यानी आपके कद के हिसाब से, इसलिए Diet AI यहाँ कैलोरी नहीं घटाता। वज़न बनाए रखने या मसल बनाने वाला प्लान चुनिए।'),['maintain','gain']],
    older:[L('From 65 on, losing weight needs a second look.','65 की उम्र के बाद वज़न घटाने से पहले सलाह ज़रूरी है।'),L('It can cost muscle, so please plan it with a doctor or a registered dietitian. Diet AI can keep you steady.','इससे मांसपेशियाँ भी घट सकती हैं, इसलिए यह प्लान डॉक्टर या रजिस्टर्ड डाइटीशियन के साथ बनाइए। Diet AI वज़न बनाए रखने में मदद कर सकता है।'),['maintain','plain']],
    narrow:[L('No calorie cut for this kitchen yet.','इस रसोई के लिए अभी कैलोरी नहीं घटाते।'),narrowSay(f)+L(' A dietitian has to read such a plan before it also cuts calories, and that has not happened yet. Diet AI can keep you steady, with your rules kept.',' इसमें कैलोरी भी घटाने से पहले किसी डाइटीशियन से जँचवाना ज़रूरी है, और वह अभी हुआ नहीं है। Diet AI आपके नियमों के साथ वज़न बनाए रखने में मदद कर सकता है।'),['maintain','plain']],
    small:[L('We can\'t work out amounts for you here yet.','यहाँ आपके लिए मात्रा अभी नहीं निकाल सकते।'),narrowSay(f)+L(' Your body needs few calories, and a dietitian should look at the two together.',' आपके शरीर को कम कैलोरी चाहिए, और दोनों को साथ में किसी डाइटीशियन को देखना चाहिए।'),['plain']],
    heavy:[L('No extra calories for this weight.','इस वज़न पर ज़्यादा कैलोरी नहीं।'),L('Choose steady. When you train, switch on more protein under You.','वज़न बनाए रखने वाला प्लान चुनिए। कसरत करते हैं तो "आप" में ज़्यादा प्रोटीन चालू कीजिए।'),['maintain']],
    near:[L('Your weight is at the light end for your height.','आपका वज़न आपके कद के हिसाब से हल्के सिरे पर है।'),L('Before you try to gain, let a doctor or a registered dietitian see why it is light, and plan it with them. Diet AI can keep you steady.','वज़न बढ़ाने से पहले किसी डॉक्टर या रजिस्टर्ड डाइटीशियन से जानिए कि यह हल्का क्यों है, और प्लान उन्हीं के साथ बनाइए। Diet AI वज़न बनाए रखने में मदद कर सकता है।'),['maintain','plain']],
    short:[L('We can\'t make a plan within these limits.','इन सीमाओं के अंदर हम प्लान नहीं बना सकते।'),L('Keep your food rules and the foods you leave out as they are, and ask a registered dietitian to plan with you.','अपने नियम और छोड़ी हुई चीज़ें वैसे ही रखिए, और किसी रजिस्टर्ड डाइटीशियन के साथ प्लान बनाइए।'),['plain']]
  }[code];
  /* steady or building is only offered where it would be made */
  var to=S[2].filter(function(k){return k==='plain'||!!fit(f,k,0,b).p;});if(!to.length)to=['plain'];
  $('stopTitle').textContent=S[0];$('stopText').textContent=S[1];
  $('stopDo').innerHTML=to.map(function(k,i){return '<button type="button" class="btn sm'+(i?' quiet':'')+'" data-to="'+k+'">'+esc(k==='maintain'?L('Keep my weight steady','वज़न बनाए रखें'):k==='gain'?L('Build muscle','मसल बनाएँ'):L('Show me ordinary home plates','घर की आम थालियाँ दिखाएँ'))+'</button>';}).join('');
  $('stopHelp').hidden=/^(ask|narrow|small|short)$/.test(code);$('plainBtn').hidden=to.indexOf('plain')>=0;
  var x=$('stopBox');x.dataset.why=code;x.hidden=false;x.focus({preventScroll:true});x.scrollIntoView({behavior:'smooth',block:'center'});
}
$('stopDo').onclick=function(e){var k=e.target.dataset.to;if(!k)return;if(k==='plain')goPlain();else{form.goal=k;generatePlan();}};
$('plainBtn').onclick=function(){goPlain();};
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
  li.push(p.plain?L('Ordinary plates for an adult','बड़ों की आम थालियाँ'):L('Amounts estimated for about ','मात्रा का अनुमान, करीब ')+nf(p.target)+L(' kcal',' कैलोरी के हिसाब से'));
  var m=$('making');m.hidden=false;
  var d=F.buildDay(p,TODAY).meals[1];m.querySelector('.pl').innerHTML=plateSVG(d.ps,{cls:'pop'});
  m.querySelector('ul').innerHTML=li.map(function(t,i){return '<li style="animation-delay:'+(i*.32)+'s">'+esc(t)+'</li>';}).join('');
  setTimeout(enter,li.length*320+420);
}
