/* What do your food orders say? The page around orders-engine.js, in English and Hindi.
   Two ways in: tap what you ordered lately, or let your own AI app read the real list and paste its answer.
   Everything is worked out on the visitor's phone. What is tapped or pasted is never sent or logged; a score or a
   challenge is kept in this browser only when the person taps to keep it. Pasted text reaches the page only
   through textContent. */
(function(){
'use strict';
var D=window.DietOrders,HI=document.documentElement.lang.slice(0,2)==='hi',HOME=window.DIETAI_HOME||{},BASE=HI?'/hi/':'/';
function $(i){return document.getElementById(i);}
function L(en,hi){return HI?hi:en;}
var KEY='dietai_orders_last',GOAL='dietai_orders_goal',TAPS='dietai_orders_taps';
var S={taps:{},orders:[],res:null,a:null,how:'tap',sample:false,people:null,thali:null,k:null,pick:0,meals:3,year:null,diet:null,showScore:null,card:null,list:false,fix:false,fresh:false};

/* ---------- small helpers ---------- */
function el(tag,at,kids){
  var n=document.createElement(tag),k;
  for(k in at||{}){if(k==='text')n.textContent=at[k];else if(k==='on'){for(var e in at.on)n.addEventListener(e,at.on[e]);}else if(at[k]!=null)n.setAttribute(k,at[k]);}
  (kids||[]).forEach(function(c){if(c!=null&&c!==false)n.appendChild(typeof c==='string'?document.createTextNode(c):c);});return n;
}
function fill(b,kids){b.textContent='';kids.forEach(function(c){if(c)b.appendChild(c);});}
function rs(n){n=Math.round(n);try{return '\u20b9'+n.toLocaleString('en-IN');}catch(e){return '\u20b9'+n;}}
function pl(n,one,many){return n+' '+(n===1?one:many||one+'s');}
var MON=HI?'जन फ़र मार्च अप्रैल मई जून जुल अग सित अक्टू नव दिस'.split(' '):'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
var tt;function toast(t){var b=$('toast');b.textContent=t;b.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){b.classList.remove('on');},2600);}
function buzz(n){try{navigator.vibrate&&navigator.vibrate(n);}catch(e){}}
function log(e,m){try{window.dietaiLog&&window.dietaiLog(e,m);}catch(x){}}
function get(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function put(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
/* copies inside the tap itself, so it still works when the same tap opens another app */
function copyNow(t){
  var a=el('textarea',{readonly:'','aria-hidden':'true',style:'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px'}),ok=false,back=document.activeElement;a.value=t;document.body.appendChild(a);
  try{a.focus({preventScroll:true});a.select();a.setSelectionRange(0,t.length);ok=document.execCommand('copy');}catch(e){}
  a.remove();try{back&&back.focus&&back.focus({preventScroll:true});}catch(e){}return ok;
}
function copy(t,said){if(copyNow(t)){toast(said);return;}if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){toast(said);},function(){sheet(t);});else sheet(t);}
function sheet(t){
  var old=$('sheet'),back=document.activeElement;if(old)old.remove();
  var a=el('textarea',{readonly:'',rows:'8','aria-label':L('Text to copy','कॉपी करने का टेक्स्ट')}),shut=function(){b.remove();if(back&&back.focus)back.focus({preventScroll:true});};a.value=t;
  var b=el('div',{id:'sheet',role:'dialog','aria-label':L('Copy this text','यह टेक्स्ट कॉपी करें')},[el('h3',{text:L('Your browser blocked copying','ब्राउज़र ने कॉपी नहीं होने दिया')}),el('p',{'class':'small',text:L('Hold the text, choose Select all, then Copy.','टेक्स्ट को दबाए रखिए, Select all चुनिए, फिर Copy।')}),a,el('button',{'class':'btn wide',type:'button',text:L('Close','बंद करें'),on:{click:shut}})]);
  b.addEventListener('keydown',function(e){if(e.key==='Escape')shut();});document.body.appendChild(b);a.focus({preventScroll:true});a.select();
}
function today(){var d=new Date(),p=function(x){return(x<10?'0':'')+x;};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());}
function nice(i){var p=i.split('-');return +p[2]+' '+MON[+p[1]-1];}
function lastScore(){var o=get(KEY);return o&&typeof o.s==='number'&&o.s>=0&&o.s<=100&&/^\d{4}-\d\d-\d\d$/.test(o.d)?{d:o.d,s:Math.round(o.s),k:o.k==='g'?'g':'f'}:null;}
function goal(v){if(v!==undefined)return put(GOAL,v);var o=get(GOAL);return o&&DO[o.k]&&o.n>=1&&o.n<=5&&o.t>=0&&o.t<=o.n?{k:o.k,n:Math.round(o.n),t:Math.round(o.t),diet:o.diet==='n'||o.diet==='e'?o.diet:'v'}:null;}

/* ---------- tap what you ordered ----------
   id: [English, Hindi, what the engine reads, pictures]. A tap is one order. Snacks, sweets and drinks go with the meals. */
var MEAL={
  biryani:['Chicken biryani','चिकन बिरयानी','1 x Chicken Biryani','biryani'],
  butterchicken:['Butter chicken, naan','बटर चिकन, नान','1 x Butter Chicken; 2 x Butter Naan','butterchicken kulcha'],
  pizza:['Pizza','पिज़्ज़ा','1 x Pizza','pizza'],
  dosa:['Masala dosa','मसाला डोसा','1 x Masala Dosa','masaladosa sambar'],
  burger:['Burger','बर्गर','1 x Burger','burger'],
  momo:['Momos','मोमो','1 x Momos','momo'],
  thali:['Thali','थाली','1 x Veg Thali','thalimini'],
  paneer:['Paneer gravy, naan','पनीर ग्रेवी, नान','1 x Paneer Butter Masala; 2 x Butter Naan','paneer kulcha'],
  noodles:['Noodles','नूडल्स','1 x Hakka Noodles','noodles'],
  friedrice:['Fried rice','फ़्राइड राइस','1 x Veg Fried Rice','friedrice'],
  kathiroll:['Roll or wrap','रोल','1 x Kathi Roll','kathiroll'],
  vegbiryani:['Veg biryani','वेज बिरयानी','1 x Veg Biryani','pulao'],
  chole:['Chole bhature','छोले भटूरे','1 x Chole Bhature','chole luchi'],
  rajma:['Rajma chawal','राजमा चावल','1 x Rajma Chawal','rajma rice'],
  pavbhaji:['Pav bhaji','पाव भाजी','1 x Pav Bhaji','pavbhaji pav'],
  idli:['Idli sambar','इडली सांभर','1 x Idli Sambar','sambar idli'],
  friedchicken:['Fried chicken','फ़्राइड चिकन','1 x Fried Chicken','friedchicken'],
  sandwich:['Sandwich','सैंडविच','1 x Grilled Sandwich','sandwich'],
  pasta:['Pasta','पास्ता','1 x Red Sauce Pasta','pasta'],
  tikka:['Paneer tikka','पनीर टिक्का','1 x Paneer Tikka','tikka'],
  khichdi:['Khichdi','खिचड़ी','1 x Dal Khichdi','khichdi'],
  fishcurry:['Fish curry, rice','मछली करी, चावल','1 x Fish Curry; 1 x Steamed Rice','fishred rice'],
  paratha:['Paratha, dahi','पराठा, दही','1 x Aloo Paratha; 1 x Curd','paratha dahi'],
  salad:['Salad bowl','सलाद','1 x Salad Bowl','greens salad']
},SIDE={
  fries:['Fries','फ़्राइज़','1 x French Fries','fries'],
  samosa:['Samosa','समोसा','1 x Samosa','samosa'],
  cola:['Cold drink','कोल्ड ड्रिंक','1 x Coke','cola'],
  coldcoffee:['Cold coffee, shake','कोल्ड कॉफ़ी, शेक','1 x Cold Coffee','browndrink'],
  gulab:['Gulab jamun','गुलाब जामुन','1 x Gulab Jamun','gulab'],
  icecream:['Ice cream','आइसक्रीम','1 x Ice Cream','icecream'],
  cake:['Cake or pastry','केक, पेस्ट्री','1 x Chocolate Cake','cake'],
  chaas:['Chaas','छाछ','1 x Masala Chaas','chaas']
};
function pic(n,small){return '/food/'+(small?'s/':'')+n+'.webp';}
/* sides are shared out among the meals, one each, round and round; without a meal they stand alone */
function tapOrders(){
  var m=[],s=[],k,i;for(k in MEAL)for(i=0;i<(S.taps[k]||0);i++)m.push(MEAL[k][2]);for(k in SIDE)for(i=0;i<(S.taps[k]||0);i++)s.push(SIDE[k][2]);
  if(!m.length)return s;s.forEach(function(x,i){m[i%m.length]+='; '+x;});return m;
}
function readTaps(){var o=tapOrders();return D.parse('DIETAI ORDERS\n'+o.map(function(x){return ' | | | '+x+' | ';}).join('\n')+'\nEND | '+o.length,{now:new Date()});}
function count(o){var n=0;for(var k in o)n+=S.taps[k]||0;return n;}
function tile(k,x){
  var n=el('b',{'class':'cnt','aria-hidden':'true'}),p=x[3].split(' '),add=el('button',{type:'button','class':'add'},[el('span',{'class':'pics p'+p.length},p.map(function(q){return el('img',{src:pic(q,1),alt:'',width:72,height:72,decoding:'async'});})),el('span',{'class':'nm',text:L(x[0],x[1])}),n]),
    sub=el('button',{type:'button','class':'sub',hidden:'','aria-label':L('One less: ','एक कम: ')+L(x[0],x[1])},[el('span',{'aria-hidden':'true',text:'\u2212'})]),t=el('div',{'class':'food'},[add,sub]);
  function paint(){var c=S.taps[k]||0;t.classList.toggle('on',c>0);n.textContent=c||'';sub.hidden=!c;add.setAttribute('aria-label',L(x[0],x[1])+(c?L(', '+pl(c,'time'),', '+c+' बार'):'')+L('. Add one',' । एक और जोड़ें'));}
  function step(d){var c=Math.max(0,Math.min(20,(S.taps[k]||0)+d));if(c)S.taps[k]=c;else delete S.taps[k];buzz(8);paint();if(d<0&&!c)add.focus({preventScroll:true});try{sessionStorage.setItem(TAPS,JSON.stringify(S.taps));}catch(e){}go();}
  add.addEventListener('click',function(){step(1);});sub.addEventListener('click',function(){step(-1);});paint();return t;
}
var FIRST=11;
function drawTiles(all){
  var ks=Object.keys(MEAL);all=all||ks.slice(FIRST).some(function(k){return S.taps[k];});
  fill($('foods'),(all?ks:ks.slice(0,FIRST)).map(function(k){return tile(k,MEAL[k]);}).concat(all?[]:[el('div',{'class':'food'},[el('button',{type:'button','class':'add moreT',on:{click:function(){drawTiles(true);var n=$('foods').children[FIRST];if(n)n.firstChild.focus({preventScroll:true});}}},[el('span',{'class':'plus','aria-hidden':'true',text:'+'}),el('span',{'class':'nm',text:L((ks.length-FIRST)+' more dishes',(ks.length-FIRST)+' और व्यंजन')})])])]));fill($('sides'),Object.keys(SIDE).map(function(k){return tile(k,SIDE[k]);}));go();}
