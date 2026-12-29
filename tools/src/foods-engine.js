/* ---------- parse the tables ---------- */
var RAW={},PARTS={},DISHES=[];
function rows(t){return t.split('\n').filter(function(l){return l.trim();}).map(function(l){return l.split('|');});}
rows(RAW_T).forEach(function(r){RAW[r[0]]={id:r[0],n:r[1],hi:r[2],c:r[3],k:+r[4],p:+r[5],f:r[6]||'',u:r[7]||'g'};});
rows(PARTS_T).forEach(function(r){
  var nm=r[1].split('/'),o={};
  (r[6]||'').split(' ').forEach(function(x){if(!x)return;var i=x.indexOf('=');if(i<0)o[x]=1;else o[x.slice(0,i)]=x.slice(i+1);});
  PARTS[r[0]]={id:r[0],n:nm[0],ns:nm[1]||nm[0],hi:r[2],u:r[3],step:+r[4],
    raw:r[5].split(',').map(function(x){var a=x.split(' ');return [a[0],+a[1]];}),
    grain:!!o.grain,jain:o.jain,satvik:o.satvik,vegan:o.vegan,col:r[7]||'t'};
});
rows(GLOSS_T).forEach(function(r){var P=PARTS[r[0]];if(!P)throw new Error('no part '+r[0]);P.n+=' ('+r[1]+')';P.ns+=' ('+r[1]+')';if(r[2])P.hi+=' ('+r[2]+')';});
function slug(s){return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
rows(DISHES_T).forEach(function(r){
  DISHES.push({id:slug(r[0]),t:r[0],hi:r[1],st:r[2]==='-'||r[2]==='V'?[]:r[2].split(','),vr:r[2]==='V',s:r[3],
    parts:r[4].split(',').map(function(x){var a=x.trim().split(' ');return [a[0],+a[1]];})});
});

/* names a state or a dish uses for a food: {state: {food: [one, many, Hindi]}} and {dish id: {food: ...}} */
var WORDS={},NAMES={};
function wordRow(to,r){var n=r[2].split('/');(to[r[0]]=to[r[0]]||{})[r[1]]=[n[0],n[1]||n[0],r[3]];}
rows(WORDS_T).forEach(function(r){(r[0]==='S'?['TN','KL','KA','AP','TS','south']:[r[0]]).forEach(function(s){wordRow(WORDS,[s,r[1],r[2],r[3]]);});});
rows(NAMES_T).forEach(function(r){r[0]=slug(r[0]);wordRow(NAMES,r);});
function renamed(c,w){ /* the same food under another name */
  if(!w)return c;var P={},o={},k;for(k in c.P)P[k]=c.P[k];P.n=w[0];P.ns=w[1];P.hi=w[2];for(k in c)o[k]=c[k];o.P=P;return o;
}
function inHome(c,home){return renamed(c,WORDS[home]&&WORDS[home][c.id]);}

var STATES={PB:'Punjab',HR:'Haryana',DL:'Delhi',UP:'Uttar Pradesh',UK:'Uttarakhand',HP:'Himachal Pradesh',JK:'Jammu and Kashmir',LA:'Ladakh',RJ:'Rajasthan',
  GJ:'Gujarat',MH:'Maharashtra',GA:'Goa',MP:'Madhya Pradesh',CG:'Chhattisgarh',WB:'West Bengal',BR:'Bihar',OD:'Odisha',JH:'Jharkhand',
  TN:'Tamil Nadu',KL:'Keralam',KA:'Karnataka',AP:'Andhra Pradesh',TS:'Telangana',
  AS:'Assam',AR:'Arunachal Pradesh',MN:'Manipur',ML:'Meghalaya',MZ:'Mizoram',NL:'Nagaland',SK:'Sikkim',TR:'Tripura'};
var REGIONS={
  north:{n:'North',st:['PB','RJ','UP','DL','HR','JK','HP','UK','LA'],f:'paratha, rajma, saag'},
  south:{n:'South',st:['TN','KL','KA','AP','TS'],f:'idli, sambar, fish curry'},
  east:{n:'East',st:['WB','BR','OD','JH'],f:'macher jhol, litti, dalma'},
  west:{n:'West',st:['MH','GJ','GA'],f:'thepla, bhakri, usal'},
  central:{n:'Central',st:['MP','CG'],f:'poha, dal bafla, fara'},
  northeast:{n:'North-East',st:['AS','SK','MN','ML','NL','MZ','TR','AR'],f:'tenga, thukpa, galho'},
  pan:{n:'All India',st:[],f:'a bit of everywhere'}
};
var REGION_OF={};Object.keys(REGIONS).forEach(function(r){REGIONS[r].st.forEach(function(s){REGION_OF[s]=r;});});

/* ---------- food rules ----------
   What a home does not cook. Jain: no onion, garlic, roots, eggs, meat, brinjal, mushroom, sprouts,
   yeast, and no raw curd in the same meal as pulses (dwidal). Raw banana stands in for potato.
   Practice differs from family to family, so every dish can still be swapped. */
var RULES={
  none:{n:'No special rules',s:'Everything your diet allows'},
  jain:{n:'Jain',s:'No onion, garlic, potato or other roots',veg:1},
  satvik:{n:'No onion or garlic',s:'As Vaishnav, Swaminarayan and other homes keep it'},
  halal:{n:'Halal',s:'Meat is marked halal in the list and the message',meat:1},
  sikh:{n:'No halal (kutha) meat',s:'For Sikh homes that keep this',meat:1},
  vegan:{n:'Vegan',s:'No milk, curd, paneer or ghee',veg:1},
  /* a fasting day, not an everyday rule: chosen for one day at a time */
  vrat:{n:'Vrat food',s:'No wheat, rice, dal, onion or garlic',veg:1,day:1}
};
var VRAT_OK={};'kuttu jhangora sabudana rajgira potato arbi shakarkand pumpkin lauki rawbanana tomato cucumber papaya milk curd paneer ghee oil peanuts almonds makhana coconut banana fruit jaggery sugar greens'.split(' ').forEach(function(x){VRAT_OK[x]=1;});
var VEGAN_RAW={ghee:'oil',curd:'soycurd',milk:'soymilk',paneer:'tofu'};
var DROP={jain:/[ORJ]/,satvik:/O/,vrat:/O/};
var cache={};
/* The part as this home would make it: what it weighs, its calories and protein, or null. */
function part(id,rule){
  rule=rule||'none';var key=id+'/'+rule;if(key in cache)return cache[key];
  var P=PARTS[id],hops=0;if(!P)throw new Error('no part '+id);
  while(hops++<5){
    var alt=rule==='jain'?P.jain:rule==='satvik'?P.satvik:rule==='vegan'?P.vegan:undefined;
    if(alt===undefined)break;
    if(alt==='0')return cache[key]=null;
    P=PARTS[alt];
  }
  var raw={},k=0,p=0,k0=0,f='',div=P.u==='g'?100:1;
  P.raw.forEach(function(x){
    var R=RAW[x[0]],a=x[1];if(!R)throw new Error('no raw '+x[0]+' in '+id);
    var per=R.u==='pc'?1:100;k0+=R.k*a/per;
    if(DROP[rule]&&DROP[rule].test(R.f))return;
    if(rule==='vrat'&&!VRAT_OK[R.id]){k0=1e9;return;}
    if(rule==='vegan'&&VEGAN_RAW[x[0]]){R=RAW[VEGAN_RAW[x[0]]];}
    raw[R.id]=(raw[R.id]||0)+a/div;k+=R.k*a/per;p+=R.p*a/per;f+=R.f;
  });
  if(k<k0*0.55)return cache[key]=null; /* the main thing in it is not cooked in this home */
  return cache[key]={id:P.id,P:P,k:k/div,p:p/div,raw:raw,f:f,swapped:P.id!==id};
}
var CURD_FOR_JAIN={dahi:['paneerg',40],raita:['kachumber',1],laukiraita:['kachumber',1],chaas:['nimbupani',1],lassi:['doodh',1]};
/* curd that is not cooked: a Jain home does not serve it in the same meal as dal, besan or soya */
var RAWCURD={dahi:1,raita:1,laukiraita:1,chaas:1,lassi:1,curdrice:1,koozh:1,ragijava:1,mishtidoi:1};
function dwidal(ps){return ps.some(function(x){return RAWCURD[x.c.id];})&&ps.some(function(x){return /U/.test(x.c.f)&&!RAWCURD[x.c.id];});}
var SIDE={kachumber:1,chutney:1,greenchutney:1,papad:1,ghee1:1,gur:1,nimbupani:1};
var dishCache={};
/* A dish under a food rule: its parts, its own name if something changed, veg / egg / non-veg. */
function dish(d,rule){
  rule=rule||'none';var key=d.id+'/'+rule;if(key in dishCache)return dishCache[key];
  var ps=[],changed=false;
  for(var i=0;i<d.parts.length;i++){
    var c=part(d.parts[i][0],rule);if(!c)return dishCache[key]=null;
    if(c.swapped)changed=true;
    var own=!c.swapped&&NAMES[d.id]&&NAMES[d.id][d.parts[i][0]];
    ps.push({c:own?renamed(c,own):inHome(c,d.st[0]),q:d.parts[i][1]});
  }
  if(rule==='jain'&&ps.some(function(x){return CURD_FOR_JAIN[x.c.id];})&&ps.some(function(x){return /U/.test(x.c.f)&&!CURD_FOR_JAIN[x.c.id];})){
    ps=ps.map(function(x){var s=CURD_FOR_JAIN[x.c.id];if(!s)return x;changed=true;return {c:inHome(part(s[0],rule),d.st[0]),q:s[0]==='paneerg'?Math.round(s[1]*x.q/25)*25:s[1]*x.q};})
      .filter(function(x){return x.q>0;});
  }
  var seen={},merged=[];ps.forEach(function(x){if(seen[x.c.id])seen[x.c.id].q+=x.q;else{seen[x.c.id]=x;merged.push(x);}});ps=merged;
  var f=ps.map(function(x){return x.c.f;}).join('');
  var g=/M/.test(f)?'n':/E/.test(f)?'e':'v',k=0,p=0;ps.forEach(function(x){k+=x.c.k*x.q;p+=x.c.p*x.q;});
  var o={id:d.id,d:d,t:d.t,hi:d.hi,st:d.st,s:d.s,g:g,ps:ps,k:Math.round(k),p:Math.round(p*10)/10};
  if(changed){o.t=nameOf(ps,'en');o.hi=nameOf(ps,'hi');}
  if(d.id==='kanda-poha'&&DROP[rule]){o.t=rule==='satvik'?'Batata poha':'Poha and boiled chana';o.hi=rule==='satvik'?'बटाटा पोहा':'पोहा और उबला चना';}
  return dishCache[key]=o;
}
/* everyday dishes carry northern words; a southern home reads its own */
var SOUTHERN=[[/\broti\b/g,'chapati'],[/\bdahi\b/g,'curd'],[/^Dahi\b/,'Curd'],[/\bchaas\b/g,'buttermilk'],[/रोटी/g,'चपाती']];
function homeTitle(s,home){if((REGIONS[home]?home:REGION_OF[home])==='south')SOUTHERN.forEach(function(r){s=s.replace(r[0],r[1]);});return s;}
function nameOf(ps,lang){
  var m=ps.filter(function(x){return !SIDE[x.c.id];});if(!m.length)m=ps;
  var n=m.map(function(x){var P=x.c.P;if(P.u==='egg')return lang==='hi'?P.hi.replace('अंडों','अंडा'):'egg '+P.n;return lang==='hi'?P.hi.replace(/ \([^)]*\)/g,''):(x.q>1?P.ns:P.n).replace(/^(plates?|glass(es)?|bowls?|cups?|pieces?|slices?) of /,'').replace(/ \(.*\)/,'');});
  var s=n.length<2?n[0]:n.slice(0,-1).join(', ')+(lang==='hi'?' और ':' and ')+n[n.length-1];
  return s.charAt(0).toUpperCase()+s.slice(1);
}

