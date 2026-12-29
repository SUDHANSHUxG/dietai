#!/usr/bin/env node
/* Builds the planner pages from tools/src: foods.js, index.html (English) and hi/index.html (Hindi).
   The output is plain static HTML committed to the repo; GitHub Pages serves it as it is.
       node tools/build-site.js */
'use strict';
const fs=require('fs'),path=require('path');
const SRC=process.env.SRC||path.join(__dirname,'src'),OUT=process.env.OUT||path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(SRC,f),'utf8');
const wr=(f,s)=>{const p=path.join(OUT,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s);return p;};
/* what visitors download carries no comments and no indentation; both stay here in tools/src */
const slim=s=>s.replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm,'').replace(/[ \t]+\/\*[^\n]*?\*\/[ \t]*$/gm,'').replace(/^[ \t]+/gm,'').replace(/\n{2,}/g,'\n');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* L('English','हिंदी') in the scripts: each page is shipped with its own language only, which makes both a third
   lighter. A small reader walks the code (strings, comments, patterns, brackets) so that a comma or a bracket inside
   a text is never taken for the end of one. */
function oneLanguage(js,hi){
  const skip=i=>{ // from the start of a string, comment or pattern to just after its end
    const c=js[i];
    if(c==='/'&&js[i+1]==='*')return js.indexOf('*/',i+2)+2;
    if(c==='/'&&js[i+1]==='/'){const n=js.indexOf('\n',i);return n<0?js.length:n;}
    if(c==='/'){let cls=false;for(let k=i+1;k<js.length;k++){if(js[k]==='\\')k++;else if(js[k]==='[')cls=true;else if(js[k]===']')cls=false;else if(js[k]==='/'&&!cls)return k+1;}}
    for(let k=i+1;k<js.length;k++){if(js[k]==='\\')k++;else if(js[k]===c)return k+1;}
    throw new Error('open text at '+js.slice(i,i+60));
  };
  const opens=(i,from)=>{const c=js[i];if(c==="'"||c==='"'||c==='`')return true;if(c!=='/')return false;if(js[i+1]==='*'||js[i+1]==='/')return true;let k=i-1;while(k>=from&&/\s/.test(js[k]))k--;return k<0||/[(,=:[!&|?{};+]/.test(js[k])||/\breturn$/.test(js.slice(Math.max(0,k-6),k+1));};
  let out='',i=0,n=0;
  while(i<js.length){
    if(js[i]==='L'&&js[i+1]==='('&&!/[\w$.]/.test(js[i-1]||' ')&&!/function $/.test(js.slice(Math.max(0,i-9),i))){
      let k=i+2,depth=0,cut=-1;
      for(;;){if(k>=js.length)throw new Error('open L( at '+js.slice(i,i+60));if(opens(k,i)){k=skip(k);continue;}const c=js[k];if('([{'.includes(c))depth++;else if(')]}'.includes(c)){if(!depth)break;depth--;}else if(c===','&&!depth&&cut<0)cut=k;k++;}
      if(cut<0)throw new Error('one language only: '+js.slice(i,k+1));
      const part=oneLanguage(hi?js.slice(cut+1,k):js.slice(i+2,cut),hi);
      out+=/^\s*('([^'\\]|\\.)*'|"([^"\\]|\\.)*")\s*$/.test(part)?part:'('+part+')';n++;i=k+1;continue;
    }
    if(opens(i,0)){const e=skip(i);out+=js.slice(i,e);i=e;continue;}
    out+=js[i++];
  }
  return out;
}
// ---- foods.js -------------------------------------------------------------
const foods="/* Diet AI: the food tables and the portion maths. Built by tools/build-site.js from tools/src. */\n(function(root){\n'use strict';\n"+
  ['foods-data-1.js','foods-data-2.js','foods-data-3.js','foods-data-4.js','foods-data-5.js','foods-engine.js'].map(f=>slim(rd(f))).join('')+
  "var API={RAW:RAW,PARTS:PARTS,DISHES:DISHES,STATES:STATES,REGIONS:REGIONS,REGION_OF:REGION_OF,RULES:RULES,SLOTS:SLOTS,AISLES:AISLES,SIDE:SIDE,part:part,dish:dish,pool:pool,pickWeek:pickWeek,buildDay:buildDay,swapCount:swapCount,groceries:groceries,amount:amount,say:say,bitsHi:bitsHi,sayAll:sayAll,num:num,tagsFor:tagsFor,dwidal:dwidal,NEVER:NEVER,hasRefused:hasRefused,vratOk:vratOk};\n"+
  "if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.FOOD=API;\n})(typeof window!=='undefined'?window:this);\n";
wr('foods.js',foods);

// ---- the page, once in each language ----------------------------------------
const FLAGS=require(path.join(SRC,'flags.js')),SELLER=require(path.join(SRC,'seller.js')),flagged=s=>s.replace(/\/\*flag:(\w+)\*\/false/g,(m,k)=>String(Boolean(FLAGS[k]))).replace('/*seller*/null',()=>SELLER.ready?JSON.stringify({n:SELLER.s.legal,e:SELLER.s.email,p:SELLER.s.phone.replace(/ /g,'\u00a0')}):'null');
const js=['app1.js','tour.js','plate.js','plans.js','app2.js','pay.js',FLAGS.account?'account.js':'account-off.js','app3.js'].map(f=>slim(flagged(rd(f)))).join('\n');
const JSL={en:oneLanguage(js,false),hi:oneLanguage(js,true)};
const css=rd('style.css').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\n\s*/g,'\n').trim();
/* {{me_y}} in a text is the price in tools/src/plans.js */
const PLANS=require(path.join(SRC,'plans.js')),priced=s=>s.replace(/\{\{((?:me|home|gift)_[a-z0-9]+)\}\}/g,(m,k)=>'₹'+PLANS[k].r.toLocaleString('en-IN'));
/* an entry with a fifth word is only there when that flag is on, or off with a ! before it; <!--plans--> parts work inside a text too */
const faq=JSON.parse(priced(rd('faq.json'))).filter(f=>!f[4]||(f[4][0]==='!'?!FLAGS[f[4].slice(1)]:FLAGS[f[4]])).map(f=>f.slice(0,4).map(t=>FLAGS.blocks(t)));
let guides=[];try{guides=JSON.parse(fs.readFileSync(path.join(OUT,'tools','guides.json'),'utf8'));}catch(e){}
const F=require(path.resolve(OUT,'foods.js')),N=Math.floor(F.DISHES.length/10)*10;
/* the example message on the first page is a real plan, not written by hand */
const demo=(()=>{const d=F.buildDay({home:'UP',diet:'veg',rule:'satvik',target:1800,protein:84,pmin:58,vd:[]},20815);
  return ['*आज का खाना*, एक व्यक्ति के लिए',''].concat(...[1,3].map(s=>{const m=d.meals[s];return [(s===1?'☀️ *दोपहर का खाना*: ':'🌙 *रात का खाना*: ')+m.hi,F.sayAll(m.ps.concat(m.adds),'hi'),''];})).concat('ध्यान रखें: प्याज़ और लहसुन नहीं। हींग और टमाटर डालें।').join('\n').replace(/\*([^*]+)\*/g,'<b>$1</b>');})();