/* the bar at the bottom: what is still missing, or the way on */
function go(){
  var m=count(MEAL),s=count(SIDE),ready=false,b=$('goBtn');if(m>=3)ready=D.analyse(readTaps().orders).enough;
  $('go').hidden=!(m+s);b.setAttribute('aria-disabled',String(!ready));
  $('goSay').textContent=ready?L(pl(m,'order'),m+' ऑर्डर'):m<3?L(pl(3-m,'more meal')+' to go',(3-m)+' खाने और'):L('Add one more meal','एक खाना और जोड़ें');
}

/* ---------- reading a pasted list ---------- */
function say(t){$('msg').textContent=t||'';$('msg').hidden=!t;}
function start(r,how,sample){
  S.orders=r.orders;S.res=r;S.how=how;S.sample=!!sample;S.k=null;S.pick=0;S.thali=null;S.people=sample?2:null;S.diet=null;S.year=null;S.fix=S.list=false;S.showScore=null;S.fresh=true;
  draw();$('start').hidden=true;$('go').hidden=true;$('res').hidden=false;window.scrollTo(0,0);$('type').focus({preventScroll:true});
  if(!sample&&S.a.enough)log('week_cta_click',{what:'orders',how:how,n:Math.min(60,S.orders.length)});
}
function run(text,sample){
  say('');
  try{
    if(!text.trim()){say(L('Paste your AI app\'s answer first, or type a few orders.','पहले अपने AI ऐप का जवाब पेस्ट कीजिए, या कुछ ऑर्डर लिखिए।'));$('in').focus();return;}
    var r=D.parse(text,{now:new Date()});
    if(!r.orders.length){
      say(/list my recent food and grocery orders so I can check them in Diet ?AI/i.test(text)?L('That is our prompt, not the answer. Paste it into your AI app first, then bring its reply back here.','यह हमारा प्रॉम्प्ट है, जवाब नहीं। पहले इसे अपने AI ऐप में पेस्ट कीजिए, फिर उसका जवाब यहाँ लाइए।')
        :r.cancelled?L('Those orders were all cancelled, so there is nothing to score.','ये सारे ऑर्डर कैंसल हुए थे, इसलिए स्कोर के लिए कुछ नहीं है।')
        :r.refused?L('Your AI app couldn\'t see any orders. Attach screenshots of your order pages there and send the prompt again, then paste its new answer here.','आपके AI ऐप को कोई ऑर्डर नहीं दिखा। वहाँ अपने ऑर्डर पेज के स्क्रीनशॉट लगाकर प्रॉम्प्ट फिर भेजिए, फिर नया जवाब यहाँ पेस्ट कीजिए।')
        :L('No orders found in that. If your AI app said it can\'t see them, attach screenshots of your order pages there and send the prompt again.','इसमें कोई ऑर्डर नहीं मिला। अगर AI ऐप ने कहा कि उसे ऑर्डर नहीं दिखे, तो वहाँ स्क्रीनशॉट लगाकर प्रॉम्प्ट फिर भेजिए।'));return;
    }
    start(r,'list',sample);
  }catch(e){say(L('Something in that text stopped us reading it. Try pasting only the list of orders.','उस टेक्स्ट में कुछ ऐसा है जो पढ़ा नहीं गया। सिर्फ़ ऑर्डर की लिस्ट पेस्ट करके देखिए।'));}
}
function back(){$('res').hidden=true;$('start').hidden=false;go();window.scrollTo(0,0);var h=document.querySelector('#start h1');h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}

/* ---------- words for the result ---------- */
function label(v,g){return v>=80?(g?L('Strong basket','मज़बूत टोकरी'):L('Strong plate','मज़बूत थाली')):v>=60?L('Good base','अच्छी शुरुआत'):v>=40?L('Half way there','आधा रास्ता तय'):L('Room to grow','अभी गुंजाइश है');}
var TYPE_HI={biryani:['बिरयानी के वफ़ादार','बाक़ी व्यंजन आते-जाते हैं। बिरयानी रहती है।'],street:['चाट-पाव के पक्के','पाव हो, चाट हो या समोसा, ठेले वाला आपको पहचानता है।'],south:['डोसा-इडली के दीवाने','साथ में सांभर है, तो आप तैयार हैं।'],fast:['पिज़्ज़ा-बर्गर वाले','मेन्यू बदलता है, चीज़ नहीं।'],chinese:['मोमो-नूडल्स के फ़ैन','लाल चटनी अपने आप में एक खाना है।'],gravy:['गाढ़ी ग्रेवी के आशिक़','ऑर्डर ग्रेवी के लिए होता है, नान तो बस चम्मच है।'],fresh:['सलाद और ग्रिल वाले','हरा और ग्रिल्ड, बार-बार।'],sweet:['मीठा तो बनता है','जब तक मीठा न आए, खाना पूरा नहीं।'],home:['पहले घर का राशन','आप खाना कम और राशन ज़्यादा मँगवाते हैं।'],thali:['थाली के रखवाले','बाहर से मँगवाकर भी घर जैसा खाते हैं।'],late:['आधी रात के भूखे','आपकी सबसे अच्छी भूख रात 10 के बाद आती है।'],mix:['थोड़ा-थोड़ा सब कुछ','आपके ऑर्डर पूरे नक़्शे पर घूमते हैं।']};
function type(){var t=D.foodType(S.a);if(!t)return null;var h=TYPE_HI[t.k];return {k:t.k,name:HI?h[0]:t.name,line:HI?h[1]:t.line};}
function only(n,of){return n===0?'None':n<of/2?'Only '+n:String(n);}
function reality(o){
  var s=o.score,c=s.c,m=s.n.meals,e=s.n.eaten,b=s.n.items,all=o.left?'the ':'your ',w=o.worst;
  if(o.kind==='g'){
    var of=function(n,one,many,hi){return L((n===0?'None':n<b/3?'Only '+n:String(n))+' of '+b+' groceries '+(n===1?one:many)+'.',b+' में से '+n+' सामान '+hi+'।');};
    if(!w||s.value>=90)return L('Your baskets have most of the foods a home thali needs.','आपकी टोकरी में घर की थाली का ज़्यादातर सामान है।');
    if(w==='veg')return of(c.veg,'is a vegetable or fruit','are vegetables or fruit','सब्ज़ी या फल हैं');
    if(w==='pro')return of(c.pro,'is a protein food','are protein foods','प्रोटीन वाले हैं');
    if(w==='whole')return L(only(c.whole,c.grain)+' of the '+pl(c.grain,'grain, bread or noodle pack')+' you bought '+(c.whole===1?'is':'are')+' whole grain.','अनाज, ब्रेड और नूडल्स के '+c.grain+' पैक में से '+c.whole+' साबुत अनाज के हैं।');
    return L(c.sweet+' of '+b+' groceries are sweets, sugary drinks or packets.',b+' में से '+c.sweet+' सामान मीठा, मीठी ड्रिंक या पैकेट वाला है।');
  }
  var meals=function(n,en,hi){return L(only(n,m)+' of '+all+m+' meals '+(n===1?'has ':'have ')+en+' on the bill.',m+' में से '+(n||'किसी भी')+' खाने के बिल में '+hi+(n?' है।':' नहीं है।'));};
  if(s.snacky)return L(s.junk+' of '+all+e+' orders were only a snack, a sweet or a drink.',e+' में से '+s.junk+' ऑर्डर सिर्फ़ स्नैक, मीठा या ड्रिंक थे।');
  if(s.light)return L('Lots of vegetables, but most of these plates have no dal, curd, roti or rice.','सब्ज़ियाँ ख़ूब हैं, पर ज़्यादातर थालियों में दाल, दही, रोटी या चावल नहीं।');
  if(!w||s.value>=90)return c.full>=m*.6?L('Your orders look a lot like a good home thali.','आपके ऑर्डर घर की अच्छी थाली जैसे हैं।'):L('These orders hold up well.','ये ऑर्डर अच्छे टिकते हैं।');
  if(w==='veg')return meals(c.vegFull,'a vegetable or fruit dish','सब्ज़ी या फल की डिश');
  if(w==='pro')return meals(c.proFull,'dal, curd, paneer, egg, fish or meat','दाल, दही, पनीर, अंडा, मछली या मीट');
  if(w==='whole')return c.none>=c.maida?L(c.none+' of '+all+m+' meals came without roti, rice or another grain. If you make those at home, you\'re fine.',m+' में से '+c.none+' खाने बिना रोटी, चावल या अनाज के आए। वह घर पर बनाते हैं तो ठीक है।'):L(c.maida+' of '+all+m+' meals came with maida (naan, white bread or noodles), not whole wheat.',m+' में से '+c.maida+' खानों में मैदा था (नान, ब्रेड या नूडल्स), गेहूँ का आटा नहीं।');
  if(w==='fried')return L(c.fried+' of '+all+e+' orders had something fried or rich (ghee, butter, cream or cheese).',e+' में से '+c.fried+' ऑर्डर में कुछ तला या भारी था (घी, मक्खन, क्रीम या चीज़)।');
  return L(c.sweet+' of '+all+e+' orders had a sweet, a sugary drink or a packet.',e+' में से '+c.sweet+' ऑर्डर में मीठा, मीठी ड्रिंक या पैकेट था।');
}
var GOOD={f:{veg:['Vegetables turn up in most of your meals.','ज़्यादातर खानों में सब्ज़ी है।'],pro:['Most of your meals come with a protein food.','ज़्यादातर खानों में प्रोटीन है।'],whole:['Most of your meals come with whole grains.','ज़्यादातर खानों में साबुत अनाज है।'],fried:['You go easy on fried and rich food.','तला और भारी खाना कम है।'],sweet:['You go easy on sweets and sugary drinks.','मीठा और मीठी ड्रिंक कम हैं।']},
  g:{veg:['Vegetables and fruit make up a good part of what you buy.','सब्ज़ी और फल ख़रीदारी का अच्छा हिस्सा हैं।'],pro:['Protein foods keep turning up in your baskets.','टोकरी में प्रोटीन वाला सामान बार-बार है।'],whole:['Most of the grains you buy are whole.','ज़्यादातर अनाज साबुत है।'],sweet:['You go easy on packets and sugary drinks.','पैकेट और मीठी ड्रिंक कम हैं।']}};