/* ---------- amounts, the way a cook says them ---------- */
var FR={'0.25':'¼','0.5':'½','0.75':'¾'};
function num(q){var w=Math.floor(q+1e-6),f=Math.round((q-w)*100)/100;if(f>=.99){w++;f=0;}return (w?String(w):'')+(FR[f]||(f?String(f).slice(1):''))||'0';}
var UNIT_HI={katori:'कटोरी',spoon:'चम्मच',g:'ग्राम'};
/* Hindi, as it is said at home: the glass or the plate goes with the number (1 गिलास छाछ), and from two on a पराठा becomes पराठे.
   Returns the amount and the name, so that a list can set them apart. */
var BOX_HI={'गिलास':'गिलास','प्लेट':'प्लेट','कप':'कप','बड़ा कटोरा':'बड़े कटोरे','टुकड़े':'टुकड़े'},MANY_HI=/(पराठा|थेपला|चीला|डोसा|कुलचा|खाखरा|केला|अंडा|रोटला|बाफला|ढोकला|पीठा|धुस्का|पापड़)$/;
function bitsHi(x){
  var P=x.c.P,n=num(x.q),nm=P.hi,m;
  if(UNIT_HI[P.u])return [n+' '+UNIT_HI[P.u],nm];
  if((m=/^(.*) \((गिलास|प्लेट|कप|बड़ा कटोरा|टुकड़े)\)$/.exec(nm)))return [n+' '+(x.q>=2?BOX_HI[m[2]]:m[2]==='टुकड़े'?'टुकड़ा':m[2]),m[1]];
  var base=nm.replace(/ \(.*$/,'');
  if(P.u!=='egg'&&x.q>=2&&MANY_HI.test(base))nm=base.replace(/ा$/,'े').replace(/ का (?=\S+$)/,' के ').replace(/ पका /,' पके ').replace(/^उबला /,'उबले ').replace(/^भुना /,'भुने ')+nm.slice(base.length);
  return [n,nm];
}
function say(x,lang){
  var P=x.c.P,q=x.q,n=num(q);
  if(lang==='hi')return bitsHi(x).join(' ');
  if(P.u==='egg')return n+'-egg '+P.n;
  if(P.u==='g')return n+' g '+P.n;
  if(P.u==='katori')return n+' katori '+P.n;
  if(P.u==='spoon')return n+(q>1?' spoons ':' spoon ')+P.n;
  return n+' '+(q>1?P.ns:P.n);
}
/* tight: for the screen, where a number never stays alone at the end of a line */
function sayAll(ps,lang,tight){return ps.map(function(x){var t=say(x,lang);return tight?t.replace(' ','\u00a0'):t;}).join(', ');}

/* ---------- which dish on which day ---------- */
function rng(seed){var s=seed>>>0;return function(){s=(s+0x6D2B79F5)|0;var t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function shuffle(a,seed){a=a.slice();var r=rng(seed);for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
var SLOTS=[['Breakfast','B','नाश्ता'],['Lunch','L','दोपहर का खाना'],['Evening snack','S','शाम का नाश्ता'],['Dinner','D','रात का खाना']];
function tagsFor(diet,meatFree){return meatFree||diet==='veg'?'v':diet==='egg'?'ve':'ven';}
/* What somebody never eats, whatever the reason: every raw food behind each choice. A dish with any of them is not
   offered at all; nothing is quietly left out of it. */
var NEVER={brinjal:['Brinjal','बैंगन',['brinjal']],mushroom:['Mushroom','मशरूम',['mushroom']],bhindi:['Bhindi','भिंडी',['bhindi']],lauki:['Lauki','लौकी',['lauki']],potato:['Potato','आलू',['potato']],coconut:['Coconut','नारियल',['coconut','cocomilk']],
  soya:['Soya','सोया',['soya','tofu','soymilk','soycurd','fsoy','bhatt']],nuts:['Peanuts and nuts','मूँगफली और मेवे',['peanuts','almonds','soycurd']],milk:['Milk, dahi, paneer','दूध, दही, पनीर',['milk','curd','paneer']],wheat:['Wheat','गेहूँ',['atta','maida','sooji','dalia','bread','pav','noodles']],
  egg:['Egg','अंडा',['egg']],chicken:['Chicken','चिकन',['chicken']],mutton:['Mutton','मटन',['mutton']],fish:['Fish and prawns','मछली और झींगा',['fish','prawn']]};
var banCache={};
function bans(no){var k=(no||[]).join();if(!banCache[k]){var o={};(no||[]).forEach(function(n){(NEVER[n]?NEVER[n][2]:[]).forEach(function(r){o[r]=1;});});banCache[k]=o;}return banCache[k];}
function refused(c,no){if(!no||!no.length)return false;var b=bans(no);for(var r in c.raw)if(b[r])return true;return false;}
function hasRefused(x,no){return !!no&&no.length>0&&x.ps.some(function(y){return refused(y.c,no);});}
/* All dishes one home could be given for a meal, own state first, then the region, then everyday food. When what is
   never eaten leaves too little of that, the rest of India helps out. */
function pool(home,slot,tags,rule,no){
  var P=poolOf(home,slot,tags,rule,no);if(!no||!no.length||P.own.length+P.near.length+P.any.length>4)return P;
  var have={};P.own.concat(P.near,P.any).forEach(function(x){have[x.id]=1;});
  function more(l){l.forEach(function(x){if(!have[x.id]){have[x.id]=1;P.any.push(x);}});}
  P.any=P.any.slice();more(poolOf('pan',slot,tags,rule,no).own);
  if(!P.own.length&&!P.near.length&&P.any.length<2)['L','D','B','S'].forEach(function(s){var Q=poolOf('pan',s,tags,rule,no);more(Q.own);more(Q.any);}); /* a fast with half its foods refused: any vrat dish, at any meal */
  return P;
}
/* can a fasting day be made at all without what this person never eats? */
function vratOk(plan){return !plan.no||!plan.no.length||pool('pan','L','v','vrat',plan.no).any.concat(pool('pan','L','v','vrat',plan.no).own).length>=4;}
function poolOf(home,slot,tags,rule,no){
  var reg=REGIONS[home]?home:REGION_OF[home],own=[],near=[],any=[];
  DISHES.forEach(function(d){
    if(d.s.indexOf(slot)<0||(d.vr&&rule!=='vrat'))return;var x=dish(d,rule);if(!x||tags.indexOf(x.g)<0||hasRefused(x,no))return;
    if(!d.st.length)any.push(x);
    else if(home==='pan'||d.st.indexOf(home)>=0||(home===reg&&d.st.some(function(s){return REGION_OF[s]===reg;})))own.push(x);
    else if(d.st.some(function(s){return REGION_OF[s]===reg;}))near.push(x);
  });
  return {own:own,near:near,any:any};
}
var weekCache={};
/* A week is chosen as a whole, so no main dish comes twice in it. w counts weeks from a fixed Monday. */
function pickWeek(plan,w,alone){
  var lean=plan.lean===undefined?plan.target<1700:!!plan.lean,key=[plan.home,plan.diet,plan.rule,(plan.vd||[]).join(''),lean?1:0,w,alone?'a':'',(plan.no||[]).join()].join('/');if(weekCache[key])return weekCache[key];
  var used={},out=[],nMain=7;
  /* what was served in the last days of the week before does not come straight back */
  if(!alone)pickWeek(plan,w-1,true).slice(3).forEach(function(d){d.dishes.forEach(function(c){used[c.x.id]=.5;});});
  if(plan.diet!=='veg'){var MP=pool(plan.home,'D',plan.diet==='egg'?'e':'en',plan.rule,plan.no);nMain=Math.min(plan.diet==='egg'?4:6,MP.own.length+MP.near.length+MP.any.length);}
  for(var d=0;d<7;d++){
    var free=plan.diet!=='veg'&&(plan.vd||[]).indexOf(d)>=0,tags=tagsFor(plan.diet,free),day=[],mains={};
    var withMeat=tags.length>1&&(d*nMain)%7<nMain?((w*7+d)%2?'D':'L'):'';
    ['B','L','S','D'].forEach(function(slot){
      var tg=tags;if((slot==='L'||slot==='D')&&tags.length>1)tg=slot===withMeat?tags.replace('v',''):'v';
      var P=pool(plan.home,slot,tg,plan.rule,plan.no);
      if(tg!=='v'&&P.own.length+P.near.length+P.any.length<1)P=pool(plan.home,slot,tags,plan.rule,plan.no);
      var seed=hash(plan.home+slot+tg+plan.rule);
      /* Lunch comes from the home state for as long as there are dishes; dinner takes turns with the
         neighbours and everyday food. A different order every week. */
      var o=shuffle(P.own,seed+w*7919),n=shuffle(P.near,seed+w*104729),a=shuffle(P.any,seed+w*1299709),oth=[],mix=[],k=0,few=P.own.length<8?o.map(function(x){return x.id;}):[];
      /* outside the north, everyday roti-sabzi is further from home than a neighbour's rice and dal */
      var near=REGION_OF[plan.home]==='north'||plan.home==='north'||plan.home==='pan'?1:3;
      while(n.length||a.length){for(k=0;k<near&&n.length;k++)oth.push(n.shift());if(a.length)oth.push(a.shift());}
      if(slot==='L')mix=o.concat(oth);
      else while(o.length||oth.length){if(o.length)mix.push(o.shift());if(slot==='B'&&o.length)mix.push(o.shift());if(oth.length)mix.push(oth.shift());}
      var pickOne=function(strict){
        var best=null,seen=0;
        for(var i=0;i<mix.length;i++){var x=mix[i],m=x.ps[0].c.id;
          if(strict>0&&used[x.id]&&!(used[x.id]<1&&few.indexOf(x.id)>=0))continue;
          if(strict>1&&(mains[m]||(slot!=='S'&&x.p<(slot==='B'?6:10))))continue;
          if(!lean||slot==='S')return x;
          /* on a small calorie target, the dish with more protein for its calories out of the next three */
          var v=x.p/x.k;if(!best||v>best.v)best={x:x,v:v};if(++seen>=3)break;
        }
        return best&&best.x;
      };
      /* a small list has to come round again: then the dish served longest ago, never one already on this day */
      var least=function(){var b=null;mix.forEach(function(x){if(day.some(function(c){return c.x.id===x.id;}))return;if(!b||(used[x.id]||0)<(used[b.id]||0))b=x;});return b||mix[0];};
      var got=pickOne(2)||pickOne(1)||least();
      if(!got)throw new Error('nothing for '+key+' '+slot);
      used[got.id]=(used[got.id]||0)+1;got.ps.forEach(function(x){if(!SIDE[x.c.id]&&!x.c.P.grain)mains[x.c.id]=1;});mains[got.ps[0].c.id]=1;
      day.push({slot:slot,x:got,mix:mix});
    });
    out.push({dishes:day,free:free,tags:tags});
  }
  return weekCache[key]=out;
}
/* Somebody who eats veg at a table where the others have egg, fish or meat: a veg dish with the same bread or
   rice, so only the curry is cooked twice. */
function vegFor(plan,x,s,i,day){
  var P=pool(plan.home,SLOTS[s][1],'v',plan.rule||'none',plan.no),l=P.own.concat(P.near,P.any).filter(function(y){return !day.dishes.some(function(c){return c.x.id===y.id;});});
  var g=x.ps.filter(function(y){return y.c.P.grain;})[0],same=g?l.filter(function(y){return y.ps.some(function(z){return z.c.id===g.c.id;});}):[];
  if(same.length)l=same;return l.length?l[hash(plan.home+i+'-'+s)%l.length]:x;
}
/* "Swap": the next dish for that meal that is not already on this day. */
function withSwaps(plan,day,i){
  var l=swapped(plan,day,i);return plan.only==='v'?l.map(function(x,s){return x.g==='v'?x:vegFor(plan,x,s,i,day);}):l;
}
function swapped(plan,day,i){
  var sw=plan.sw||{},put=plan.put||{};
  return day.dishes.map(function(c,s){
    var f=put[i+'-'+s],d=f&&DISHES.filter(function(x){return x.id===f;})[0],y=d&&dish(d,plan.rule);if(y&&!hasRefused(y,plan.no))return y;
    var n=sw[i+'-'+s]|0;if(!n)return plan.fix&&plan.fix[s]||c.x;
    var others=c.mix.filter(function(x){return x.id!==c.x.id&&!day.dishes.some(function(o){return o!==c&&o.x.id===x.id;});});
    n=n%(others.length+1);return n?others[n-1]:c.x;
  });
}
function swapCount(plan,i,s){var day=pickWeek(plan,Math.floor(i/7))[i%7];return day.dishes[s].mix.length;}

/* ---------- portions ----------
   Cutting calories starts with the roti and rice; dal, paneer, egg and fish stay close to a full
   serving, so protein holds up. Every amount is rounded to what a kitchen can measure (half a roti,
   a quarter katori) and the day total is the sum of those rounded amounts, not of a formula. */
function sum(ps){var k=0,p=0;ps.forEach(function(x){k+=x.c.k*x.q;p+=x.c.p*x.q;});return {k:k,p:p};}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function rnd(q,step){return Math.max(step,Math.round(q/step)*step);}
/* lunch and dinner about a third of the day each, breakfast a quarter, the snack the rest: a dish that is light by nature
   gets a little more, a heavy one a little less, and what was added for protein counts for the meal it is in */
var SHARE=[.24,.32,.12,.32];
function sizeMeals(meals,M,adds){
  var all=[],B=0,A=[0,0,0,0];(adds||[]).forEach(function(a){A[a.slot]+=a.c.k*a.q;});
  var base=meals.map(function(m){var k=0;m.ps.forEach(function(x){k+=x.c.k*x.b;});B+=k;return k;}),T=M+A[0]+A[1]+A[2]+A[3];
  function aim(s){return SHARE[s]*T-A[s];}
  meals.forEach(function(m,s){var even=base[s]*M/B,f=clamp(Math.pow(Math.max(aim(s),even*.4)/even,.7),.78,1.3);m.ps.forEach(function(x){x.s=s;x.w=SIDE[x.c.id]?x.b:x.b*f;all.push(x);});});
  var g=all.filter(function(x){return x.c.P.grain;}),o=all.filter(function(x){return !x.c.P.grain;});
  function tot(a,f){var s=0;a.forEach(function(x){s+=x.c.k*(f?x.w:x.q);});return s;}
  function load(s){var k=0;meals[s].ps.forEach(function(x){k+=x.c.k*x.q;});return k/Math.max(60,aim(s));}
  var kG=tot(g,1),kO=tot(o,1),sG=1,sO=1;
  if(M<kG+kO){sG=(M-kO)/kG;if(sG<.62){sG=.62;sO=(M-.62*kG)/kO;if(sO<.78){sO=.78;sG=Math.max(.5,(M-.78*kO)/kG);}}}
  else{var r=M/(kG+kO);sG=Math.min(1.6,r+(r-1)*.25);sO=Math.min(1.4,(M-sG*kG)/kO);}
  g.forEach(function(x){x.q=rnd(clamp(x.w*sG,x.b*.5,x.b*1.8),x.c.P.step);});
  o.forEach(function(x){x.q=SIDE[x.c.id]?x.b:rnd(clamp(x.w*sO,x.b*.6,x.b*1.5),x.c.P.step);});
  /* settle the rounding, roti and rice first, and in the meal that is furthest from its share */
  var lo=M<1450?.6:.75;
  for(var i=0;i<30;i++){
    var diff=M-tot(all),best=null;if(Math.abs(diff)<22)break;
    [[g,.5,1.8],[o,lo,1.5]].forEach(function(L){
      L[0].forEach(function(x){
        if(SIDE[x.c.id])return;var st=x.c.P.step,q=x.q+(diff>0?st:-st),e=x.c.k*st;
        if(q<Math.max(st,x.b*L[1])-1e-6||q>x.b*L[2]+1e-6)return;
        var after=Math.abs(Math.abs(diff)-e)+(L[0]===o?14:0)+clamp((load(x.s)-1)*(diff>0?40:-40),-18,18);
        if(after<Math.abs(diff)-1&&(!best||after<best.after))best={x:x,q:q,after:after};
      });
    });
    if(!best)break;best.x.q=best.q;
  }
}
/* Protein that is still missing, added to a meal instead of listed as a supplement. Ordinary food takes
   turns: dahi, milk, paneer, roasted chana. Soya only comes in when more protein is asked for, or when a
   day would otherwise fall under the daily minimum. */
function boosters(tags,rule,i,more){
  var b=[],v=rule==='vegan',t=((i%3)+3)%3,milk={id:v?'soydoodh':'doodh',slots:[0,2],max:1,step:.5},dahi={id:v?'soydahi':'dahi',slots:[1,3],max:1,step:.5},
    pan={id:v?'tofug':'paneerg',slots:[3,1],max:v?125:75,step:25},soya={id:'soyachunks',slots:[1,3],max:more?50:40,step:10},chana={id:'rchanag',slots:[2],max:30,step:10};
  if(tags.indexOf('e')>=0)b.push({id:'eggb',slots:[0,2],max:3,step:1});
  if(t===0)b.push(dahi,pan,milk);else if(t===1)b.push(pan,milk,chana,dahi);else b.push(dahi,pan,chana,milk);
  if(more)b.unshift(soya);
  return b;
}
var EXTRAS=[{id:'roti',slot:1,max:2,step:1},{id:'doodh',slot:0,max:2,step:1},{id:'bananaf',slot:2,max:2,step:1},{id:'peanutsg',slot:2,max:60,step:15},{id:'roti',slot:3,max:4,step:1}];
function buildDay(plan,i){
  if(plan.vr&&plan.vr[i]&&vratOk(plan)){var q={};for(var z in plan)q[z]=plan[z];q.rule='vrat';q.diet='veg';q.vd=[];q.vr=null;var o=buildDay(q,i);o.vrat=true;return o;}
  var W=pickWeek(plan,Math.floor(i/7)),D=W[((i%7)+7)%7],T=plan.target,PT=plan.protein,rule=plan.rule||'none';
  var picked=withSwaps(plan,D,i);
  var meals=picked.map(function(x,s){return {slot:s,x:x,ps:x.ps.map(function(y){return {c:x.st.length?y.c:inHome(y.c,plan.home),b:y.q,q:y.q};}),adds:[]};});
  var adds=[],B=boosters(D.tags,rule,i,plan.more);
  for(var round=0;round<7;round++){
    var kA=0;adds.forEach(function(a){kA+=a.c.k*a.q;});
    sizeMeals(meals,T-kA,adds);
    var pM=0;meals.forEach(function(m){pM+=sum(m.ps).p;});
    var gap=PT-pM,room=Math.max(0,T*1.02-kMin(meals)),next=[];
    if(gap>6)B.forEach(function(b){
      if(gap<=3)return;var c=part(b.id,rule);if(!c||refused(c,plan.no))return;
      if(b.id==='soyachunks'&&meals.some(function(m){return m.ps.some(function(x){return x.c.raw.soya;});}))return;
      /* into the lighter of the two meals it can go with */
      var slot=null,at=function(s){var k=0;meals[s].ps.forEach(function(x){k+=x.c.k*x.q;});next.forEach(function(a){if(a.slot===s)k+=a.c.k*a.q;});return k/SHARE[s]*(s===b.slots[0]?1:1.08);};
      b.slots.slice().sort(function(m,n){return at(m)-at(n);}).forEach(function(s){
        if(slot!==null)return;var with_=meals[s].ps.concat(next.filter(function(a){return a.slot===s;}));
        if(/^(paneerg|tofug)$/.test(b.id)&&with_.some(function(x){return x.c.raw.paneer||x.c.raw.tofu;}))return;
        if(/dahi|doodh/.test(b.id)&&with_.some(function(x){return x.c.raw.curd||x.c.raw.milk||x.c.raw.soycurd||x.c.raw.soymilk;}))return;
        if(rule==='jain'&&dwidal(with_.concat([{c:c}])))return;
        slot=s;});
      if(slot===null)return;
      var q=Math.min(b.max,Math.ceil(gap/c.p/b.step-.2)*b.step,Math.floor(room/c.k/b.step)*b.step);
      if(!(q>0)||(b.id==='soyachunks'&&q<20))return;
      next.push({id:b.id,c:inHome(c,plan.home),q:q,slot:slot});gap-=q*c.p;room-=q*c.k;
    });
    var same=JSON.stringify(next.map(function(a){return [a.id,a.q];}))===JSON.stringify(adds.map(function(a){return [a.id,a.q];}));
    adds=next;if(same)break;
  }
  var kA2=0;adds.forEach(function(a){kA2+=a.c.k*a.q;});sizeMeals(meals,T-kA2,adds);
  function total(){var k=0,p=0;meals.forEach(function(m){var s=sum(m.ps);k+=s.k;p+=s.p;});adds.forEach(function(a){k+=a.c.k*a.q;p+=a.c.p*a.q;});return {k:k,p:p};}
  /* a very high target: everyday foods on top, because a portion can only grow so far. Each one goes to the meal that is
     furthest below its share of the day, so a big eater's lunch and dinner both grow */
  var t=total(),guard=0;
  function at(s){var k=sum(meals[s].ps).k;adds.forEach(function(a){if(a.slot===s)k+=a.c.k*a.q;});return k/SHARE[s];}
  while(T-t.k>Math.max(60,T*.03)&&guard++<24){
    var did=EXTRAS.slice().sort(function(m,n){return at(m.slot)-at(n.slot);}).some(function(E){
      /* one more of the bread or rice that is on that plate anyway, so nobody bakes a second kind for one roti */
      var own=E.id==='roti'&&meals[E.slot].ps.filter(function(x){return x.c.P.grain&&x.c.id===x.c.P.id;})[0];
      if(own)E={id:own.c.id,slot:E.slot,max:own.c.P.u==='pc'?E.max:E.max-1,step:own.c.P.u==='pc'?1:.5};else if(E.slot===1)return false;
      var id=E.id==='doodh'&&rule==='vegan'?'soydoodh':E.id==='roti'&&rule==='vrat'?'kutturoti':E.id,c2=own?own.c:part(id,rule),have=adds.filter(function(a){return a.id===id&&a.ex&&a.slot===E.slot;})[0];
      if(!c2||refused(c2,plan.no)||T-t.k<c2.k*E.step*.6)return false;
      if(have&&have.q>=E.max)return false;
      if(have)have.q+=E.step;else adds.push({id:id,c:inHome(c2,plan.home),q:E.step,slot:E.slot,ex:1});
      return true;
    });
    if(!did)break;t=total();
  }
  /* a spoonful of rice next to a roti is nobody's lunch: it becomes half a roti */
  meals.forEach(function(m){var gr=m.ps.filter(function(x){return x.c.P.grain;});if(gr.length<2)return;gr.forEach(function(x){
    if(x.c.P.u!=='katori'||x.q>.25)return;var y=gr.filter(function(z){return z!==x&&z.c.P.u==='pc';})[0];if(!y)return;y.q+=y.c.P.step;x.q=0;});m.ps=m.ps.filter(function(x){return x.q>0;});});
  adds.forEach(function(a){
    var same=meals[a.slot].ps.filter(function(x){return x.c.id===a.c.id;})[0];
    if(same)same.q+=a.q;else meals[a.slot].adds.push(a);
  });
  var out={i:i,target:T,protein:PT,free:D.free,meals:meals.map(function(m){
    var s=sum(m.ps.concat(m.adds)),nm=SLOTS[m.slot][0];
    return {slot:m.slot,name:nm,hiName:SLOTS[m.slot][2],id:m.x.id,t:m.x.st.length?m.x.t:homeTitle(m.x.t,plan.home),hi:m.x.st.length?m.x.hi:homeTitle(m.x.hi,plan.home),g:m.x.g,st:m.x.st,ps:m.ps,adds:m.adds,k:Math.round(s.k),p:Math.round(s.p)};
  })};
  out.totK=out.meals.reduce(function(s,m){return s+m.k;},0);out.totP=out.meals.reduce(function(s,m){return s+m.p;},0);
  out.off=out.totK-T;out.low=!!plan.pmin&&out.totP<plan.pmin;
  return out.low&&!plan.fixing?enough(plan,i,out,picked,D):out;
}
/* A day under the minimum for protein (0.83 g for each kg, the ICMR-NIN figure for adults) is built again, a step at a
   time, until it is over it: soya allowed; then a dish with more protein for its calories in place of one that nobody
   chose by hand; then up to 12% more calories, which the page says. A day that is still under it is marked low. */
function enough(plan,i,out,picked,D){
  var T=plan.target,best=out,fix={},hand=function(s){return (plan.sw&&plan.sw[i+'-'+s])||(plan.put&&plan.put[i+'-'+s]);};
  function go(f,up){
    var q={},k;for(k in plan)q[k]=plan[k];q.fixing=1;q.more=1;q.fix=f;q.vr=plan.vr;if(up){q.target=Math.round(T*(1+up));q.protein=Math.max(plan.protein,plan.pmin+5);}
    var o=buildDay(q,i);o.target=T;o.off=o.totK-T;if(up)o.raised=Math.max(0,o.off);return o;
  }
  function keep(o){if(!o.low&&best.low||o.low===best.low&&o.totP>best.totP)best=o;return !best.low;}
  if(keep(go(fix)))return best;
  for(var n=0;n<4;n++){var s=[3,1,0,2][n];if(hand(s))continue;
    var top=null,on=picked.map(function(x,j){return (fix[j]||x).id;}),l=D.dishes[s].mix.filter(function(x){return on.indexOf(x.id)<0&&x.p/x.k>picked[s].p/picked[s].k;}).sort(function(a,b){return b.p/b.k-a.p/a.k;}).slice(0,6);
    l.forEach(function(x){var f={},j;for(j in fix)f[j]=fix[j];f[s]=x;var o=go(f);if(!top||o.totP>top.o.totP)top={x:x,o:o};});
    if(top&&top.o.totP>best.totP){fix[s]=top.x;if(keep(top.o))return best;}
  }
  for(var u=1;u<=3;u++)if(keep(go(fix,.04*u)))return best;
  return best;
}
function kMin(meals){var k=0;meals.forEach(function(m){m.ps.forEach(function(x){k+=x.c.k*x.b*(x.c.P.grain?.55:SIDE[x.c.id]?1:.85);});});return k;}

/* ---------- groceries: the raw amounts of everything on the plates ---------- */
function groceries(days){
  var bag={};days.forEach(function(d){d.meals.forEach(function(m){m.ps.concat(m.adds).forEach(function(x){for(var r in x.c.raw)bag[r]=(bag[r]||0)+x.c.raw[r]*x.q;});});});
  return bag;
}
var AISLES=[['g','Grains and flour','अनाज और आटा'],['p','Dal and pulses','दालें'],['d','Dairy and eggs','दूध, दही, अंडे'],['m','Meat and fish','मांस और मछली'],['v','Vegetables and fruit','सब्ज़ी और फल'],['n','Nuts and sweet','मेवे और मीठा'],['o','Oil and ghee','तेल और घी']];
function amount(id,q){
  var R=RAW[id];if(R.u==='pc')return Math.max(1,Math.ceil(q-.05))+'';
  var u=R.u==='ml'?['ml','L']:['g','kg'];
  if(q>=950)return (Math.ceil(q/100)/10)+' '+u[1];
  return (q<50?Math.max(5,Math.ceil(q/5)*5):Math.ceil(q/25)*25)+' '+u[0];
}
