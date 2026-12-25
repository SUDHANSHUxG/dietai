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
  "var API={RAW:RAW,PARTS:PARTS,DISHES:DISHES,STATES:STATES,REGIONS:REGIONS,REGION_OF:REGION_OF,RULES:RULES,SLOTS:SLOTS,AISLES:AISLES,SIDE:SIDE,part:part,dish:dish,pool:pool,pickWeek:pickWeek,buildDay:buildDay,swapCount:swapCount,groceries:groceries,amount:amount,say:say,sayAll:sayAll,num:num,tagsFor:tagsFor,dwidal:dwidal,NEVER:NEVER,hasRefused:hasRefused,vratOk:vratOk};\n"+
  "if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.FOOD=API;\n})(typeof window!=='undefined'?window:this);\n";
wr('foods.js',foods);

// ---- the page, once in each language ----------------------------------------
const js=['app1.js','tour.js','plate.js','plans.js','app2.js','pay.js','account.js','app3.js'].map(f=>slim(rd(f))).join('\n');
const JSL={en:oneLanguage(js,false),hi:oneLanguage(js,true)};
const css=rd('style.css').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\n\s*/g,'\n').trim();
/* {{me_y}} in a text is the price in tools/src/plans.js */
const PLANS=require(path.join(SRC,'plans.js')),priced=s=>s.replace(/\{\{((?:me|home|gift)_[a-z0-9]+)\}\}/g,(m,k)=>'₹'+PLANS[k].r.toLocaleString('en-IN'));
const faq=JSON.parse(priced(rd('faq.json')));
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
  return {plate:vm.runInContext('plateSVG(ps,{label:t})',c),cap:`<b>${esc(t)}</b><span>${esc(F.sayAll(b.ps,lang))}</span>`};
};
function page(lang){
  const hi=lang==='hi';let h=rd('page.html'),n=(h.match(/ data-hi="/g)||[]).length,done=0;
  const q=faq.map(f=>hi?[f[2],f[3],f[4]]:[f[0],f[1],f[4]]);
  h=h.replace('<!--FAQ-->',q.map(f=>`<details${f[2]?` class="${f[2]}"`:''}><summary>${esc(f[0])}</summary><div class="fa">${esc(f[1])}</div></details>`).join('\n'));
  h=h.replace('<!--DEMO-->',demo);const first=hero(lang);h=h.replace('id="heroPlate"></div>',()=>'id="heroPlate">'+first.plate+'</div>').replace('id="heroCap"></div>',()=>'id="heroCap">'+first.cap+'</div>');
  h=h.replace('<!--GUIDES-->',guides.map(g=>`<a href="/${hi&&g.hs?g.hs:g.slug}/">${esc(hi&&g.hi?g.hi:g.name)}</a>`).join('\n'));
  const url=hi?'https://dietai.in/hi/':'https://dietai.in/';
  const ld=[{'@context':'https://schema.org','@type':'WebApplication',name:'Diet AI',url,inLanguage:hi?'hi':'en-IN',applicationCategory:'HealthApplication',operatingSystem:'Any (runs in the browser)',isAccessibleForFree:true,
    description:hi?'भारत के 31 राज्यों और प्रदेशों के घर के खाने से मुफ़्त डाइट प्लान, जैन से नॉन-वेज तक, हर खाने की सही मात्रा के साथ।':'Free Indian diet planner: home dishes from 31 states and territories, food rules from Jain to non-veg, and exact portions for each person.',
    offers:{'@type':'Offer',price:'0',priceCurrency:'INR'},featureList:hi?undefined:['Indian meal plans by state','Jain, no onion-garlic, halal, Sikh and vegan food rules','Exact portions in roti, katori and grams','Message for the cook in Hindi or English','Weekly grocery list']},
    {'@context':'https://schema.org','@type':'FAQPage',mainEntity:q.map(f=>({'@type':'Question',name:f[0],acceptedAnswer:{'@type':'Answer',text:f[1]}}))}];
  h=h.replace('<!--LD-->',()=>`<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
  // the Hindi of every line sits beside it in data-hi
  h=h.replace(/<meta name="description" content="([^"]*)" data-hi="([^"]*)"\/>/,(m,a,b)=>{done++;return `<meta name="description" content="${hi?b:a}"/>`;});
  h=h.replace(/<(\w+)([^<>]*?) data-hi="([^"]*)"([^<>]*)>([^<]*)<\/\1>/g,(m,t,a,x,b,en)=>{done++;return `<${t}${a}${b}>${hi?x:en}</${t}>`;});
  if(done!==n)throw new Error(`data-hi: ${n} lines, ${done} handled; first left: `+(h.match(/<[^>]*data-hi="[^>]*>.{0,60}/)||[''])[0]);
  if(hi){
    h=h.replace('<html lang="en-IN">','<html lang="hi">').replace('<link rel="canonical" href="https://dietai.in/"/>','<link rel="canonical" href="https://dietai.in/hi/"/>')
      .replace('<meta property="og:url" content="https://dietai.in/"/>','<meta property="og:url" content="https://dietai.in/hi/"/>')
      .replace('<meta property="og:title" content="Free Indian diet plan, from your own kitchen"/>','<meta property="og:title" content="आपकी अपनी रसोई का मुफ़्त डाइट प्लान"/>')
      .replace(/<meta property="og:description" content="[^"]*"\/>/,'<meta property="og:description" content="31 राज्यों और प्रदेशों के 280 घरेलू व्यंजन, जैन से नॉन-वेज तक, आपके लिए सही मात्रा में। मुफ़्त, साइन-अप नहीं।"/>')
      .replace('<a class="mark" href="/">','<a class="mark" href="/hi/">')
      .replace('href="/hi/" lang="hi" hreflang="hi">हिंदी</a>','href="/" lang="en" hreflang="en-IN">English</a>');
  }
  h=h.replace(/\{\{DISHES\}\}/g,N).replace(/280 घरेलू/g,N+' घरेलू');
  h=h.replace('/*CSS*/',()=>css).replace('/*JS*/',()=>JSL[lang]);
  return h;
}
wr('index.html',page('en'));wr('hi/index.html',page('hi'));
console.log('foods.js',foods.length,'index.html',fs.statSync(path.join(OUT,'index.html')).size,'hi/index.html',fs.statSync(path.join(OUT,'hi/index.html')).size);