/* the praise for sweets stands only where there is none at all; otherwise the line says how many */
function easy(o){
  var c=o.score.c.sweet,n=o.score.n,cola=0,other=0;
  if(!c)return GOOD[o.kind].sweet[HI?1:0];
  if(o.kind==='g')return L('Only '+c+' of '+n.items+' groceries '+(c===1?'is a sweet, a sugary drink or a packet.':'are sweets, sugary drinks or packets.'),n.items+' में से सिर्फ़ '+c+' सामान मीठा, मीठी ड्रिंक या पैकेट वाला है।');
  o.plates.forEach(function(p){p.parts.forEach(function(x){if(x.p.t===1&&x.p.drink)cola+=x.item.qty||1;else if(x.p.t)other++;});});
  if(!other)return L((cola===1?'One sugary drink':cola+' sugary drinks')+' in these '+n.eaten+' orders.','इन '+n.eaten+' ऑर्डर में '+(cola===1?'एक':cola)+' मीठी ड्रिंक।');
  return L('Only '+c+' of these '+n.eaten+' orders had a sweet, a sugary drink or a packet.','इन '+n.eaten+' में से सिर्फ़ '+c+' ऑर्डर में मीठा, मीठी ड्रिंक या पैकेट था।');
}
var PART={veg:['Vegetables and fruit','सब्ज़ी और फल'],pro:['Dal, curd, egg, paneer, fish or meat','दाल, दही, अंडा, पनीर, मछली या मीट'],whole:['Whole grains','साबुत अनाज'],fried:['Easy on fried and rich food','तला और भारी कम'],sweet:['Easy on sweets, sugary drinks and packets','मीठा, मीठी ड्रिंक और पैकेट कम']};
function detail(k,o){
  var c=o.score.c,n=o.score.n;
  if(o.kind==='g')return k==='whole'?L(c.whole+' of '+c.grain+' grain, bread and noodle packs are whole grain',c.grain+' में से '+c.whole+' पैक साबुत अनाज के'):L(c[k]+' of '+n.items+' groceries',n.items+' में से '+c[k]+' सामान');
  if(k==='veg')return L(c.vegFull+' of '+n.meals+' meals name a clear vegetable or fruit dish'+(c.vegSome?', '+c.vegSome+' more may have a little':''),n.meals+' में से '+c.vegFull+' खानों में साफ़ सब्ज़ी या फल'+(c.vegSome?', '+c.vegSome+' और में थोड़ी हो सकती है':''));
  if(k==='pro')return L(c.proFull+' of '+n.meals+' meals name a clear protein food'+(c.proSome?', '+c.proSome+' more may have a little':''),n.meals+' में से '+c.proFull+' खानों में साफ़ प्रोटीन'+(c.proSome?', '+c.proSome+' और में थोड़ा हो सकता है':''));
  if(k==='whole')return L(c.whole+' with whole grain, '+c.rice+' with rice, idli or dosa, '+c.maida+' with maida'+(c.none?', '+c.none+' with none':''),c.whole+' में साबुत अनाज, '+c.rice+' में चावल, इडली या डोसा, '+c.maida+' में मैदा'+(c.none?', '+c.none+' में कोई नहीं':''));
  if(k==='fried')return L(c.fried+' of '+n.eaten+' orders had something fried or rich',n.eaten+' में से '+c.fried+' ऑर्डर में कुछ तला या भारी');
  return L(c.sweet+' of '+n.eaten+' orders',n.eaten+' में से '+c.sweet+' ऑर्डर');
}
var PROT={v:['dal, curd or paneer','दाल, दही या पनीर'],e:['dal, curd, egg or paneer','दाल, दही, अंडा या पनीर'],n:['dal, curd, egg, paneer or chicken','दाल, दही, अंडा, पनीर या चिकन']};
/* T: how many orders, in words */
var DO={veg:['Add a salad or a dry sabzi to T','T में सलाद या सूखी सब्ज़ी जोड़ें'],pro:['Add PROT to T','T में PROT जोड़ें'],whole:['Have whole wheat roti or millets with T','T में गेहूँ की रोटी या मिलेट लें'],fried:['Pick the tandoori, steamed or dry version in T','T में तंदूरी, भाप वाला या सूखा चुनें'],sweet:['Swap the sweet or sugary drink for chaas or fruit in T','T में मीठे या मीठी ड्रिंक की जगह छाछ या फल लें'],junk:['Pick a thali or another full meal in place of just a snack or sweet in T','T में सिर्फ़ स्नैक या मीठे की जगह थाली या पूरा खाना लें'],
  bsweet:['Swap one packet or sugary drink for fruit or nuts in T','T में एक पैकेट या मीठी ड्रिंक की जगह फल या मेवे लें'],bveg:['Add two vegetables and a fruit to T','T में दो सब्ज़ियाँ और एक फल जोड़ें'],bpro:['Add PROT to T','T में PROT जोड़ें'],bwhole:['Pick atta, oats or brown bread in T','T में आटा, ओट्स या ब्राउन ब्रेड चुनें']};
function doText(k,diet,t){var x=DO[k][HI?1:0].replace('PROT',PROT[diet][HI?1:0]).replace('T',t);return x;}
function habitText(h){
  var n=h.n,p=PROT[S.a.diet][HI?1:0];
  if(h.k==='bsweet')return L('Swap '+n+' of the packets or sugary drinks for fruit or nuts',n+' पैकेट या मीठी ड्रिंक की जगह फल या मेवे लें');
  if(h.k==='bveg')return L('Add '+(n===1?'one more vegetable or fruit':n+' more vegetables or fruits'),n+' सब्ज़ियाँ या फल और जोड़ें');
  if(h.k==='bpro')return L('Add '+(n===1?'one pack':n+' packs')+' of '+p,p+' के '+n+' पैक जोड़ें');
  if(h.k==='bwhole')return L('Pick a whole grain kind (atta, oats, brown bread) for '+n+' of your breads, noodles or rice',n+' ब्रेड, नूडल्स या चावल की जगह आटा, ओट्स या ब्राउन ब्रेड लें');
  return doText(h.k,S.a.diet,L(n===1?'one of these orders':n+' of these orders','इनमें से '+n+' ऑर्डर'));
}
function shop(k){return k.charAt(0)==='b';}
/* the engine's words for a better order, in Hindi */
var SAY={'Salted lassi or chaas':'नमकीन लस्सी या छाछ','Chaas or nimbu pani, no sugar':'छाछ या बिना चीनी का नींबू पानी','cuts the sugary drink':'मीठी ड्रिंक कम','one to share':'एक, बाँटकर','share it':'बाँटकर खाएँ','Tandoori roti, no butter':'तंदूरी रोटी, बिना मक्खन','whole wheat in place of maida':'मैदे की जगह गेहूँ','Chapati':'चपाती','Corn cup or side salad':'कॉर्न कप या सलाद','cuts the fried side':'तला साइड कम','steamed, not fried':'तला नहीं, भाप वाला','Steamed idli':'भाप की इडली','Tandoori chicken or paneer tikka':'तंदूरी चिकन या पनीर टिक्का','Paneer tikka':'पनीर टिक्का','Paneer tikka or tandoori gobi':'पनीर टिक्का या तंदूरी गोभी','grilled, not fried':'तला नहीं, ग्रिल्ड','Tandoori fish or fish tikka':'तंदूरी मछली या फ़िश टिक्का','Tandoori chicken':'तंदूरी चिकन','Sprouts chaat':'स्प्राउट्स चाट','adds vegetables and protein':'सब्ज़ी और प्रोटीन जुड़ता है','Cucumber and tomato salad':'खीरा-टमाटर सलाद','Sprouts salad or kachumber':'स्प्राउट्स सलाद या कचूमर','Vegetable poriyal or thoran':'सब्ज़ी की पोरियल या थोरन','Stir-fried vegetables':'स्टर-फ़्राई सब्ज़ियाँ','Side salad':'सलाद','Kachumber salad':'कचूमर सलाद','Green salad or a dry sabzi':'हरा सलाद या सूखी सब्ज़ी','puts a vegetable on the plate':'थाली में सब्ज़ी आती है','A bowl of curd or extra sambar':'एक कटोरी दही या और सांभर','Raita':'रायता','Tofu or paneer in the same dish':'उसी डिश में टोफ़ू या पनीर','Egg in the same dish':'उसी डिश में अंडा','Chicken or egg in the same dish':'उसी डिश में चिकन या अंडा','A chicken or paneer filling or topping':'चिकन या पनीर की फ़िलिंग या टॉपिंग','A paneer or bean filling or topping':'पनीर या राजमा की फ़िलिंग या टॉपिंग','Jain dal or a bowl of curd':'जैन दाल या एक कटोरी दही','Dal tadka or a bowl of curd':'दाल तड़का या एक कटोरी दही','adds protein':'प्रोटीन जुड़ता है','Tandoori roti or steamed rice':'तंदूरी रोटी या सादा चावल','makes it a full meal, skip it if you make it at home':'पूरा खाना बनता है; घर पर बनाते हैं तो छोड़ दें','curd goes well with it':'साथ में दही अच्छा जाता है',
  'Atta (whole wheat)':'आटा (गेहूँ)','Rice':'चावल','Dal, rajma or chana':'दाल, राजमा या चना','Mixed vegetables':'मिली-जुली सब्ज़ियाँ','Curd':'दही','Fruit':'फल','Nuts or seeds':'मेवे या बीज'};
/* names that came from our own tiles are ours to translate; anything pasted stays as it was written */
var NAMES={};[MEAL,SIDE].forEach(function(o){for(var k in o)if(o[k][2].indexOf(';')<0)NAMES[o[k][2].slice(4)]=o[k][1];});NAMES['Butter Chicken']='बटर चिकन';NAMES['Butter Naan']='बटर नान';NAMES['Paneer Butter Masala']='पनीर बटर मसाला';NAMES['Fish Curry']='मछली करी';NAMES['Steamed Rice']='सादा चावल';NAMES['Aloo Paratha']='आलू पराठा';NAMES.Curd='दही';
function w(t){return HI?SAY[t]||(S.how==='tap'&&NAMES[t])||String(t).replace(/^Steamed (.+)$/,'भाप वाला $1'):t;}

/* ---------- the plate of what was ordered ----------
   Up to seven of the foods, the most ordered biggest, on one steel plate; the ring round it is the score. */