/* the first plate is part of the page, so the food is there before any script has run */
const hero=lang=>{
  const vm=require('vm'),c={F,LANG:lang};vm.createContext(c);vm.runInContext('function esc(s){return String(s).replace(/[&<>"]/g,function(c){return "&#"+c.charCodeAt(0)+";";});}'+rd('plate.js'),c);
  let b=null;['L','D'].forEach(t=>{if(!b)F.DISHES.forEach(d=>{if(d.st[0]!=='GJ'||!d.s.includes(t)||d.vr)return;const x=F.dish(d,'none');if(x.g==='v'&&(!b||x.ps.length>b.ps.length))b=x;});});
  const t=lang==='hi'?b.hi+', गुजरात':b.t+', Gujarat';c.ps=b.ps;c.t=lang==='hi'?b.hi:b.t;
  return {plate:vm.runInContext('plateSVG(ps,{label:t})',c),cap:`<b>${esc(t)}</b><span>${esc(F.sayAll(b.ps,lang,1))}</span>`};
};
/* every guide, grouped like the foot of a good shop: four closed lines on a phone, four open columns on a computer */
const RULES=['vegetarian-indian-diet-plan','vegan-indian-diet-plan','jain-diet-plan','no-onion-no-garlic-diet-plan',...(FLAGS.vrat?['navratri-vrat-diet-plan']:[]),'halal-indian-diet-plan'],
  NEEDS=['indian-diet-plan-for-weight-loss','indian-diet-plan-for-weight-gain','1200-calorie-indian-diet-plan','1500-calorie-indian-diet-plan','1800-calorie-indian-diet-plan','2000-calorie-indian-diet-plan','indian-food-calorie-chart','diet-plan-price-india','indian-diet-plan-abroad'],
  PARTS=['31-kitchens-in-31-days','north-indian-diet-plan','south-indian-diet-plan','east-indian-diet-plan','west-indian-diet-plan','central-indian-diet-plan','north-east-indian-diet-plan'];