var FACE=[[/veg(?:etable)? (?:dum )?bir[iy]|paneer bir|pulao|pulav/,'pulao'],[/bir[iy]+ani|briyani/,'biryani'],[/pav ?bhaji/,'pavbhaji'],[/butter chicken|chicken (?:tikka )?masala|chicken curry|chicken gravy|korma|kadh?ai chicken|chicken kadh?ai/,'butterchicken'],[/momos?|dim ?sum|dumpling/,'momo'],[/pizza/,'pizza'],[/burger|whopper|mc ?(?:aloo|veggie|chicken|spicy)/,'burger'],[/roll|wrap|frankie|shawarma|kathi|burrito/,'kathiroll'],[/fried rice/,'friedrice'],[/noodle|chow ?mein|hakka|ramen|maggi/,'noodles'],[/palak paneer/,'palakpaneer'],[/paneer tikka(?! masala)|tandoori|kebab|tikka(?! masala)/,'tikka'],[/paneer/,'paneer'],[/chole|bhatur|chana/,'chole'],[/samosa|kachori/,'samosa'],[/uttapam/,'dosa'],[/dosa/,'masaladosa'],[/idl[iy]/,'idli'],[/misal/,'misal'],[/rajma/,'rajma'],[/dal makh/,'dalblack'],[/khichdi|bisi ?bele/,'khichdi'],[/thali|\bmeals?\b/,'thalimini'],[/\bdal\b|\bdaal\b/,'dal'],[/pasta|penne|macaroni|spaghetti|lasagn/,'pasta'],[/sandwich|\bsub\b/,'sandwich'],[/fries|wedges/,'fries'],[/fried chicken|wings|nugget|popcorn|bucket|chicken 65|zinger/,'friedchicken'],[/salad|sprout/,'salad'],[/brownie|cake|pastry|lava/,'cake'],[/ice ?cream|sundae|kulfi/,'icecream'],[/gulab|jamun|rasgulla/,'gulab'],[/kheer|payasam/,'kheer'],[/coke|cola|pepsi|thums|sprite|fanta|limca|cold drink|soda/,'cola'],[/lassi|chaas|buttermilk/,'chaas'],[/coffee|shake|frapp/,'browndrink'],[/chai|\btea\b/,'tea'],[/paratha/,'paratha'],[/naan|kulcha/,'kulcha'],[/roti|chapati|phulka/,'roti'],[/fish/,'fishred'],[/prawn|shrimp/,'prawn'],[/mutton|rogan/,'mutton'],[/egg/,'eggcurry'],[/poha/,'poha'],[/upma/,'upma'],[/curd|dahi|raita/,'raita'],[/rice/,'rice'],[/aloo|potato/,'aloo'],[/egg|omelet/,'omelette'],[/spinach|palak|greens/,'greens'],[/banana/,'banana'],[/apple/,'apple'],[/milk/,'milk'],[/bread/,'toast'],[/atta/,'roti']];
/* how big each picture stands among the others */
var BIG={pizza:1.12,thalimini:1.12,masaladosa:1.22,cola:.72,tea:.66,chaas:.72,browndrink:.72,milk:.72,momo:.86,fries:.86,samosa:.94,cake:.92,burger:.92,idli:.8,banana:.8,apple:.7,salad:.8};
function faces(){
  var n={},o=[];
  S.a.food.concat(S.a.food.length?[]:S.a.groc).forEach(function(p,i){var it=(S.a.food.length?S.a.foodOrders:S.a.grocOrders)[i].items,seen={};it.forEach(function(x,j){var t=x.name.toLowerCase(),f=null;for(var q=0;q<FACE.length;q++)if(FACE[q][0].test(t)){f=FACE[q][1];break;}if(!f||seen[f])return;seen[f]=1;n[f]=(n[f]||0)+(j?.55:1);});});
  for(var k in n)o.push({n:k,c:n[k]});o.sort(function(a,b){return b.c-a.c;});return o.slice(0,7);
}
var SPOT={1:[[180,180,290]],2:[[112,172,204],[254,192,182]],3:[[180,106,190],[102,242,172],[258,242,172]],4:[[112,112,174],[250,112,162],[110,250,162],[250,250,162]],5:[[180,180,164]],6:[[180,180,154]],7:[[180,180,148]]};
function spots(n){var p=SPOT[n].slice(),i,m=n-1,s={5:142,6:130,7:118}[n];if(n>4)for(i=0;i<m;i++){var a=(-90+360/m*i)*Math.PI/180;p.push([180+113*Math.cos(a),180+113*Math.sin(a),s]);}return p;}
function tone(v){return v>=60?'var(--leaf)':v>=40?'var(--haldi)':'#E0703A';}
function plateEl(v){
  var f=faces(),NS='http://www.w3.org/2000/svg',g=function(t,at){var e=document.createElementNS(NS,t);for(var k in at)e.setAttribute(k,at[k]);return e;},s=g('svg',{viewBox:'-16 -16 392 392','class':'myplate'+(S.fresh?' new':''),role:'img','aria-label':L('Your orders on one plate','आपके ऑर्डर एक थाली में')+(v==null?'':L(', '+v+' out of 100',', 100 में से '+v))}),C=2*Math.PI*186;
  s.appendChild(g('circle',{cx:180,cy:180,r:186,'class':'trk'}));if(v!=null)s.appendChild(g('circle',{cx:180,cy:180,r:186,'class':'arc',style:'stroke:'+tone(v)+';--to:'+(C*(1-v/100)).toFixed(1)+';--all:'+C.toFixed(1),'stroke-dasharray':C.toFixed(1),'stroke-dashoffset':(C*(1-v/100)).toFixed(1),transform:'rotate(-90 180 180)'}));
  s.appendChild(g('image',{href:pic('thali'),x:4,y:4,width:352,height:352}));
  if(f.length)spots(f.length).forEach(function(p,i){var z=p[2]*(BIG[f[i].n]||1);s.appendChild(g('image',{href:pic(f[i].n),x:p[0]-z/2,y:p[1]-z/2,width:z,height:z,'class':'one',style:'--i:'+i}));});
  return s;
}

/* ---------- drawing ---------- */
function draw(){
  S.a=D.analyse(S.orders);if(S.diet)S.a.diet=S.diet;if(S.thali==null)S.thali=S.a.diet==='n'?'nonveg':'veg';
  drawTop();drawOne();drawNext();drawHome();drawUnread();drawOther();drawMoney();drawMore();S.fresh=false;
}
function toMore(){if(S.how==='tap'){back();return;}back();$('aiBox').open=true;$('in').focus({preventScroll:true});$('in').scrollIntoView({block:'center'});}
function noScore(o){
  var N=D.NEED;
  if(o.why==='unread')return [L('We know too few of these names to be fair','इनमें से बहुत कम नाम पहचाने गए'),L('Say what the others are below and your score will appear.','नीचे बताइए कि बाक़ी क्या हैं, फिर स्कोर दिख जाएगा।')];
  if(o.why==='few')return [L('Almost there: '+pl(3-o.all,o.kind==='g'?'more basket':'more order'),'बस थोड़ा और: '+(3-o.all)+' ऑर्डर'),L('One or two orders can\'t say much about what you usually order.','एक-दो ऑर्डर से पता नहीं चलता कि आप आम तौर पर क्या मँगवाते हैं।')];
  if(o.kind==='g')return [L('A grocery score needs '+N.baskets+' baskets with '+N.items+' food products','राशन के स्कोर के लिए '+N.baskets+' टोकरियाँ और '+N.items+' खाने के सामान चाहिए'),L('These have '+o.score.n.items+' so far.','अभी '+o.score.n.items+' हैं।')];
  return [L('A fair score needs at least '+N.meals+' full meals','सही स्कोर के लिए कम से कम '+N.meals+' पूरे खाने चाहिए'),L('Snacks, sweets, drinks and sides on their own aren\'t counted as a meal. Add a few of your meal orders too.','सिर्फ़ स्नैक, मीठा, ड्रिंक या साइड को खाना नहीं गिना जाता। खाने के कुछ ऑर्डर भी जोड़िए।')];
}
function drawTop(){
  var a=S.a,o=a.main,box=$('topIn'),ty=type(),hero=$('top');hero.setAttribute('data-m',ty&&ty.k==='late'?3:ty&&/south|home|thali|fresh/.test(ty.k)?1:2);
  if(!a.enough){var n=noScore(o);fill(box,[el('div',{},[el('h1',{id:'type',tabindex:'-1',text:n[0]}),el('p',{'class':'lead',text:n[1]}),el('p',{'class':'act'},[el('button',{'class':'btn',type:'button',text:L('Add more orders','और ऑर्डर जोड़ें'),on:{click:toMore}})])])]);return;}
  var v=a.score.value,g=o.kind==='g',up=v<40?40:v<60?60:v<80?80:0,last=S.sample||S.how==='tap'?null:lastScore(),df=last&&last.d<today()&&last.k===o.kind?v-last.s:null;
  fill(box,[el('div',{'class':'words'},[S.sample?el('p',{'class':'madeup',text:L('Made-up sample orders, not yours','नमूने के ऑर्डर, आपके नहीं')}):null,el('p',{'class':'crumb',text:L('Your food type','आपका फ़ूड टाइप')}),el('h1',{id:'type',tabindex:'-1',text:ty.name}),el('p',{'class':'lead',text:ty.line})]),
    el('div',{'class':'plateBox'},[plateEl(v),el('p',{'class':'num'},[el('b',{text:String(v)}),el('span',{text:L(' out of 100',' / 100')})]),el('p',{'class':'lab'},[el('b',{text:label(v,g)}),up?el('span',{text:L(', '+pl(up-v,'point')+' to "'+label(up,g)+'"',', "'+label(up,g)+'" तक '+(up-v)+' अंक')}):null]),df!=null?el('p',{'class':'lab',text:df>0?L('Up '+df+' since '+nice(last.d),nice(last.d)+' से '+df+' ऊपर'):df<0?L('Down '+-df+' since '+nice(last.d),nice(last.d)+' से '+-df+' नीचे'):L('Same as on '+nice(last.d),nice(last.d)+' जितना ही')}):null]),
    el('div',{'class':'acts'},[el('button',{'class':'btn',type:'button',id:'shareBtn',text:L('Share my card','मेरा कार्ड भेजें'),on:{click:openCard}}),el('button',{'class':'btn quiet',type:'button',text:S.sample?L('Now mine','अब मेरे ऑर्डर'):L('Change my orders','ऑर्डर बदलें'),on:{click:toMore}})])]);
}
function lift(h,now){return [habitText(h)+L(', and the score for these same '+(shop(h.k)?'groceries':'orders')+' goes from ',', तो इन्हीं '+(shop(h.k)?'सामानों':'ऑर्डरों')+' का स्कोर '),el('b',{text:String(now)}),L(' to ',' से '),el('b',{text:String(h.to)}),L('.',' हो जाता है।')];}
function goalBox(g,after){
  var left=g.n-g.t,dots=[],set=function(t){g.t=t;goal(g);buzz(10);after();if(g.t===g.n)toast(L('Done. Well eaten!','हो गया। बढ़िया!'));};
  for(var i=0;i<g.n;i++)(function(i){dots.push(el('button',{type:'button','class':'dot','aria-pressed':String(i<g.t),'aria-label':L('Order '+(i+1)+' done','ऑर्डर '+(i+1)+' हो गया'),text:i<g.t?'\u2713':String(i+1),on:{click:function(){set(g.t===i+1?i:i+1);}}}));})(i);
  return [el('h3',{text:left?L('Your challenge','आपका चैलेंज'):L('Challenge done','चैलेंज पूरा')}),el('p',{text:left?doText(g.k,g.diet,L('your next '+(g.n===1?(shop(g.k)?'basket':'order'):g.n+(shop(g.k)?' baskets':' orders')),'अगले '+g.n+(shop(g.k)?' बार की ख़रीदारी':' ऑर्डर')))+L('. Tick each one here.','। हर बार यहाँ टिक करें।'):L('Now bring in your latest orders and see your new score.','अब अपने नए ऑर्डर लाइए और नया स्कोर देखिए।')}),el('div',{'class':'dots',role:'group','aria-label':L('Challenge progress','चैलेंज कहाँ तक')},dots)];
}
function drawOne(){
  var a=S.a,o=a.main,box=$('one'),kids=[],h=o.habit,gl=S.sample?null:goal();box.hidden=!a.enough;if(!a.enough)return;
  kids.push(el('h2',{text:reality(o)}));if(o.best)kids.push(el('p',{'class':'good',text:o.best==='sweet'?easy(o):GOOD[o.kind][o.best][HI?1:0]}));
  if(h){kids.push(el('div',{'class':'change'},[el('h3',{text:L('The one change that lifts it most','वह एक बदलाव जो सबसे ज़्यादा बढ़ाए')}),el('p',{},lift(h,a.score.value)),
    S.sample||(gl&&gl.k===h.k&&gl.t<gl.n)?null:el('button',{'class':'btn sm',type:'button',text:L('Try it in my next '+(shop(h.k)?'3 baskets':h.n===1?'order':Math.min(h.n,5)+' orders'),shop(h.k)?'अगली 3 ख़रीदारी में आज़माएँ':'अगले '+Math.min(h.n,5)+' ऑर्डर में आज़माएँ'),on:{click:function(){if(goal({k:h.k,n:shop(h.k)?3:Math.min(h.n,5),t:0,diet:a.diet})){drawOne();toast(L('Challenge on. Tick each order here.','चैलेंज शुरू। हर ऑर्डर यहाँ टिक करें।'));}else toast(L('This browser doesn\'t allow saving','यह ब्राउज़र सेव नहीं करने देता'));}}})]));}
  if(gl)kids.push(el('div',{'class':'change',id:'goal'},goalBox(gl,drawOne)));
  kids.push(el('p',{'class':'small',text:L('An estimate from '+(o.kind==='g'?'product':'dish')+' names, for healthy adults. Not a health check. Serving size, oil and what you eat at home don\'t show in an order.','यह '+(o.kind==='g'?'सामान':'व्यंजनों')+' के नाम से निकाला अनुमान है, स्वस्थ वयस्कों के लिए। सेहत की जाँच नहीं। मात्रा, तेल और घर का खाना ऑर्डर में नहीं दिखता।')}));
  fill(box,kids);
}
function seg(name,opts,now,set){return el('div',{'class':'seg',role:'group','aria-label':name},opts.map(function(o){return el('button',{type:'button','class':o[0]===now?'on':null,'aria-pressed':String(o[0]===now),text:o[1],on:{click:function(){set(o[0]);}}});}));}
function refocus(id,name,i){var q=$(id).querySelector('[aria-label="'+name+'"]');if(q&&q.children[i])q.children[i].focus({preventScroll:true});}
function shorten(t){return t.length<=24?t:t.slice(0,23).replace(/\s+\S*$/,'')+'…';}
function drawNext(){
  var a=S.a,box=$('next'),list=D.usuals(a,a.diet),nm=L('Pick an order','ऑर्डर चुनें'),dn=L('What do you eat?','आप क्या खाते हैं?');box.hidden=!D.usuals(a,'n').length;if(box.hidden)return;if(S.pick>=list.length)S.pick=0;
  var u=list[S.pick],kids=[el('h2',{text:L('Your usual, made better','आपकी पसंद, और बेहतर')}),el('p',{'class':'small',text:L('You keep what you love. Only what helps most changes.','जो पसंद है, वह रहता है। बस वही बदलता है जिससे सबसे ज़्यादा फ़र्क़ पड़े।')})];
  if(list.length>1)kids.push(seg(nm,list.map(function(x,i){return [i,shorten(w(x.main))];}),S.pick,function(i){S.pick=i;drawNext();refocus('next',nm,i);}));
  if(!u)kids.push(el('p',{style:'margin-top:14px',text:a.diet==='v'?L('All the meals here have meat, fish or egg in them. Add a few of your own.','यहाँ सारे खानों में मीट, मछली या अंडा है। कुछ अपने ऑर्डर जोड़िए।'):L('All the meals here have meat or fish in them. Add a few of your own.','यहाँ सारे खानों में मीट या मछली है। कुछ अपने ऑर्डर जोड़िए।')}));
  else{
    var row=function(kind,cls,x,note,from){return el('li',{},[el('div',{},[from?el('s',{text:w(from)}):null,el('b',{text:(x.qty>1?x.qty+' × ':'')+w(x.name)}),note?el('small',{text:w(note)}):null]),el('span',{'class':'k '+cls,text:kind})]);};
    if(u.good)kids.push(el('p',{style:'margin-top:14px;font-weight:650',text:L(u.main+' is already a good plate. Order it again.',w(u.main)+' पहले से अच्छी थाली है। फिर मँगवाइए।')}));
    else kids.push(el('ul',{'class':'list'},u.keep.map(function(x){return row(L('Keep','रखें'),'',x,x.note);}).concat(u.swaps.map(function(x){return row(L('Swap','बदलें'),'a',x,x.why,x.from);}),u.adds.map(function(x){return row(L('Add','जोड़ें'),'a',x,x.why);}))));
    kids.push(el('button',{'class':'btn quiet wide',type:'button',text:L('Copy this order for my AI app','यह ऑर्डर AI ऐप के लिए कॉपी करें'),on:{click:function(){copy(D.orderPrompt(u),L('Copied. Paste it in your AI app.','कॉपी हो गया। अपने AI ऐप में पेस्ट कीजिए।'));}}}),el('p',{'class':'small',text:L('An AI app with Swiggy or Zomato connected gets the order ready. You check it, place it and pay.','जिस AI ऐप में Swiggy या Zomato जुड़ा है, वह ऑर्डर तैयार करता है। जाँचना, ऑर्डर देना और पैसे देना आपके हाथ में।')}));
  }
  kids.push(el('p',{'class':'q',text:dn}),seg(dn,[['v',L('Veg','शाकाहारी')],['e',L('Veg and egg','अंडा भी')],['n',L('Non-veg','नॉन-वेज')]],a.diet,function(v){S.diet=v;S.thali=null;S.pick=0;S.fresh=false;draw();refocus('next',dn,['v','e','n'].indexOf(v));}));
  fill(box,kids);
}
/* the same craving, from a home kitchen: one dish of ours, with its plate drawn at build time */
function drawHome(){
  var a=S.a,box=$('homeBox'),ty=type(),x=ty&&HOME[ty.k];box.hidden=!x;if(!x)return;x=(a.diet==='n'&&x.n)||x.v;
  var pl_=el('div',{'class':'disc'});pl_.innerHTML=x.svg; /* our own drawing, written into this page when it was built */
  var q='?'+(a.region&&a.region!=='pan'?'region='+a.region+'&':'')+'diet='+({n:'nonveg',e:'egg',v:'veg'}[a.diet])+'&utm_source=orders';
  fill(box,[el('h2',{text:L('The same craving, from home','वही मन, घर की रसोई से')}),el('div',{'class':'hm'},[el('div',{},[el('p',{},[el('b',{text:L(x.t,x.hi)}),L(': '+x.a+'. About '+x.k+' kcal and '+x.p+' g of protein.',': '+x.ah+'। क़रीब '+x.k+' कैलोरी और '+x.p+' ग्राम प्रोटीन।')])]),pl_]),
    el('a',{'class':'btn wide',href:BASE+q+'#planner',text:L('Make today\'s home plate, free','आज की घर की थाली बनाएँ, मुफ़्त')}),el('p',{'class':'small',text:L('Your state\'s food in your own amounts, and a message for whoever cooks. '+(a.region&&a.region!=='pan'?'Only the region and what you eat':'Only what you eat')+' goes along.','आपके राज्य का खाना आपकी मात्रा में, और बनाने वाले के लिए संदेश। साथ में सिर्फ़ यह जाता है कि आप क्या खाते हैं'+(a.region&&a.region!=='pan'?' और कहाँ का':'')+'।')})]);
}
var TAG=[['',['What is it?','यह क्या है?']],['veg',['Vegetables or fruit','सब्ज़ी या फल']],['protein',['Dal, curd, egg, paneer, meat','दाल, दही, अंडा, पनीर, मीट']],['meal',['Balanced meal or thali','पूरा खाना या थाली']],['whole',['Whole grain','साबुत अनाज']],['rice',['Rice, idli or dosa','चावल, इडली या डोसा']],['fried',['Fried or rich','तला या भारी']],['sweet',['Sweet, soft drink, packet','मीठा, कोल्ड ड्रिंक, पैकेट']],['skip',['Not food, leave out','खाना नहीं, छोड़ दें']]];
function pickTag(it,id,known,fix){return el('select',{id:id,on:{change:function(){retag(it.name,this.value,id,fix);}}},TAG.map(function(t){var o=el('option',{value:t[0],text:t[0]||!known?t[1][HI?1:0]:L('That\'s right','सही है')});if((it.tag||'')===t[0])o.selected=true;return o;}));}
function drawUnread(){
  var box=$('unread'),seen={},list=[];S.orders.forEach(function(o){o.items.forEach(function(it){var k=it.name.toLowerCase();if((it.asked||!D.classify(it.name,it.tag).known)&&!seen[k]){seen[k]=1;list.push(it);}});});box.hidden=!list.length;if(!list.length)return;
  var left=list.filter(function(it){return !it.tag;}).length;
  fill(box,[el('h2',{text:left?L(pl(left,'name')+' we don\'t know',left+' नाम हम नहीं पहचानते'):L('Thanks, that\'s in the score now','शुक्रिया, अब स्कोर में जुड़ गया')}),el('p',{'class':'small',text:left?L('They don\'t count for or against you until you say what they are.','जब तक आप न बताएँ, ये न आपके पक्ष में गिने जाते हैं, न ख़िलाफ़।'):L('Change it here if it isn\'t right.','ग़लत हो तो यहीं बदल लीजिए।')}),
    el('ul',{'class':'list fix'},list.slice(0,12).map(function(it,i){return el('li',{},[el('div',{},[el('label',{'for':'tag'+i,text:it.name}),pickTag(it,'tag'+i,false,false)])]);})),list.length>12?el('p',{'class':'small',text:L('And '+(list.length-12)+' more in the list below.','और '+(list.length-12)+' नीचे की लिस्ट में।')}):null]);
}
function retag(name,tag,id,fix){var k=name.toLowerCase();S.orders.forEach(function(o){o.items.forEach(function(it){if(it.name.toLowerCase()===k){it.tag=tag||null;if(!fix)it.asked=true;}});});draw();if($(id))$(id).focus({preventScroll:true});if(S.a.enough)toast(L('Score: ','स्कोर: ')+S.a.score.value);}
function bars(o){return el('div',{'class':'bars'},o.score.parts.map(function(p){if(p.share==null)return null;var z=Math.round(p.share*100);return el('div',{'class':'bar1'},[el('div',{'class':'t'},[el('span',{text:PART[p.k][HI?1:0]}),el('span',{text:p.pts+' / '+p.max})]),el('div',{'class':'trk1','aria-hidden':'true'},[el('i',{'class':z>=70?'':z>=35?'mid':'low',style:'width:'+Math.max(z,2)+'%'})]),el('p',{'class':'small',text:detail(p.k,o)})]);}));}
function drawOther(){
  var o=S.a.other,box=$('other');box.hidden=!o;if(!o)return;var g=o.kind==='g',N=D.NEED,kids=[el('h2',{text:g?L('Your groceries','आपका राशन'):L('Your food orders','आपके खाने के ऑर्डर')})];
  if(!o.enough)kids.push(el('p',{text:g?L(pl(o.all,'basket')+' so far. A grocery score needs '+N.baskets+' baskets and '+N.items+' products we know.','अभी '+o.all+' टोकरी। राशन के स्कोर के लिए '+N.baskets+' टोकरियाँ और '+N.items+' पहचाने सामान चाहिए।'):L(pl(o.all,'food order')+' so far. A score for meals needs '+N.meals+' full meals.','अभी '+o.all+' ऑर्डर। खाने के स्कोर के लिए '+N.meals+' पूरे खाने चाहिए।')}));
  else kids.push(el('p',{'class':'own'},[el('b',{text:String(o.score.value)}),el('span',{text:L('out of 100, ','/ 100, ')+label(o.score.value,g)})]),el('p',{style:'font-weight:650',text:reality(o)}),o.habit?el('p',{},lift(o.habit,o.score.value)):null,el('details',{},[el('summary',{text:L('How it adds up','स्कोर कैसे बना')}),el('div',{},[bars(o)])]));
  kids.push(el('p',{'class':'small',text:L('Groceries and meals are kept apart: a basket is what you bought, not what was on one plate.','राशन और खाना अलग गिने जाते हैं: टोकरी में ख़रीदा हुआ सामान है, एक थाली का खाना नहीं।')}));fill(box,kids);
}
/* dates without a year: that spending stands apart until the person says when it was */
function yearBox(m){
  var n=m.noYear,ask=n===1?L('Was it in the last 12 months?','क्या यह पिछले 12 महीने का है?'):L('Were they all in the last 12 months?','क्या ये सब पिछले 12 महीनों के हैं?'),yes=S.year==='y'&&!m.apartN&&!m.gapartN,sums=[];if(m.apartN)sums.push(L(rs(m.apart)+' on '+pl(m.apartN,'food order'),m.apartN+' खाने के ऑर्डर पर '+rs(m.apart)));if(m.gapartN)sums.push(L(rs(m.gapart)+' on '+pl(m.gapartN,'grocery order'),m.gapartN+' राशन ऑर्डर पर '+rs(m.gapart)));
  return el('div',{'class':'change',id:'years'},[el('p',{text:yes?L('You said '+(n===1?'it was':'they were all')+' in the last 12 months, so they count above.','आपने कहा कि ये पिछले 12 महीनों के हैं, इसलिए ऊपर जुड़े हैं।'):L('Kept apart: '+sums.join(' and ')+'. No year is shown, so it is in no weekly figure.','अलग रखा: '+sums.join(' और ')+'। साल नहीं दिखता, इसलिए हफ़्ते के हिसाब में नहीं है।')}),el('p',{'class':'q',text:ask}),seg(ask,[['y',L('Yes','हाँ')],['n',L('No or not sure','नहीं या पता नहीं')]],S.year,function(v){S.year=v;D.setYears(S.orders,v==='y',new Date());draw();refocus('years',ask,v==='y'?0:1);})]);
}
function drawMoney(){
  var a=S.a,m=a.money,box=$('money');box.hidden=!(m.foodN||m.groc);if(box.hidden)return;
  var mix=m.bareN&&m.bareN<m.foodN-m.apartN,fn=m.foodN-m.apartN-(mix?m.bareN:0),sum=m.food-m.apart-(mix?m.bare:0),gn=m.grocN-m.gapartN,gs=m.groc-m.gapart,kids=[el('h2',{text:L('What it costs you','कितना ख़र्च होता है')})],yr=m.noYear?yearBox(m):null,figs=[],pn=L('How many people does one order feed?','एक ऑर्डर में कितने लोग खाते हैं?'),tn=L('Compare with a home thali','घर की थाली से तुलना');
  if(!m.foodN){fill(box,kids.concat([gn?el('p',{text:L(rs(gs)+' on '+pl(gn,'grocery order')+'.',gn+' राशन ऑर्डर पर '+rs(gs)+'।')}):null,yr]));return;}
  if(fn)figs.push([rs(sum),L('on '+pl(fn,mix?'dated order':'food order')+(m.days&&m.foodN===a.foodOrders.length?' in '+m.days+' days':''),(m.days&&m.foodN===a.foodOrders.length?m.days+' दिन में ':'')+fn+(mix?' तारीख़ वाले':'')+' ऑर्डर पर')]);
  figs.push([rs(m.avg),L('a food order, on average'+(fn<m.foodN?', over all '+m.foodN:''),(fn<m.foodN?'सभी '+m.foodN+' में ':'')+'औसतन एक ऑर्डर')]);
  if(m.perWeek)figs.push(['~'+rs(m.perWeek),L('a week at this pace','इसी रफ़्तार से हफ़्ते में')]);
  kids.push(el('div',{'class':'figs'},figs.map(function(f){return el('div',{},[el('b',{text:f[0]}),el('span',{text:f[1]})]);})));
  if(mix)kids.push(el('p',{'class':'small',text:L('Another '+rs(m.bare)+' on '+pl(m.bareN,'order')+' came without a date.','और '+m.bareN+' ऑर्डर पर '+rs(m.bare)+', जिनकी तारीख़ नहीं दी गई।')}));
  if(gn)kids.push(el('p',{'class':'small',text:L('Groceries, on top of that: '+rs(gs)+' on '+pl(gn,'order')+'.','इसके अलावा राशन: '+gn+' ऑर्डर पर '+rs(gs)+'।')}));
  if(yr)kids.push(yr);
  kids.push(el('p',{'class':'q',text:pn}),seg(pn,[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']],S.people,function(v){S.people=v;drawMoney();drawMore();refocus('money',pn,v-1);}));
  if(!S.people){fill(box,kids);return;}
  kids.push(el('p',{'class':'q',text:tn}),seg(tn,[['veg',L('Veg thali','वेज थाली')],['nonveg',L('Chicken thali','चिकन थाली')]],S.thali,function(v){S.thali=v;drawMoney();refocus('money',tn,v==='veg'?0:1);}));
  var rate=D.THALI[S.thali],per=m.avg/S.people,top=Math.max(per,rate),times=Math.floor(m.avg/(rate*S.people)),bar=function(x,t,c){return el('div',{},[el('b',{text:rs(x)}),' '+t,el('i',{'aria-hidden':'true','class':c,style:'width:'+x/top*100+'%'})]);};
  kids.push(el('div',{'class':'cmp'},[bar(per,L('a person, ordered in','प्रति व्यक्ति, बाहर से'),'o'),bar(rate,L('a person, cooked at home','प्रति व्यक्ति, घर पर'),'h')]));
  if(times>=2)kids.push(el('p',{style:'margin-top:12px'},[L('One order at '+rs(m.avg)+' would buy about ','एक ऑर्डर के '+rs(m.avg)+' में '+(S.people===1?'एक व्यक्ति':S.people+' लोगों')+' के लिए घर की क़रीब '),el('b',{text:L(times+' home '+(S.thali==='veg'?'veg':'chicken')+' thali meals',times+(S.thali==='veg'?' वेज':' चिकन')+' थालियाँ')}),L(' for '+(S.people===1?'one person':S.people+' people')+'.',' बन जाती हैं।')]));
  var max=a.meals.plates.filter(function(p){return p.counted;}).length,now=a.meals.score.value;
  if(max>=3&&a.meals.enough){
    if(S.k==null||S.k>max)S.k=Math.max(1,Math.round(max/3));
    var lab=el('label',{'class':'q','for':'sl'}),out=el('p',{'class':'out','aria-live':'polite'}),sm=el('p',{'class':'small'}),paint=function(){
      var x=D.swapHome(a,S.k,S.people,rate),full=m.foodN===a.foodOrders.length,ks=x.keep>=1?L('You keep about '+rs(x.keep),'क़रीब '+rs(x.keep)+' बचते हैं'):x.more>=1?L('It costs about '+rs(x.more)+' more','क़रीब '+rs(x.more)+' ज़्यादा लगते हैं'):L('It costs about the same','ख़र्च लगभग उतना ही है');
      lab.textContent=L('Cook '+S.k+' of these '+max+' at home instead','इनमें से '+S.k+' घर पर बनाएँ ('+max+' में से)');
      out.textContent=ks+(x.score>now?L(', and your score for meals goes from '+now+' to '+x.score+'.',', और खाने का स्कोर '+now+' से '+x.score+' हो जाता है।'):L(', and your score for meals stays at '+now+'.',', और स्कोर '+now+' ही रहता है।'));
      sm.textContent=(m.days&&full&&x.keep>=1&&m.days>=14?L('At this pace about '+rs(x.keep/m.days*30)+' a month. ','इसी रफ़्तार से महीने में क़रीब '+rs(x.keep/m.days*30)+'। '):'')+L('Each one is swapped for a full thali. Leaving out a meal is not the goal.','हर एक की जगह पूरी थाली। खाना छोड़ना मक़सद नहीं है।');};
    var sl=el('input',{type:'range',id:'sl',min:1,max:max,step:1,on:{input:function(){S.k=+this.value;paint();}}});sl.value=S.k;paint();kids.push(lab,sl,out,sm);
  }
  kids.push(el('p',{'class':'small',text:L('Home thali: Crisil\'s Roti Rice Rate for '+D.THALI.month+', an all-India average for ingredients and cooking gas (veg \u20b9'+D.THALI.veg+', chicken \u20b9'+D.THALI.nonveg+'). It leaves out your time, and your city will differ. Order totals include delivery and other fees.','घर की थाली: Crisil का Roti Rice Rate, नवंबर 2026, पूरे भारत का औसत, सामान और गैस का (वेज \u20b9'+D.THALI.veg+', चिकन \u20b9'+D.THALI.nonveg+')। इसमें आपका समय नहीं है और आपके शहर में दाम अलग होंगे। ऑर्डर की रकम में डिलीवरी और दूसरी फ़ीस शामिल है।')}));
  fill(box,kids);
}
function reading(name){
  var c=D.classify(name),o={v:0,p:0,r:0,t:0,g:null,d:'',st:false},x=[];if(!c.known)return L('We don\'t know this one','यह हम नहीं पहचानते');if(!c.food)return L('We read: not food','हमने पढ़ा: खाना नहीं');
  c.parts.forEach(function(p){['v','p','r','t'].forEach(function(k){o[k]=Math.max(o[k],p[k]);});if(p.g!=null)o.g=Math.max(o.g||0,p.g);if(p.starch)o.st=true;if(p.diet==='n')o.d=L('non-veg','नॉन-वेज');else if(p.diet==='e'&&!o.d)o.d=L('egg','अंडा');});
  if(o.v)x.push(o.v>=1?L('vegetables or fruit','सब्ज़ी या फल'):L('some vegetables','थोड़ी सब्ज़ी'));if(o.p)x.push(o.p>=1?L('protein','प्रोटीन'):L('a little protein','थोड़ा प्रोटीन'));if(o.g!=null)x.push(o.g>=1?L('whole grain','साबुत अनाज'):o.g>0?L('rice, idli or dosa','चावल, इडली या डोसा'):L('maida','मैदा'));if(o.st&&!o.v)x.push(L('potato','आलू'));if(o.r)x.push(o.r>=1?L('fried','तला'):L('rich','भारी'));if(o.t)x.push(L('sweet or packet','मीठा या पैकेट'));if(o.d)x.push(o.d);
  return L('We read: ','हमने पढ़ा: ')+(x.join(', ')||L('counts neither way','गिनती में नहीं'));
}
function fold(t,kid,open,on){var d=el('details',{on:{toggle:function(){if(on)on(this.open);}}},[el('summary',{text:t}),kid]);if(open)d.open=true;return d;}
function drawMore(){
  var a=S.a,o=a.main,s=a.score,box=$('more'),kids=[],r=S.res,ppl=S.people||2,can=a.enough&&!S.sample;
  if(a.enough){var x=[bars(o)];if(s.snacky||s.lightcap)x.push(el('p',{'class':'small',text:s.snacky?L('The parts add up to more, but the score stops at '+s.value+' because '+s.junk+' of '+s.n.eaten+' orders were only a snack, a sweet or a drink.','हिस्से जुड़कर ज़्यादा बनते हैं, पर स्कोर '+s.value+' पर रुकता है क्योंकि '+s.n.eaten+' में से '+s.junk+' ऑर्डर सिर्फ़ स्नैक, मीठा या ड्रिंक थे।'):L('The parts add up to more, but the score stops at '+s.value+' because most of these plates have vegetables and little else.','हिस्से जुड़कर ज़्यादा बनते हैं, पर स्कोर '+s.value+' पर रुकता है क्योंकि ज़्यादातर थालियों में सब्ज़ी के सिवा कम ही है।')}));
    x.push(el('p',{'class':'small',text:L('Most ordered'+(a.pattern.top?': '+a.pattern.top.name+', '+a.pattern.top.n+' times. ':': nothing twice. ')+(a.pattern.timed>=3&&a.pattern.late?a.pattern.late+' of '+a.pattern.timed+' orders came after 10 pm. ':'')+'We could read '+(o.read===o.names?'all '+o.names:o.read+' of '+o.names)+' names.',(a.pattern.top?'सबसे ज़्यादा: '+w(a.pattern.top.name)+', '+a.pattern.top.n+' बार। ':'')+(a.pattern.timed>=3&&a.pattern.late?a.pattern.timed+' में से '+a.pattern.late+' ऑर्डर रात 10 के बाद आए। ':'')+'हमने '+o.names+' में से '+o.read+' नाम पहचाने।')}));
    kids.push(fold(L('How the score adds up','स्कोर कैसे बना'),el('div',{},x)));}
  var pn=L('For how many people?','कितने लोगों के लिए?'),mn=L('How many meals?','कितने खाने?'),list=D.basket(S.meals,ppl),ck=el('div',{id:'cook'},[el('p',{'class':'small',text:L('For full home thalis, in the raw amounts India\'s dietary guidelines (ICMR-NIN) suggest for an adult who eats about 2,000 kcal.','घर की पूरी थालियों के लिए, कच्ची मात्रा, जैसी ICMR-NIN की गाइडलाइन क़रीब 2,000 कैलोरी खाने वाले वयस्क के लिए बताती है।')}),el('p',{'class':'q',text:pn}),seg(pn,[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']],ppl,function(v){S.people=v;S.cook=true;drawMoney();drawMore();refocus('cook',pn,v-1);}),el('p',{'class':'q',text:mn}),seg(mn,[[3,'3'],[5,'5'],[7,'7'],[10,'10']],S.meals,function(v){S.meals=v;S.cook=true;drawMore();refocus('cook',mn,[3,5,7,10].indexOf(v));}),
    el('ul',{'class':'list'},list.map(function(x){return el('li',{},[el('div',{text:w(x[0])}),el('b',{style:'white-space:nowrap',text:HI?x[1].replace(' kg',' किलो').replace(' g',' ग्राम'):x[1]})]);})),el('button',{'class':'btn quiet wide',type:'button',text:L('Copy this basket for my AI app','यह लिस्ट AI ऐप के लिए कॉपी करें'),on:{click:function(){copy(D.basketPrompt(list,S.meals,ppl,a.jain),L('Copied. Paste it in your AI app.','कॉपी हो गया। अपने AI ऐप में पेस्ट कीजिए।'));}}})]);
  kids.push(fold(L('A grocery list for home thalis','घर की थाली के लिए राशन की लिस्ट'),ck,S.cook,function(v){S.cook=v;}));
  if(S.how==='list'){
    var bits=[],items=0;S.orders.forEach(function(q){items+=q.items.length;});if(r.cancelled)bits.push(L(pl(r.cancelled,'cancelled order')+' left out',r.cancelled+' कैंसल ऑर्डर छोड़े'));if(r.dupes)bits.push(L(pl(r.dupes,'repeated order')+' counted once',r.dupes+' दोहराए ऑर्डर एक बार गिने'));if(r.claimed&&r.claimed!==r.orders.length+r.cancelled+r.dupes)bits.push(L('your AI app said '+r.claimed+', so check that nothing is missing','AI ऐप ने '+r.claimed+' कहा था, देख लीजिए कुछ छूटा तो नहीं'));
    kids.push(fold(L('The '+pl(S.orders.length,'order')+' we read','जो '+S.orders.length+' ऑर्डर पढ़े'),el('div',{},[el('p',{'class':'small',text:L(pl(items,'item')+'. ',items+' चीज़ें। ')+(bits.length?bits.join(', ')+L('. ','। '):'')+L('Remove any order that wasn\'t yours, like one for a party.','जो आपका नहीं था, जैसे पार्टी का, उसे हटा दीजिए।')}),el('ul',{'class':'list'},S.orders.map(function(q,i){
      var head=[q.date?q.date.d+' '+MON[q.date.m-1]+(q.date.y==null?L(', year not shown',', साल नहीं दिखता'):''):null,q.app||null,q.place&&q.place!==q.app?q.place:null,q.total?rs(q.total):null].filter(Boolean).join(', ');
      return el('li',{},[el('div',{},[el('div',{text:q.items.map(function(it){return(it.qty>1?it.qty+' × ':'')+it.name;}).join(', ')}),head?el('small',{text:head}):null]),el('button',{'class':'x',type:'button','aria-label':L('Remove order '+(i+1),'ऑर्डर '+(i+1)+' हटाएँ'),text:'×',on:{click:function(){S.orders.splice(i,1);if(!S.orders.length){back();return;}S.list=true;draw();toast(L('Removed','हटाया'));}}})]);
    }))]),S.list,function(v){S.list=v;}));
    var body=el('div',{}),makeFix=function(){var seen={},l=[];S.orders.forEach(function(q){q.items.forEach(function(it){var k=it.name.toLowerCase();if(!seen[k]){seen[k]=1;l.push(it);}});});body.appendChild(el('ul',{'class':'list fix'},l.slice(0,150).map(function(it,i){return el('li',{},[el('div',{},[el('label',{'for':'fix'+i,text:it.name}),el('p',{'class':'small',text:reading(it.name)}),pickTag(it,'fix'+i,D.classify(it.name).known,true)])]);})));};
    if(S.fix)makeFix();kids.push(fold(L('Fix a dish we read wrong','ग़लत पढ़ा व्यंजन ठीक करें'),body,S.fix,function(v){S.fix=v;if(v&&!body.firstChild)makeFix();}));
  }
  if(can&&S.how==='list')kids.push(el('button',{'class':'link',type:'button',text:L('Save this score to compare later','बाद में मिलाने के लिए यह स्कोर सेव करें'),on:{click:function(){toast(put(KEY,{d:today(),s:s.value,k:o.kind})?L('Saved on this phone','इस फ़ोन में सेव हो गया'):L('This browser doesn\'t allow saving','यह ब्राउज़र सेव नहीं करने देता'));}}}));
  fill(box,kids);
}

/* ---------- the card to share ----------
   The type, the plate and up to three facts. No money, place, date or time of any order; the score only if it is left on. */
var FONT='Anek,"Noto Sans Devanagari",system-ui,sans-serif',PICS={};
function img(n){return PICS[n]||(PICS[n]=new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i);};i.onerror=no;i.src=n;}));}
function wrap(x,t,wd,max){var o=[],l='';t.split(' ').forEach(function(p){var n=l?l+' '+p:p;if(l&&x.measureText(n).width>wd){o.push(l);l=p;}else l=n;});o.push(l);return o.slice(0,max);}
function facts(){var a=S.a,o=[],p=a.pattern,t=p.top;if(t&&t.name.length<=26)o.push(L(t.n+' × '+t.name,t.n+' × '+w(t.name)));o.push(L(pl(a.main.plates.length,a.main.kind==='g'?'basket':'order'),a.main.plates.length+(a.main.kind==='g'?' टोकरियाँ':' ऑर्डर')));if(p.timed>=3&&p.late)o.push(L(p.late+' after 10 pm','रात 10 के बाद '+p.late));return o;}
function paintCard(){
  var ty=type(),v=S.a.score.value,on=S.showScore,night=ty.k==='late',tn={0:['#FFD9AE','#FCE9D3'],1:['#BFE0EF','#E4F0F3'],2:['#FFBE8C','#FBE3CD'],3:['#161D33','#343E5E']}[$('top').getAttribute('data-m')],c=document.createElement('canvas');c.width=1080;c.height=1350;
  var x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1100),ink=night?'#F6F3EC':'#1D2023',soft=night?'#C6CCDA':'#3F4A52';g.addColorStop(0,tn[0]);g.addColorStop(1,tn[1]);x.fillStyle=g;x.fillRect(0,0,1080,1350);
  var f=faces(),sp=f.length?spots(f.length):[];
  return Promise.all([document.fonts&&document.fonts.load?document.fonts.load('700 60px Anek').then(function(){return document.fonts.ready;}):0,img(pic('thali')),img('/app-192.png')].concat(f.map(function(q){return img(pic(q.n));}))).then(function(im){
    x.textAlign='left';x.fillStyle=soft;x.font='550 42px '+FONT;x.fillText(S.a.main.kind==='g'?L('My groceries say','मेरा राशन कहता है'):L('My food orders say','मेरे फ़ूड ऑर्डर कहते हैं'),64,104);
    x.fillStyle=ink;x.font='700 104px '+FONT;var tl=wrap(x,ty.name,960,2),y=208;if(tl.length>1){x.font='700 92px '+FONT;tl=wrap(x,ty.name,960,2);}tl.forEach(function(t){x.fillText(t,60,y);y+=94;});
    x.fillStyle=soft;x.font='500 40px '+FONT;wrap(x,ty.line,952,2).forEach(function(t){x.fillText(t,64,y-26);y+=48;});
    var cy=tl.length>1?748:712,R=tl.length>1?352:376,k=R/186,ox=540-180*k,oy=cy-180*k;
    x.lineWidth=16;x.lineCap='round';if(on){x.strokeStyle=night?'rgba(255,255,255,.18)':'rgba(29,32,35,.12)';x.beginPath();x.arc(540,cy,R+6,0,7);x.stroke();x.strokeStyle=v>=60?(night?'#5CCB92':'#0B6B3A'):v>=40?'#F5B301':'#E0703A';x.beginPath();x.arc(540,cy,R+6,-Math.PI/2,-Math.PI/2+Math.PI*2*v/100);x.stroke();}
    var sh=x.createRadialGradient(552,cy+34,R*.55,552,cy+34,R*1.06);sh.addColorStop(0,'rgba(20,23,28,.5)');sh.addColorStop(.72,'rgba(20,23,28,.22)');sh.addColorStop(1,'rgba(20,23,28,0)');x.fillStyle=sh;x.fillRect(540-R*1.2,cy-R*1.2,R*2.4,R*2.5);
    x.drawImage(im[1],ox+4*k,oy+4*k,352*k,352*k);sp.forEach(function(p,i){var z=p[2]*(BIG[f[i].n]||1)*k;x.drawImage(im[3+i],ox+p[0]*k-z/2,oy+p[1]*k-z/2,z,z);});
    var ft=facts();if(on)ft.unshift(L(v+' out of 100','100 में '+v));ft=ft.slice(0,3);x.font='650 37px '+FONT;var wd=ft.map(function(t){return x.measureText(t).width+52;}),tot=wd.reduce(function(a,b){return a+b;},0)+14*(ft.length-1);while(tot>970&&ft.length>1){ft.pop();tot-=wd.pop()+14;}
    var X=540-tot/2;ft.forEach(function(t,i){x.fillStyle=night?'rgba(255,255,255,.14)':'rgba(255,255,255,.82)';x.beginPath();if(x.roundRect)x.roundRect(X,1136,wd[i],68,34);else x.rect(X,1136,wd[i],68);x.fill();x.fillStyle=ink;x.fillText(t,X+26,1183);X+=wd[i]+14;});
    x.save();x.beginPath();if(x.roundRect)x.roundRect(64,1240,60,60,15);else x.rect(64,1240,60,60);x.clip();x.drawImage(im[2],64,1240,60,60);x.restore();x.font='650 38px '+FONT;x.fillStyle=ink;x.fillText(L('What do yours say? dietai.in/my-orders','आपके क्या कहते हैं? dietai.in/my-orders'),144,1283);
    return new Promise(function(ok,no){c.toBlob(function(b){b?ok(b):no(new Error('no picture'));},'image/png');});
  });
}
function shareLine(){var ty=type(),v=S.a.score.value;return L('My food orders say: '+ty.name+(S.showScore?', '+v+' out of 100':'')+'. What do yours say? ','मेरे फ़ूड ऑर्डर कहते हैं: '+ty.name+(S.showScore?', 100 में से '+v:'')+'। आपके क्या कहते हैं? ')+'https://dietai.in'+(HI?'/hi':'')+'/my-orders/?utm_source=orders_card';}
/* made ready before the tap, because a phone opens its share sheet only straight from one */
function makeCard(){S.card=null;var b=$('cardBtn');b.setAttribute('aria-disabled','true');return paintCard().then(function(b2){S.card=b2;var u=URL.createObjectURL(b2),i=$('cardImg'),old=i.src;i.src=u;i.alt=shareLine().replace(/ https.*/,'');if(/^blob:/.test(old))setTimeout(function(){URL.revokeObjectURL(old);},500);b.setAttribute('aria-disabled','false');}).catch(function(){toast(L('This phone couldn\'t make the picture. Take a screenshot instead.','इस फ़ोन पर तस्वीर नहीं बनी। स्क्रीनशॉट ले लीजिए।'));});}
function openCard(){
  if(S.showScore==null)S.showScore=S.a.score.value>=50;var d=$('cardBox');$('cardScore').checked=S.showScore;$('cardNote').textContent=S.sample?L('This one is from the sample orders. Yours will show your own type.','यह नमूने के ऑर्डर का है। आपका अपना टाइप दिखाएगा।'):L('Only this picture and one line are shared, and only where you send them. Never what you paid, where or when.','सिर्फ़ यह तस्वीर और एक लाइन जाती है, और वहीं जहाँ आप भेजें। कितना दिया, कहाँ से और कब, यह कभी नहीं।');
  if(d.showModal){if(!d.open)d.showModal();}else d.setAttribute('open','');makeCard();
}
function sendCard(){
  var b=S.card,f=null;if(!b){toast(L('One moment, the picture is being made','एक पल, तस्वीर बन रही है'));return;}log('share_plan',{as:'orders'});
  try{f=new File([b],'my-food-type.png',{type:'image/png'});}catch(e){}
  if(f&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],text:shareLine()}).catch(function(){});return;}
  var u=URL.createObjectURL(b),l=el('a',{href:u,download:'my-food-type.png'});document.body.appendChild(l);l.click();setTimeout(function(){l.remove();URL.revokeObjectURL(u);},3000);toast(L('Picture saved','तस्वीर सेव हो गई'));
}