function directory(hi){
  const name=g=>hi&&g.hi?g.hi:g.name,by=l=>l.map(s=>guides.find(g=>g.slug===s)).filter(Boolean),known=new Set([...RULES,...NEEDS,...PARTS]),
    states=guides.filter(g=>!known.has(g.slug)).sort((a,b)=>name(a).localeCompare(name(b),hi?'hi':'en'));
  return [[hi?'राज्य के हिसाब से':'By state',states],[hi?'खाने के नियम से':'By food rule',by(RULES)],[hi?'लक्ष्य और कैलोरी से':'By goal and calories',[...by(NEEDS),{slug:'my-orders',name:'Food order score',hi:'फ़ूड ऑर्डर का स्कोर',hs:'hi/my-orders'}]],[hi?'इलाके के हिसाब से':'By region',by(PARTS)]]
    .map(([t,l])=>`<details open><summary>${t}</summary><ul>${l.map(g=>`<li><a href="/${hi&&g.hs?g.hs:g.slug}/">${esc(name(g))}${hi&&!g.hs?' <small lang="en">English</small>':''}</a></li>`).join('')}</ul></details>`).join('\n');
}
function page(lang){
  const hi=lang==='hi';let h=FLAGS.blocks(rd('page.html')),n=(h.match(/ data-hi="/g)||[]).length,done=0;
  const q=faq.map(f=>hi?[f[2],f[3]]:[f[0],f[1]]);
  h=h.replace('<!--FAQ-->',q.map(f=>`<details><summary>${esc(f[0])}</summary><div class="fa">${esc(f[1])}</div></details>`).join('\n'));
  h=h.replace('<!--DEMO-->',demo);const first=hero(lang);h=h.replace('id="heroPlate"></div>',()=>'id="heroPlate">'+first.plate+'</div>').replace('id="heroCap"></div>',()=>'id="heroCap">'+first.cap+'</div>');
  h=h.replace('<!--GUIDES-->',directory(hi));
  const url=hi?'https://dietai.in/hi/':'https://dietai.in/';
  const ld=[{'@context':'https://schema.org','@type':'WebApplication',name:'Diet AI',alternateName:['DietAI','Diet AI India'],url,inLanguage:hi?'hi':'en-IN',applicationCategory:'HealthApplication',operatingSystem:'Any (runs in the browser)',isAccessibleForFree:true,
    description:hi?'भारतीय खाने का मुफ़्त डाइट प्लानर, AI की मदद से बना: 31 राज्यों और प्रदेशों का घर का खाना, जैन से नॉन-वेज तक, और रोज़ का डाइट चार्ट अनुमानित मात्रा, कैलोरी और प्रोटीन के साथ।':'Free diet planner for Indian food, built with AI: home dishes from 31 states and territories, food rules from Jain to non-veg, and a diet chart for every day with estimated portions, calories and protein.',
    offers:{'@type':'Offer',price:'0',priceCurrency:'INR'},featureList:hi?undefined:['Free Indian diet chart for today, without sign-up','Indian meal plans by state','Jain, no onion-garlic, halal, Sikh and vegan food rules','Estimated portions in roti, katori and grams','Message for the cook in Hindi or English','Weekly grocery list']},
    {'@context':'https://schema.org','@type':'FAQPage',mainEntity:q.map(f=>({'@type':'Question',name:f[0],acceptedAnswer:{'@type':'Answer',text:f[1]}}))}];
  h=h.replace('<!--LD-->',()=>`<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
  // the Hindi of every line sits beside it in data-hi
  h=h.replace(/<meta name="description" content="([^"]*)" data-hi="([^"]*)"\/>/,(m,a,b)=>{done++;return `<meta name="description" content="${hi?b:a}"/>`;});
  h=h.replace(/<(\w+)([^<>]*?) data-hi="([^"]*)"([^<>]*)>([^<]*)<\/\1>/g,(m,t,a,x,b,en)=>{done++;return `<${t}${a}${b}>${hi?x:en}</${t}>`;});
  if(done!==n)throw new Error(`data-hi: ${n} lines, ${done} handled; first left: `+(h.match(/<[^>]*data-hi="[^>]*>.{0,60}/)||[''])[0]);
  if(hi){
    h=h.replace('<html lang="en-IN">','<html lang="hi">').replace('<link rel="canonical" href="https://dietai.in/"/>','<link rel="canonical" href="https://dietai.in/hi/"/>').replace('<link rel="manifest" href="/manifest.json"/>','<link rel="manifest" href="/hi/manifest.json"/>')
      .replace('<meta property="og:url" content="https://dietai.in/"/>','<meta property="og:url" content="https://dietai.in/hi/"/>')
      .replace('<meta property="og:title" content="Free Indian diet plan, from your own kitchen"/>','<meta property="og:title" content="आपकी अपनी रसोई का मुफ़्त डाइट प्लान"/>')
      .replace(/<meta property="og:description" content="[^"]*"\/>/,'<meta property="og:description" content="31 राज्यों और प्रदेशों के 280 घरेलू व्यंजन, जैन से नॉन-वेज तक, आपके लिए अनुमानित मात्रा में। मुफ़्त, साइन-अप नहीं।"/>')
      .replace('<a class="mark" href="/">','<a class="mark" href="/hi/">').replace(/ href="\/my-orders\/"/g,' href="/hi/my-orders/"')
      .replace('href="/hi/" lang="hi" hreflang="hi">हिंदी</a>','href="/" lang="en" hreflang="en-IN">English</a>');
  }
  h=h.replace(/\{\{DISHES\}\}/g,N).replace(/280 घरेलू/g,N+' घरेलू');
  h=h.replace('/*CSS*/',()=>css).replace('/*JS*/',()=>JSL[lang]);
  return h;
}
wr('index.html',page('en'));wr('hi/index.html',page('hi'));
// ---- what a phone shows when the app is put on the home screen ---------------
const SHOTS=[['today','Today\u2019s plate, with your amounts','आज की थाली, आपकी मात्रा के साथ'],['dinner','A new kitchen from another state','दूसरे राज्य की नई रसोई'],['family','One pot, everybody\u2019s own plate','एक ही खाना, सबकी अपनी थाली'],['kitchens','31 kitchens of India','भारत की 31 रसोइयाँ'],['week','The whole week and one grocery list, in the \u20b999 pack','पूरा हफ़्ता और एक किराने की लिस्ट, ₹99 के पैक में']];
const manifest=hi=>{const at=hi?'/hi/':'/',icon=[{src:'/app-192.png',sizes:'192x192',type:'image/png'}];return JSON.stringify({
  id:at+'?source=pwa',start_url:at+'?source=pwa',scope:'/',lang:hi?'hi':'en-IN',dir:'ltr',
  name:hi?'Diet AI: आपकी अपनी रसोई का प्लान':'Diet AI: plans from your own kitchen',short_name:'Diet AI',
  description:hi?'आज की थाली, आपकी अपनी रसोई से: रोटी, कटोरी और ग्राम में। मुफ़्त, निजी, साइन-अप नहीं।':'Today\u2019s plate from your own kitchen, in rotis, katoris and grams. Free, private, no sign-up.',
  display:'standalone',orientation:'any',background_color:'#F1F3F3',theme_color:'#F1F3F3',categories:['health','fitness','food'],
  icons:[{src:'/app-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/app-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/app-512-maskable.png',sizes:'512x512',type:'image/png',purpose:'maskable'}],
  shortcuts:[{name:hi?'मेरा हफ़्ता':'My week',url:at+'?tab=week&source=pwa',icons:icon},{name:hi?'भारत की रसोइयाँ':'Kitchens of India',url:at+'?tab=kitchens&source=pwa',icons:icon}],
  screenshots:SHOTS.map(s=>({src:'/shots/'+(hi?'hi-':'')+s[0]+'.jpg',sizes:'780x1688',type:'image/jpeg',form_factor:'narrow',label:s[hi?2:1]})).concat([{src:'/shots/'+(hi?'hi-':'')+'wide.jpg',sizes:'1440x900',type:'image/jpeg',form_factor:'wide',label:hi?SHOTS[0][2]:SHOTS[0][1]}])
},null,1)+'\n';};
wr('manifest.json',manifest(false));wr('hi/manifest.json',manifest(true));
console.log('foods.js',foods.length,'index.html',fs.statSync(path.join(OUT,'index.html')).size,'hi/index.html',fs.statSync(path.join(OUT,'hi/index.html')).size);