/* ---------- start ---------- */
try{var t0=JSON.parse(sessionStorage.getItem(TAPS)||'{}'),k0;for(k0 in t0)if((MEAL[k0]||SIDE[k0])&&t0[k0]>0)S.taps[k0]=Math.min(20,Math.round(t0[k0]));}catch(e){}
drawTiles();
$('goBtn').addEventListener('click',function(){if(this.getAttribute('aria-disabled')==='true'){buzz(20);toast($('goSay').textContent);return;}start(readTaps(),'tap');});
document.querySelectorAll('[data-ai]').forEach(function(a){a.addEventListener('click',function(){copy(D.PROMPT,L('Prompt copied. Paste it there with your screenshots.','प्रॉम्प्ट कॉपी हो गया। स्क्रीनशॉट के साथ वहाँ पेस्ट कीजिए।'));});});
$('copyP').addEventListener('click',function(){copy(D.PROMPT,L('Prompt copied','प्रॉम्प्ट कॉपी हो गया'));});
$('copyL').addEventListener('click',function(){copy(D.LIVE,L('Prompt copied','प्रॉम्प्ट कॉपी हो गया'));});
$('prompt').textContent=D.PROMPT;
$('paste').hidden=!(navigator.clipboard&&navigator.clipboard.readText);
$('paste').addEventListener('click',function(){navigator.clipboard.readText().then(function(t){$('in').value=t;run(t);},function(){$('in').focus();toast(L('Hold the box and choose Paste','बॉक्स दबाए रखिए और Paste चुनिए'));});});
$('score').addEventListener('click',function(){run($('in').value);});
$('sample').addEventListener('click',function(){run(D.SAMPLE,true);});
$('cardBtn').addEventListener('click',sendCard);$('cardScore').addEventListener('change',function(){S.showScore=this.checked;makeCard();});
$('cardWa').addEventListener('click',function(){log('share_plan',{as:'orders_text'});window.open('https://wa.me/?text='+encodeURIComponent(shareLine()),'_blank','noopener');});
$('cardShut').addEventListener('click',function(){var d=$('cardBox');d.close?d.close():d.removeAttribute('open');});
$('cardBox').addEventListener('click',function(e){if(e.target===this&&this.close)this.close();});
/* somebody who took up the challenge finds it first when coming back */
(function(){var g=goal(),b=$('goalTop');if(!g)return;(function paint(){b.hidden=false;fill(b,goalBox(g,paint).concat([el('button',{'class':'link',type:'button',text:L('Remove the challenge','चैलेंज हटाएँ'),on:{click:function(){goal(null);b.hidden=true;}}})]));})();})();
window.__orders={S:S,run:run,start:start,readTaps:readTaps,paintCard:paintCard,back:back};
})();
