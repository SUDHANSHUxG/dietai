#!/usr/bin/env node
/* Builds the guide pages, the calorie chart, the policies page, llms.txt and the sitemap.
   Every figure comes from foods.js (the planner's own table and portion maths) at build time;
   the hand-written words are in guide-text.js. Run after build-site.js:
       node tools/build-site.js && node tools/build-guides.js && node tools/build-site.js
   (the second run puts the list of guides on the first page). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = process.env.OUT || path.resolve(__dirname, '..'), SITE = 'https://dietai.in';
const F = require(path.join(path.resolve(ROOT), 'foods.js'));
const T = require('./guide-text.js');
const SRC = path.join(__dirname, 'src');
const ctx = { F }; vm.createContext(ctx);
vm.runInContext('function esc(s){return String(s).replace(/[&<>"\']/g,function(c){return "&#"+c.charCodeAt(0)+";";});}\n' + fs.readFileSync(path.join(SRC, 'plate.js'), 'utf8'), ctx);
const CONTACT = fs.readFileSync(path.join(__dirname, 'src', 'contact.txt'), 'utf8').trim(); // the address customers write to; empty until there is one
const SELLER = require('./src/seller.js'), FLAGS = require('./src/flags.js'), PLANS = require('./src/plans.js'), priced = s => s.replace(/\{\{((?:me|home|gift)_[a-z0-9]+)\}\}/g, (m, k) => '\u20b9' + PLANS[k].r.toLocaleString('en-IN')); // {{me_y}}: the price in src/plans.js
const DAY0 = 20819; // a Monday
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = n => Math.round(n).toLocaleString('en-IN');
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const D = {}; F.DISHES.forEach(d => { D[d.t] = d; });
const dish = (t, rule) => { const d = D[t]; if (!d) throw new Error('no dish ' + t); return F.dish(d, rule || 'none'); };
/* a tip that compares two foods has to be true in our own table: if the table changes, the build stops here */
{ const k = (id, n) => F.part(id, 'none').k * (n || 1), p = id => F.part(id, 'none').p, near = (a, b) => Math.abs(a - b) <= b * 0.12, share = (t, id) => { const x = dish(t), q = x.ps.find(y => y.c.id === id); return q.c.p * q.q / x.p; };
  [[k('roti') < k('dal') && k('roti') > k('dal') * 0.8 && p('dal') > p('roti') * 1.75 && p('dal') < p('roti') * 2.1, 'one roti less saves nearly as much as a katori of dal less, and the dal has nearly twice the protein'],
    [near(k('bhakri', 2), k('roti', 3)) && k('bhakri', 2) < k('roti', 3), 'two bhakris have nearly as many calories as three chapatis'], [near(k('bajraroti', 2), k('roti', 3)) && k('bajraroti', 2) > k('roti', 3), 'two bajra rotis have slightly more calories than three of wheat'], [k('ghee1', 3) > k('roti'), 'three spoons of ghee are worth more than a roti'],
    [share('Puttu and kadala', 'kadala') > 0.55, 'most of the protein is in the kadala'], [share('Aloo pitika, dal, bhaat', 'masoordal') > 0.5, 'without the dal most of the protein goes too'],
    [F.DISHES.filter(d => !d.vr && /B/.test(d.s) && d.st.some(s => ['TN', 'KL', 'KA', 'AP', 'TS'].includes(s))).map(d => F.dish(d, 'none')).filter(x => x.g === 'v').every(x => x.p <= dish('Pesarattu and chutney').p), 'pesarattu has the most protein of the vegetarian breakfasts in the south']
  ].forEach(([ok, say]) => { if (!ok) throw new Error('a guide says what our table does not: ' + say); }); }
function fill(s) {
  return s.replace(/\[(k|p|a|u|up|qp) ([^\]]+)\]/g, (m, c, x) => {
    if (c === 'k') return nf(dish(x).k); if (c === 'p') return Math.round(dish(x).p); if (c === 'a') { const t = F.sayAll(dish(x).ps); return t.charAt(0).toUpperCase() + t.slice(1); }
    const [id, q] = x.split(' '), P = F.part(id, 'none'), n = q ? +q : P.P.u === 'g' ? 100 : 1; return Math.round((c === 'u' ? P.k : P.p) * n);
  });
}
const HTTPS_JS = "<script>/* http:// visitors go to https://dietai.in */(function(l){if(l.protocol==='http:'&&/(^|\\.)dietai\\.in$/i.test(l.hostname))l.replace('https://dietai.in'+l.pathname+l.search+l.hash)})(location);</script>";
const style = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
const CSS = style.slice(style.indexOf('@font-face'), style.indexOf('/* first visit */')).replace(/\/\*[\s\S]*?\*\//g, '') + `
.disc{position:relative}.disc::before{content:"";position:absolute;left:5%;right:1%;top:9%;bottom:-6%;border-radius:50%;background:radial-gradient(closest-side,rgba(20,23,28,.5) 62%,rgba(20,23,28,.22) 80%,transparent)}.disc svg{position:relative}
.card{background:var(--card);border-radius:26px;padding:14px 18px;box-shadow:var(--lift);min-width:0}
.bar{position:absolute;left:0;right:0;background:none}.bar .mark{color:var(--sc,#1D2023)}@media (prefers-color-scheme:dark){.bar .mark{color:#F6F3EC}}
.hero{padding:74px 0 34px;border-radius:0 0 34px 34px}.hero .wrap{display:grid;gap:22px;max-width:1040px}.hero h1{margin:8px 0 12px;font-size:clamp(34px,8.8vw,56px)}.hero .lead{font-size:20px;color:var(--sc2);max-width:52ch}.hero.bare .lead{max-width:62ch}.crumb{font-size:16px;color:var(--sc2)}.crumb a{color:inherit}
.hero figure{width:min(86%,360px);margin:0 auto;text-align:center}.hero figcaption{color:var(--sc2);font-size:16px;line-height:1.35;margin-top:16px}.hero figcaption b{display:block;color:var(--sc);font-size:19px;font-weight:650}
@media (min-width:860px){.hero{padding:92px 0 44px}.hero:not(.bare) .wrap{grid-template-columns:1.25fr .75fr;gap:48px;align-items:center}.hero figure{width:100%}}
.g{max-width:800px}.g h2{margin:46px 0 8px;font-size:clamp(25px,6.4vw,34px)}.g h3{margin:22px 0 4px}.g p{max-width:66ch}
.tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:14px 0 4px}table{border-collapse:collapse;width:100%;font-size:17px;line-height:1.32}caption{text-align:left;font-weight:650;font-size:20px;padding:4px 0 6px}
th,td{text-align:left;padding:10px 12px 10px 0;border-bottom:1px solid var(--line);vertical-align:middle}th{font-weight:650}thead th{color:var(--soft);font-weight:600;font-size:15.5px}td.n,th.n{text-align:right;white-space:nowrap;padding-right:0;padding-left:8px;width:1%}
td.pc{width:92px;padding-right:14px}td.pc svg{width:86px}td.th{width:46px;padding:6px 12px 6px 0}td.th img{display:block;object-fit:contain}tbody tr:last-child td{border-bottom:0}tfoot td,tfoot th{border-top:1px solid var(--line)}
td .m{font-weight:650;margin-right:4px}td small{display:block;color:var(--soft);font-size:16px}.pr td{vertical-align:top}.pr td:last-child{width:48%}.pr b{font-weight:650}.pr span{display:block}tfoot td,tfoot th{font-weight:650;border-bottom:0}tbody tr[id]{scroll-margin-top:76px}
.tips{list-style:none;margin-top:10px}.tips li{padding:12px 0;border-bottom:1px solid var(--line)}.tips b{display:block;font-weight:650;font-size:19px}.tips span{color:var(--soft)}
.g details{border-bottom:1px solid var(--line)}.g summary{padding:16px 34px 16px 0;font-weight:650;font-size:19px;cursor:pointer;list-style:none;position:relative}.g summary::-webkit-details-marker{display:none}.g summary::after{content:"";position:absolute;right:6px;top:24px;width:10px;height:10px;border-right:2.5px solid var(--leaf);border-bottom:2.5px solid var(--leaf);transform:rotate(45deg);transition:transform .2s}.g details[open] summary::after{transform:rotate(-135deg) translate(-3px,-3px)}.g details div{padding:0 0 16px;color:var(--soft);max-width:66ch}
.links{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.links a{padding:11px 16px;font-weight:550;font-size:16.5px;background:var(--card);border-radius:20px;text-decoration:none;color:var(--ink)}.note{color:var(--soft);font-size:16px;margin-top:40px}.act{margin:22px 0 0;display:flex;flex-wrap:wrap;gap:10px}
.end{margin:52px 0 0;border-radius:34px;overflow:hidden;background:var(--dusk);padding:30px 26px 0;--sc:#1D2023;--sc2:#3F4A52;color:var(--sc)}.end h2{margin:0 0 6px;color:var(--sc)}.end p{color:var(--sc2);font-size:19px}.end .disc{width:min(78%,300px);margin:24px auto -34%}@media (prefers-color-scheme:dark){.end{--sc:#F6F3EC;--sc2:#C9CDD0}}@media (min-width:640px){.end{display:grid;grid-template-columns:1.2fr .8fr;gap:30px;align-items:center;padding:0 0 0 38px;min-height:290px}.end .disc{width:112%;margin:-20px 0}}
.cert{padding:20px 22px 22px;margin:26px 0 24px}.g .cert h2{margin:0 0 8px}.cert p+p{margin-top:12px}.find{margin:26px 0 4px}.find input{width:100%;min-height:58px;border-radius:20px;border:0;background:var(--card);padding:8px 20px;font:600 19px var(--font);box-shadow:var(--lift)}
footer{margin-top:44px;padding:22px 0 40px;border-top:1px solid var(--line);color:var(--soft);font-size:15px}footer a{color:var(--ink)}
@media (max-width:480px){th,td{padding-right:8px}td.pc{width:70px;padding-right:10px}td.pc svg{width:66px}.card{padding:12px 14px;margin-left:-8px;margin-right:-8px}.hidem{display:none}}
@media print{.bar,.act,footer,.links,.end{display:none}body{background:#fff}}`.replace(/\n/g, '');

/* ---------- days built only from a home's own dishes ---------- */
const SL = ['B', 'L', 'S', 'D'];
function ownList(home, slot, diet, rule, used) {
  const reg = F.REGIONS[home] ? home : null, tags = diet === 'veg' ? 'v' : diet === 'nonveg' ? 'en' : 'v';
  return F.DISHES.filter(d => { if (d.s.indexOf(slot) < 0 || used[d.id]) return false; if (rule !== 'vrat' && d.vr) return false;
    if (rule !== 'vrat' && home !== 'pan' && !(reg ? d.st.some(s => F.REGION_OF[s] === reg) : d.st[0] === home)) return false;
    const x = F.dish(d, rule); return x && tags.indexOf(x.g) >= 0; });
}
/* n days for one home at one calorie target; dish lists are walked in table order so no main dish repeats */
function days(home, diet, rule, kcal, n, used, from) {
  used = used || {}; const out = [], pm = Math.round(kcal * .2 / 4);
  for (let j = 0; j < n; j++) {
    const i = DAY0 + (from || 0) + j, put = {}, mains = {}, day = {};
    ['L', 'D', 'B', 'S'].forEach(sl => {
      const meat = diet === 'nonveg' && (sl === (j % 2 ? 'L' : 'D')), l = ownList(home, sl, meat ? 'nonveg' : 'veg', rule, used).filter(d => !mains[F.dish(d, rule).ps[0].c.id] || sl === 'S');
      const reg = home === 'pan' || F.REGIONS[home]; let pick = l[0];
      if (reg && l.length) { const st = out.concat([day]).reduce((a, d) => a.concat(Object.values(d).map(x => x && x.st0)), []); pick = l.filter(d => st.indexOf(d.st[0]) < 0)[0] || l[0]; }
      if (!pick) return; put[i + '-' + SL.indexOf(sl)] = pick.id; used[pick.id] = 1; mains[F.dish(pick, rule).ps[0].c.id] = 1; day[sl] = { st0: pick.st[0] };
    });
    out.push(Object.assign(day, { d: F.buildDay({ home, diet: rule === 'vrat' ? 'veg' : diet, rule, target: kcal, protein: pm, pmin: Math.round(kcal * .14 / 4), vd: [], put, vr: null }, i) }));
  }
  return out.map(x => x.d);
}
/* the everyday week of guide-text.js at one calorie target. A little less protein is asked for than in the planner, so that hardly a plate needs paneer on top */
/* stands above every small example, not under it */
const NOT_FOR = 'not for anybody who is under 18, pregnant or breastfeeding, or whose BMI is under 23.', SIZE = 'An example size, close to what the planner gives many women who want to lose fat. Yours may be higher or lower, and the plate changes with it. This example is ' + NOT_FOR;
const weekDays = (names, rule, kcal, from) => names.map((w, j) => { const i = DAY0 + (from || 0) + j, put = {}; w.forEach((t, s) => { put[i + '-' + s] = dish(t).id; }); return F.buildDay({ home: 'pan', diet: 'veg', rule, target: kcal, protein: Math.round(kcal * .16 / 4), pmin: Math.round(kcal * .14 / 4), vd: [], put, vr: null }, i); });
/* the whole week on one screen */
const glance = (ds, cap, hi) => `<div class="card tw"><table><caption>${esc(cap)}</caption><thead><tr><th scope="col">${hi ? 'दिन' : 'Day'}</th><th scope="col">${hi ? 'नाश्ता, दोपहर, शाम, रात' : 'Breakfast, lunch, snack, dinner'}</th><th scope="col" class="n">${hi ? 'कैलोरी' : 'kcal'}</th><th scope="col" class="n">${hi ? 'प्रोटीन' : 'Protein'}</th></tr></thead><tbody>${ds.map((d, i) => `<tr><td>${i + 1}</td><td>${d.meals.map(m => esc(hi ? m.hi : m.t)).join('<br>')}</td><td class="n">${nf(d.totK)}</td><td class="n">${d.totP} ${G(hi)}</td></tr>`).join('')}</tbody></table></div>`;
const small = (m, hi) => ctx.plateSVG(m.ps.concat(m.adds || []), { s: 1, label: hi ? m.hi : m.t });
const thumb = x => `<img src="${ctx.picUrl(ctx.picOf(ctx.mainOf(x.ps)), 1)}" alt="" width="46" height="46" loading="lazy" decoding="async">`;
const G = hi => hi ? 'ग्रा' : 'g'; // grams in a narrow column
const dayTable = (d, cap, hi, say) => `<div class="card tw"><table><caption>${esc(cap)}</caption><thead><tr><th scope="col" colspan="2">${hi ? 'थाली में' : 'On the plate'}</th><th scope="col" class="n">${hi ? 'कैलोरी' : 'kcal'}</th><th scope="col" class="n">${hi ? 'प्रोटीन' : 'Protein'}</th></tr></thead><tbody>${
  d.meals.map(m => `<tr><td class="pc">${small(m, hi)}</td><td><b class="m">${esc(hi ? m.hiName : m.name.replace('Evening snack', 'Snack'))}</b> ${esc(hi ? m.hi : m.t)}<small>${esc(say ? say(m.ps.concat(m.adds)) : F.sayAll(m.ps.concat(m.adds), hi ? 'hi' : 'en', 1))}</small></td><td class="n">${nf(m.k)}</td><td class="n">${m.p} ${G(hi)}</td></tr>`).join('')
}</tbody><tfoot><tr><th scope="row" colspan="2">${hi ? 'पूरा दिन' : 'The whole day'}</th><td class="n">${nf(d.totK)}</td><td class="n">${d.totP} ${G(hi)}</td></tr></tfoot></table></div>`;
const dishTable = (xs, cap, ids, hi) => `<div class="card tw"><table><caption>${esc(cap)}</caption><thead><tr><th scope="col" colspan="2">${hi ? 'खाना' : 'Dish'}</th><th scope="col" class="n">${hi ? 'कैलोरी' : 'kcal'}</th><th scope="col" class="n">${hi ? 'प्रोटीन' : 'Protein'}</th></tr></thead><tbody>${
  xs.map(x => `<tr${ids ? ` id="${x.id}"` : ''}><td class="th">${thumb(x)}</td><td><b style="font-weight:650">${esc(hi ? x.hi : x.t)}</b> <span class="hidem" lang="${hi ? 'en' : 'hi'}">${esc(hi ? x.t : x.hi)}</span><small>${esc(F.sayAll(x.ps, hi ? 'hi' : 'en', 1))}</small></td><td class="n">${nf(x.k)}</td><td class="n">${Math.round(x.p)} ${G(hi)}</td></tr>`).join('')}</tbody></table></div>`;
const ownDishes = (home, rule) => F.DISHES.filter(d => !d.vr && (F.REGIONS[home] ? d.st.length && F.REGION_OF[d.st[0]] === home : d.st[0] === home)).map(d => F.dish(d, rule || 'none')).filter(Boolean);
const TAG = { v: 'veg', e: 'egg', n: 'non-veg' };

/* ---------- questions answered from the table, so they are different on every page ---------- */
function dataFaq(home, adj) {
  const xs = ownDishes(home), jain = ownDishes(home, 'jain').filter(x => x.g === 'v').length, sat = ownDishes(home, 'satvik').length;
  const meals = xs.filter(x => /[LD]/.test(x.s)), top = meals.slice().sort((a, b) => b.p / b.k - a.p / a.k), veg = top.filter(x => x.g === 'v').slice(0, 3), first = meals[0], light = xs.filter(x => /B/.test(x.s)).sort((a, b) => a.k - b.k)[0];
  const q = [[`How many calories are in ${first.t.toLowerCase().replace(/^./, c => c)}?`, `One plate here is ${F.sayAll(first.ps)}: about ${nf(first.k)} kcal and ${Math.round(first.p)} g of protein. The planner makes the plate bigger or smaller to match your own number.`],
    [`Which ${adj} dishes have the most protein for their calories?`, `Among the ${adj} vegetarian lunches and dinners in Diet AI: ${list(veg.map(x => `${x.t} (${Math.round(x.p)} g in ${nf(x.k)} kcal)`))}.` + (top[0].g !== 'v' ? ` With egg, fish or meat: ${list(top.filter(x => x.g !== 'v').slice(0, 2).map(x => `${x.t} (${Math.round(x.p)} g in ${nf(x.k)} kcal)`))}.` : '')],
    [`Can I follow a ${adj} plan without onion and garlic, or as a Jain?`, `Yes. ${sat} of the ${xs.length} ${adj} dishes here can be cooked without onion and garlic, and ${jain} work in a Jain kitchen with no onion, garlic, potato or other roots. Choose the rule in the planner and the dishes, the grocery list and the message to the kitchen all follow it.`]];
  if (light) q.push([`What is a light ${adj} breakfast?`, `${light.t}: ${F.sayAll(light.ps)}, about ${nf(light.k)} kcal and ${Math.round(light.p)} g of protein.`]);
  return q;
}

/* ---------- the page ---------- */
const W = {
  en: { html: 'en-IN', make: 'Make my plan', end: 'Now make it yours', endp: 'A few quick questions, then today\u2019s four plates in your own amounts. Free, no sign-up.', q: 'Questions', more: 'More plans', home: '/', pol: 'terms, privacy and refunds', who: 'who runs Diet AI', cert: 'self-audit certificate', note: 'Portions and figures come from the Diet AI food table: raw amounts of an ordinary home recipe, worked out from standard Indian food values. Your kitchen will differ, so treat them as estimates. This is general information, not medical advice. If you are pregnant, under 18, or have diabetes, kidney disease or another condition, ask your doctor or a registered dietitian first.' },
  hi: { html: 'hi-IN', make: 'मेरा प्लान बनाएँ', end: 'अब इसे अपना बनाइए', endp: 'कुछ छोटे सवाल, फिर आज की चार थालियाँ आपकी अपनी मात्रा में। मुफ़्त, साइन-अप नहीं।', q: 'सवाल-जवाब', more: 'और प्लान', home: '/hi/', pol: 'नियम, प्राइवेसी और रिफ़ंड', who: 'Diet AI कौन चलाता है', cert: 'सेल्फ़-ऑडिट प्रमाणपत्र', note: 'मात्रा और कैलोरी Diet AI की खाने की टेबल से हैं: घर की आम रेसिपी का कच्चा वज़न, भारतीय खाने के मानक आँकड़ों से जोड़ा हुआ। आपकी रसोई में थोड़ा फ़र्क़ होगा, इसलिए इन्हें अनुमान मानिए। यह सामान्य जानकारी है, डॉक्टर की सलाह नहीं। गर्भवती हों, 18 से कम उम्र के हों, या डायबिटीज़, किडनी की या कोई और बीमारी हो, तो पहले अपने डॉक्टर या रजिस्टर्ड डाइटीशियन से पूछिए।' } };
const pages = [];
function page(o) {
  const w = W[o.lang || 'en'], url = `${SITE}/${o.slug}/`, faq = (o.faq || []).map(([q, a]) => [q, fill(a)]);
  const ld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Diet AI', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: o.h1, item: url }] }];
  if (faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const figT = o.fig && (o.lang === 'hi' ? o.fig.hi : o.fig.t);
  const act = o.cta ? `<p class="act"><a class="btn" href="${o.cta[1].replace(/&/g, '&amp;')}">${esc(o.cta[0])}</a>${o.cta2 ? ` <a class="btn quiet" href="${o.cta2[1].replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${esc(o.cta2[0])}</a>` : ''}</p>` : '';
  const html = `<!DOCTYPE html>
<html lang="${w.html}">
<head>
<meta charset="UTF-8">
${HTTPS_JS}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}${o.title.length < 52 ? ' | Diet AI' : ''}</title>
<meta name="description" content="${esc(o.desc)}">
${o.file ? '' : `<link rel="canonical" href="${url}">\n`}${(o.alt || []).map(a => `<link rel="alternate" hreflang="${a[0]}" href="${SITE}/${a[1]}/">`).join('')}${o.noindex ? '<meta name="robots" content="noindex,follow">\n' : ''}<meta name="theme-color" content="#BFE0EF" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#22404D" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="article"><meta property="og:site_name" content="Diet AI">
<meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/${o.og || 'og-v3.jpg'}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/app-192.png"><link rel="preload" href="/fonts/anek.woff2" as="font" type="font/woff2" crossorigin>
${o.file ? '' : '<script src="/events.js"></script>\n'}<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="bar"><div class="wrap"><a class="mark" href="${w.home}"><img src="/app-192.png" alt="" width="30" height="30">Diet AI</a><nav><a class="btn sm" href="${(o.cta ? o.cta[1] : '/#planner').replace(/&/g, '&amp;')}">${w.make}</a></nav></div></header>
<main>
<div class="hero${o.fig ? '' : ' bare'}" data-m="1"><div class="wrap"><div class="hero-text"><p class="crumb"><a href="${w.home}">Diet AI</a> / ${esc(o.short || o.h1)}</p>
<h1>${esc(o.h1)}</h1>
<p class="lead">${esc(fill(o.lead))}</p>
${act}</div>${o.fig ? `<figure><div class="disc">${ctx.plateSVG(o.fig.ps.concat(o.fig.adds || []), { label: figT })}</div><figcaption><b>${esc(figT)}</b>${esc(F.sayAll(o.fig.ps.concat(o.fig.adds || []), o.lang || 'en', 1))}</figcaption></figure>` : ''}</div></div>
<div class="wrap g">
${o.body}
${faq.length ? `<h2>${w.q}</h2>\n${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div>${esc(a)}</div></details>`).join('\n')}` : ''}
${o.cta && o.fig && !o.file ? `<section class="end"><div><h2>${w.end}</h2><p>${w.endp}</p><p class="act"><a class="btn" href="${o.cta[1].replace(/&/g, '&amp;')}">${w.make}</a></p></div><div class="disc">${ctx.plateSVG(o.fig.ps.concat(o.fig.adds || []), { label: figT })}</div></section>` : ''}
${o.links ? `<h2>${w.more}</h2>\n<div class="links"><!--LINKS ${o.slug}--></div>` : ''}
${o.nonote ? '' : '<p class="note">' + w.note + '</p>'}
</div></main>
<footer><div class="wrap">&copy; ${new Date().getFullYear()} dietai.in, <a href="/policies/">${w.pol}</a>${FLAGS.seller ? `, <a href="/policies/#seller">${w.who}</a>` : ''}${FLAGS.audit ? `, <a href="/self-audit/">${w.cert}</a>` : ''}</div></footer>
</body>
</html>
`;
  pages.push(Object.assign({ html }, o));
}
const tips = a => `<ul class="tips">${a.map(([b, t]) => `<li><b>${esc(b)}</b><span>${esc(fill(t))}</span></li>`).join('')}</ul>`;

/* a page and its Hindi version point at each other (guides-more.js) */
const both = (en, hi) => ({ hs: 'hi/' + hi, alt: [['en-IN', en], ['hi-IN', 'hi/' + hi], ['x-default', en]] });

/* states and regions */
function placePage(home, t) {
  const K = 1500, used = {}, week = home === 'pan', veg = week ? weekDays(T.WEEK.veg, 'none', K) : days(home, 'veg', 'none', K, 3, used), xs = ownDishes(home), hasMeat = xs.filter(x => x.g !== 'v' && /[LD]/.test(x.s)).length;
  const non = hasMeat ? days(home, 'nonveg', 'none', 1800, Math.min(2, hasMeat), {}, 3) : [];
  const name = F.STATES[home] || (home === 'pan' ? 'India' : F.REGIONS[home].n + ' India'), h1 = t.h1 || t.adj + ' diet plan', q = F.STATES[home] ? 'state=' + home : 'region=' + home;
  const table = home === 'pan' ? F.DISHES.filter(d => !d.vr && !d.st.length).map(d => F.dish(d, 'none')) : xs;
  page({ slug: t.slug, h1, short: t.adj + ' diet plan', home, kind: F.STATES[home] ? 'state' : 'region', name: home === 'pan' ? 'Indian diet plan for weight loss' : t.adj + ' diet plan', hi: t.hi,
    title: week ? '7-Day Indian Diet Chart for Weight Loss, in Rotis and Katoris' : `${h1.replace(' (Kumaon and Garhwal)', '')}: ${table.length} Dishes, 3 Days, Portions`,
    desc: week ? `Indian diet plan for weight loss as a 7-day chart: home food at 1,500 kcal a day in rotis, katoris and grams, calories and protein for every meal. Free, no sign-up.` : `Full days of ${t.adj} home food at 1,500 kcal${non.length ? ' and 1,800 kcal' : ''}, in rotis, katoris and grams, with calories and protein for ${table.length} dishes. Free, no sign-up.`,
    ...(home === 'pan' ? both(t.slug, 'vajan-ghatane-ka-diet-plan') : {}),
    lead: t.lead, cta: ['Make it for my weight', `/?${q}&utm_source=guide-${home.toLowerCase()}#planner`], links: 1,
    fig: veg[0].meals[1], body: `<h2>${week ? 'A 7-day diet chart at 1,500 kcal, vegetarian' : 'Three vegetarian days at 1,500 kcal'}</h2>
<p>${week ? 'This example provides about 1,500 kcal a day. It is ' + NOT_FOR + ' Your needs may be higher or lower, and your portions will change accordingly. For many men and taller or more active adults, 1,500 kcal may be too little. <a href="/?region=pan&amp;utm_source=guide-pan#planner">Work out your own number</a> before following the whole week.' : SIZE}</p>
${week ? glance(veg, 'The week on one screen') + '\n<h2>Each day with its amounts</h2>\n' : ''}${veg.map((d, i) => dayTable(d, 'Day ' + (i + 1))).join('\n')}
${non.length ? `<h2>${non.length > 1 ? 'Two days' : 'A day'} with ${home === 'GJ' ? 'egg' : 'egg, fish or meat'} at 1,800 kcal</h2>\n${non.map((d, i) => dayTable(d, 'Day ' + (i + 1))).join('\n')}` : ''}
<h2>Good to know</h2>
${tips(t.tips)}
<h2>What one plate holds</h2>
${dishTable(table, `${table.length} ${home === 'pan' ? 'everyday dishes' : 'dishes from ' + name}, one full plate each`)}`,
    faq: home === 'pan' ? [
      ['What is a simple 7-day Indian diet chart for weight loss?', veg.map((d, i) => `Day ${i + 1}: ${d.meals.map(m => m.t).join('; ')}.`).join(' ') + ` Each day is about ${nf(K)} kcal with ${Math.min(...veg.map(d => d.totP))} to ${Math.max(...veg.map(d => d.totP))} g of protein. The amounts of everything are in the tables above.`],
      ['What do I do after the 7 days?', 'Start again, or swap a meal for another one with about the same calories from the table above. The planner also makes a new day every morning, in your own amounts, free.'],
      ['Can I lose weight eating rice and roti every day?', 'Yes, if the amounts fit your number. One roti is about [u roti] kcal and one katori of cooked rice about [u rice] kcal. The planner cuts these first and keeps dal, dahi, paneer, egg and fish close to a full serving.'],
      ['How many calories should I eat to lose weight?', 'It depends on your age, height, weight and day. Diet AI estimates what you use with the Mifflin-St Jeor equation and goes about 500 kcal below it, and never more than a quarter of it. It does not cut at all if your BMI is under 23, and never goes under 1,200 for women or 1,500 for men.'],
      ['How much protein do I need?', 'The ICMR-NIN figure for a healthy adult is 0.83 g per kg of body weight a day. When you are losing fat the planner aims for about 1.2 g per kg (above a BMI of 25, of an adjusted weight that counts 40% of the extra kilos), from dal, dahi, paneer, milk, chana, egg or fish.'],
      ['Which Indian dinner is light but filling?', 'Dal khichdi with dahi is a good one: [a Dal khichdi and dahi], about [k Dal khichdi and dahi] kcal and [p Dal khichdi and dahi] g of protein.']] : dataFaq(home, t.adj) });
}
Object.keys(T.REGIONS).forEach(r => placePage(r, T.REGIONS[r]));
Object.keys(T.STATES).forEach(s => placePage(s, T.STATES[s]));

/* food rules */
Object.keys(T.RULES).forEach(rule => {
  if (rule === 'vrat' && !FLAGS.vrat) return;
  /* a Jain or vegan example is an ordinary day, never a small one: a cut in such a kitchen waits for a dietitian (LIM in app1.js) */
  const t = T.RULES[rule], diet = t.diet || 'veg', easy = rule === 'jain' || rule === 'vegan', K = easy ? 2000 : 1500, used = {};
  const ds = t.homes.map((h, i) => [h, days(rule === 'vrat' ? 'pan' : h, diet, rule, K, 1, used, i * 2)[0]]).concat(t.week ? weekDays(T.WEEK[rule], rule, K, 9).map(d => ['any', d]) : []);
  let xs = F.DISHES.filter(d => rule === 'vrat' ? true : !d.vr).map(d => F.dish(d, rule)).filter(x => x && (rule === 'halal' ? x.g === 'n' : x.g === 'v') && (rule === 'vrat' || /[BLD]/.test(x.s)));
  const total = xs.length; xs = xs.sort((a, b) => b.p / b.k - a.p / a.k).slice(0, rule === 'vrat' ? 40 : 45);
  page({ slug: t.slug, h1: t.h1, short: t.h1, kind: 'rule', rule, name: t.name, hi: t.hi, title: t.title, desc: t.desc,
    lead: t.lead, cta: [easy ? `Make my ${t.adj.replace('Vegan', 'vegan')} plan` : 'Make it for my weight', `/?rule=${rule}&utm_source=guide-${rule}#planner`], links: 1,
    fig: ds[0][1].meals[1], body: `${t.swaps ? `<h2>What changes in the kitchen</h2>\n<div class="tw"><table><thead><tr><th scope="col">Instead of</th><th scope="col">Use</th></tr></thead><tbody>${t.swaps.map(s => `<tr><td>${esc(s[0])}</td><td>${esc(s[1])}</td></tr>`).join('')}</tbody></table></div>` : ''}
<h2>${ds.length === 7 ? 'A 7-day diet chart' : 'Three days'} at ${nf(K)} kcal</h2>
${t.week ? `<p>This example provides about ${nf(K)} kcal a day. Your needs may differ. Diet AI does not offer calorie-reduced ${t.adj} plans until a dietitian has read them.</p>\n` : easy ? '<p>An ordinary day for many adults, not a diet. Diet AI does not cut calories in a ' + t.adj.replace('Vegan', 'vegan') + ' kitchen until a dietitian has read such plans.</p>\n' : `<p>${SIZE}</p>\n`}${t.week ? glance(ds.map(x => x[1]), 'The week on one screen') + '\n<h2>Each day with its amounts</h2>\n' : ''}${ds.map(([h, d], i) => dayTable(d, rule === 'vrat' ? 'Vrat day ' + (i + 1) : `Day ${i + 1}, ${h === 'pan' ? 'from all over India' : h === 'any' ? 'dishes most kitchens know' : 'mostly from ' + F.STATES[h]}`)).join('\n')}
<h2>Good to know</h2>
${tips(t.tips)}
<h2>${rule === 'vrat' ? 'Vrat dishes, one plate each' : 'Most protein for the calories'}</h2>
<p>${rule === 'vrat' ? `${xs.length} dishes without wheat, rice, dal, onion or garlic.` : `The top ${xs.length} of ${total} dishes the planner can use with this rule.`}</p>
${dishTable(xs, rule === 'vrat' ? 'Vrat dishes' : t.adj + ' dishes')}`,
    faq: t.faq });
});

/* calorie pages: who gets this number, and three days of it */
const PROT = { lose: 1.2, maintain: 1 };
function target(sex, age, h, w, act, goal) { const t = 10 * w + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161); return Math.round(Math.max(t * act - (goal === 'lose' ? Math.min(500, t * act * .25) : 0), sex === 'male' ? 1500 : 1200) / 10) * 10; }
const ACT = { 1.2: 'mostly sitting', 1.375: 'some walking', 1.55: '3 to 5 workouts a week' };
function who(kcal) {
  const out = [];
  for (const goal of ['lose', 'maintain']) for (const sex of ['female', 'male']) {
    let best = null;
    for (const age of [25, 30, 35, 40, 45, 50]) for (const h of sex === 'male' ? [165, 170, 175] : [150, 155, 160]) for (const w of [50, 55, 60, 65, 70, 75, 80, 85]) for (const act of [1.2, 1.375, 1.55]) {
      const bmi = w / Math.pow(h / 100, 2); if (bmi < 19.5 || bmi > 32 || (goal === 'lose' && bmi < 23)) continue;
      const t = target(sex, age, h, w, act, goal); if (t <= (sex === 'male' ? 1500 : 1200) && kcal > 1200) continue; const d = Math.abs(t - kcal); if (!best || d < best.d) best = { d, sex, age, h, w, act, goal, t };
    }
    if (best && best.d <= 25) out.push(best);
  }
  return out;
}
[1200, 1500, 1800, 2000].forEach(k => {
  const ds = [['GJ', 'veg'], ['TN', 'veg'], ['WB', 'nonveg']].map(([h, d], i) => [h, d, days(h, d, 'none', k, 1, {}, i * 2 + (d === 'nonveg' ? 1 : 0))[0]]), w = who(k);
  page({ slug: `${k}-calorie-indian-diet-plan`, h1: `${nf(k)} calorie Indian diet plan`, short: `${nf(k)} kcal`, kind: 'kcal', name: `${nf(k)} calorie plan`, hi: `${nf(k)} कैलोरी का प्लान`,
    title: `${nf(k)} Calorie Indian Diet Plan: 3 Days in Rotis and Katoris`, desc: `Three full days of Indian home food at ${nf(k)} kcal, Gujarati, Tamil and Bengali, with the amount of each thing, calories and protein. Free, no sign-up.`,
    lead: k === 1200 ? 'This is the lowest number Diet AI plans for women, and it is lower than most people need. Check who it suits before you start.' : `Three real days at ${nf(k)} kcal, from three different kitchens, with the amounts written the way a cook would say them.`,
    cta: ['Find my own number', `/?utm_source=cal-${k}#planner`], links: 1,
    fig: ds[0][2].meals[1], body: `<h2>Who gets ${nf(k)} kcal</h2>
${w.length ? `<p>People the planner sends to about this number:</p><ul class="tips">${w.map(e => `<li><b>${e.sex === 'male' ? 'Man' : 'Woman'}, ${e.age}, ${e.h} cm, ${e.w} kg</b><span>${ACT[e.act]}, ${e.goal === 'lose' ? 'to lose fat' : 'to stay the same weight'}: about ${nf(e.t)} kcal</span></li>`).join('')}</ul>` : ''}
<p style="margin-top:12px">${k === 1200 ? 'Diet AI does not plan under 1,200 kcal for women or 1,500 for men, and it does not cut calories for anyone whose BMI is under 23. It makes no plan for anybody under 18, pregnant or breastfeeding. If you are always hungry, tired or dizzy on 1,200, eat more and talk to a doctor.' : 'Diet AI makes no plan for anybody under 18, pregnant or breastfeeding, and it does not cut calories for anyone whose BMI is under 23.'}</p>
<h2>Three days at ${nf(k)} kcal</h2>
${ds.map(([h, d, x], i) => dayTable(x, `Day ${i + 1}, ${h === 'GJ' ? 'Gujarati, veg' : h === 'TN' ? 'Tamil, veg' : 'Bengali, with fish, egg or meat'}`)).join('\n')}
<h2>If you are still hungry</h2>
${tips([['Vegetables first', 'A katori of lauki sabzi is about [u laukik] kcal and a katori of kachumber about [u kachumber] kcal. Both take room on the plate.'], ['Dahi or chaas next', 'A katori of dahi is about [u dahi] kcal with [up dahi] g of protein; a glass of chaas about [u chaas] kcal.'], ['Then half a roti', 'Half a roti is about ' + Math.round(F.part('roti', 'none').k / 2) + ' kcal. It will not undo a week.']])}`,
    faq: [[`Is ${nf(k)} calories enough for me?`, k === 1200 ? 'For most people, no. It suits some smaller women with a sitting day who want to lose fat. Put your own details in the planner; it takes a minute and shows your number.' : `For some people it is right, for others too much or too little. It depends on age, height, weight and how your day goes. Put your own details in the planner; it takes a minute and shows your number.`],
      [`How much protein is in these ${nf(k)} kcal days?`, `The three days above have ${list(ds.map(x => x[2].totP + ' g'))}.`],
      ['Can I swap a dish?', 'Yes. In the planner every meal has a Swap button, and the amounts are worked out again for the new dish.']] });
});

/* vegetarian and weight gain */
{
  const used = {}, ds = [['PB', 1500], ['MH', 1500], ['KA', 1500]].map(([h, k], i) => [h, days(h, 'veg', 'none', k, 1, used, i * 2)[0]]);
  const xs = F.DISHES.filter(d => !d.vr && /[LD]/.test(d.s)).map(d => F.dish(d, 'none')).filter(x => x.g === 'v').sort((a, b) => b.p / b.k - a.p / a.k).slice(0, 40);
  page({ ...both('vegetarian-indian-diet-plan', 'shakahari-diet-plan'), slug: 'vegetarian-indian-diet-plan', h1: 'Vegetarian Indian diet plan', kind: 'need', name: 'Vegetarian diet plan', hi: 'शाकाहारी डाइट प्लान', title: 'Vegetarian Indian Diet Plan: 3 Days, and 40 High-Protein Dishes', desc: 'Three vegetarian days at 1,500 kcal in rotis, katoris and grams, and the 40 vegetarian Indian meals with the most protein for their calories. Free, no sign-up.',
    lead: 'No egg, no meat, no fish, and no protein powder either. The protein comes from dal, chana, dahi, milk and paneer, and it adds up faster when you know which dishes carry it.', cta: ['Make it for my weight', '/?diet=veg&utm_source=guide-veg#planner'], links: 1,
    fig: ds[0][1].meals[1], body: `<h2>Three days at 1,500 kcal</h2>\n<p>${SIZE}</p>\n${ds.map(([h, d], i) => dayTable(d, `Day ${i + 1}, mostly from ${F.STATES[h]}`)).join('\n')}
<h2>Where the protein is</h2>\n${tips([['Dal is the base', 'A katori of dal has about [up dal] g of protein, rajma about [up rajmak] g, chole about [up chole] g.'], ['Dahi and milk fill the gaps', 'A katori of dahi has about [up dahi] g and a glass of milk about [up doodh] g.'], ['Paneer in small amounts', '50 g of paneer has about [qp paneerg 50] g of protein. It also has fat, so 50 to 75 g is usually enough.'], ['Soya if you want more', '30 g of dry soya chunks has about [qp soyachunks 30] g, more than any dal. The planner adds it only if you ask for more protein.']])}
<h2>40 vegetarian meals, by protein</h2>\n${dishTable(xs, 'Most protein for the calories first')}`,
    faq: [['How much protein can a vegetarian Indian day have at 1,500 kcal?', `The three days above have ${list(ds.map(x => x[1].totP + ' g'))}, from home food.`], ['Is egg included?', 'Not on this page. In the planner you can choose "Veg and egg" and egg dishes join the list.'], ['Does it work without onion and garlic?', 'Yes, choose that rule, or Jain, in the planner.']] });
  const g = [['PB', 'nonveg'], ['MH', 'veg'], ['KL', 'nonveg']].map(([h, d], i) => [h, d, days(h, d, 'none', 2800, 1, {}, i * 2 + 1)[0]]);
  page({ ...both('indian-diet-plan-for-weight-gain', 'vajan-badhane-ka-diet-plan'), slug: 'indian-diet-plan-for-weight-gain', h1: 'Indian diet plan for weight gain', kind: 'need', name: 'Weight gain diet plan', hi: 'वज़न बढ़ाने का डाइट प्लान', title: 'Indian Diet Plan for Weight Gain: 3 Days at 2,800 kcal', desc: 'Three full days of Indian home food at 2,800 kcal for building muscle, with amounts, calories and protein. Milk, banana, peanuts and roti instead of a mass gainer. Free.',
    lead: 'Gaining well is the same plate, bigger, plus training. Milk, banana, peanuts and one more roti do what a tin of mass gainer promises.', cta: ['Make it for my weight', '/?goal=gain&utm_source=guide-gain#planner'], links: 1,
    fig: g[0][2].meals[1], body: `<h2>Three days at 2,800 kcal</h2>\n<p>About right for many young men who train. Yours may differ.</p>\n${g.map(([h, d, x], i) => dayTable(x, `Day ${i + 1}, mostly from ${F.STATES[h]}, ${d === 'veg' ? 'vegetarian' : 'with egg, fish or meat'}`)).join('\n')}
<h2>Good to know</h2>\n${tips([['About 300 kcal above what you use', 'The planner adds roughly 300 kcal a day to what you burn. Much more than that mostly becomes fat.'], ['Protein at 1.6 g per kg', 'That is what it aims for when you choose Build muscle (above a BMI of 25, on an adjusted weight). Studies of people who lift find little extra gain above it.'], ['Easy calories', 'A glass of milk is about [u doodh] kcal, a banana about [u bananaf] kcal, and 30 g of peanuts about ' + Math.round(F.part('peanutsg', 'none').k * 30) + ' kcal.']])}`,
    faq: [['Can I gain weight on vegetarian food?', `Yes. Day 2 above is vegetarian: ${nf(g[1][2].totK)} kcal and ${g[1][2].totP} g of protein.`], ['Do I need a mass gainer?', 'Not for the calories. They are mostly sugar and milk powder. Two glasses of milk, two bananas and a handful of peanuts bring about ' + nf(F.part('doodh', 'none').k * 2 + F.part('bananaf', 'none').k * 2 + F.part('peanutsg', 'none').k * 30) + ' kcal.'], ['I am underweight. Is this for me?', 'Please ask a doctor or a registered dietitian first, above all if you lost weight without trying. Under a BMI of 20 the planner does not add calories, and under 18.5 it does not work out amounts at all. It can show ordinary home plates.']] });
}

/* one roti, one katori: the first table of the calorie chart, in both languages */
const basicsOf = () => ['roti', 'paratha', 'bhakri', 'bajraroti', 'idli', 'dosa', 'rice', 'matta', 'khichdi', 'pulao', 'biryani', 'dal', 'rajmak', 'chole', 'sambar', 'rasam', 'kadhi', 'sabzi', 'laukik', 'bhindik', 'aloosabzi', 'palakpaneer', 'paneersabzi', 'dahi', 'chaas', 'doodh', 'kachumber', 'chutney', 'ghee1', 'gur'].map(id => { const c = F.part(id, 'none'); return { id: 'x-' + id, t: F.say({ c, q: 1 }).replace(/^./, m => m.toUpperCase()), hi: F.say({ c, q: 1 }, 'hi'), ps: [], pic: `<img src="${ctx.picUrl(ctx.picOf({ c, q: 1 }), 1)}" alt="" width="46" height="46" loading="lazy">`, k: c.k, p: c.p }; });
/* the calorie chart: every dish, one plate, searchable */
{
  const all = F.DISHES.filter(d => !d.vr).map(d => F.dish(d, 'none')), by = {}; all.forEach(x => { const k = x.st[0] || '-'; (by[k] = by[k] || []).push(x); });
  const order = ['-'].concat(Object.keys(F.STATES)).filter(k => by[k]);
  const basics = basicsOf();
  const row = x => `<tr id="${x.id}"><td class="th">${x.pic || thumb(x)}</td><td><b style="font-weight:650">${esc(x.t)}</b> <span class="hidem" lang="hi">${esc(x.hi)}</span>${x.ps.length ? `<small>${esc(F.sayAll(x.ps, 'en', 1))}</small>` : ''}</td><td class="n">${nf(x.k)}</td><td class="n">${Math.round(x.p)} g</td></tr>`;
  const head = '<thead><tr><th scope="col" colspan="2">Dish</th><th scope="col" class="n">kcal</th><th scope="col" class="n">Protein</th></tr></thead>';
  page({ ...both('indian-food-calorie-chart', 'calorie-chart'), slug: 'indian-food-calorie-chart', h1: 'Indian food calorie chart', kind: 'need', name: 'Calorie chart', hi: 'खाने का कैलोरी चार्ट', title: `Indian Food Calorie Chart: ${all.length} Home Dishes by Plate`,
    desc: `Calories and protein for ${all.length} Indian home dishes from 31 states and territories, one plate each, in rotis, katoris and grams. Search by dish or state.`,
    lead: `${all.length} home dishes from every state, measured the way they are served: one plate, in rotis, katoris and grams, not "per 100 g".`, cta: ['Size these to my own number', '/?utm_source=chart#planner'], links: 1,
    body: `<div class="find"><label for="q" style="position:absolute;left:-9999px">Find a dish or a state</label><input id="q" type="search" placeholder="Find a dish or a state" autocomplete="off"></div><p id="qn" class="note" style="margin-top:8px" role="status"></p>
<section class="grp" data-s="basics roti rice dal"><h2>One roti, one katori</h2><div class="card tw"><table>${head}<tbody>${basics.map(row).join('')}</tbody></table></div></section>
${order.map(k => `<section class="grp" data-s="${esc((F.STATES[k] || 'everywhere everyday').toLowerCase())}"><h2>${esc(F.STATES[k] || 'Everyday food, all over India')}</h2><div class="card tw"><table>${head}<tbody>${by[k].map(row).join('')}</tbody></table></div></section>`).join('\n')}
<script>(function(){var q=document.getElementById('q'),n=document.getElementById('qn'),g=[].slice.call(document.querySelectorAll('.grp'));q.addEventListener('input',function(){var v=q.value.trim().toLowerCase(),c=0;g.forEach(function(s){var all=v&&s.dataset.s.indexOf(v)>=0,m=0;[].forEach.call(s.querySelectorAll('tbody tr'),function(r){var ok=!v||all||r.textContent.toLowerCase().indexOf(v)>=0;r.hidden=!ok;if(ok)m++;});s.hidden=!m;c+=m;});n.textContent=v?c+(c===1?' dish':' dishes'):'';});})();</script>`,
    faq: [['How many calories are in one roti?', 'About [u roti] kcal for a home roti made from about 32 g of atta with a little oil. With a spoon of ghee on it, add about [u ghee1].'], ['How many calories are in one katori of rice?', 'About [u rice] kcal for a small steel katori (150 ml) of cooked white rice.'], ['How many calories are in one katori of dal?', 'About [u dal] kcal and [up dal] g of protein for ordinary home toor dal with a small tadka.'], ['Where do these numbers come from?', 'Each dish is an ordinary home recipe written as raw grams, and the calories are added up from standard Indian and international food tables. Restaurant versions usually have more oil.']] });
}

/* the January tour: one state a day, the same order the app uses (src/tour.js) */
{
  const TOUR = require('./src/tour.js'), hiSt = {}; vm.runInContext(fs.readFileSync(path.join(SRC, 'app1.js'), 'utf8').match(/var STATE_HI=\{[^}]*\};/)[0] + ';this.STATE_HI=STATE_HI;', ctx); Object.assign(hiSt, ctx.STATE_HI);
  const own = {}; pages.forEach(p => { if (p.kind === 'state') own[p.home] = p.slug; });
  const EN = '31-kitchens-in-31-days', HI = 'hi/31-din-31-rasoi', alt = [['en-IN', EN], ['hi-IN', HI], ['x-default', EN]];
  const card = lang => ([st, veg, non], i) => { const x = dish(veg), n = non && dish(non), hi = lang === 'hi', name = hi ? hiSt[st] : F.STATES[st];
    return `<li id="d${i + 1}"><div class="disc">${ctx.plateSVG(x.ps, { s: 1, label: hi ? x.hi : x.t })}</div><span class="d">${i + 1} ${hi ? 'जनवरी' : 'January'}</span><b>${esc(hi ? x.hi : x.t)}</b><span>${!hi && own[st] ? `<a href="/${own[st]}/">${esc(name)}</a>` : esc(name)}, ${nf(x.k)}&nbsp;${hi ? 'कैलोरी' : 'kcal'}</span>${n ? `<small>${hi ? 'या ' : 'or '}${esc(hi ? n.hi : n.t)}</small>` : ''}</li>`; };
  const css = '<style>.tour{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:26px 16px;margin-top:18px}.tour li{display:flex;flex-direction:column;line-height:1.28;scroll-margin-top:80px}.tour .disc{margin-bottom:14px}.tour svg{width:100%;height:auto}.tour .d{color:var(--soft);font-size:16px}.tour b{font-weight:650;font-size:18.5px;margin:1px 0}.tour span,.tour small{font-size:16px;color:var(--soft)}.act .btn{margin:0 8px 10px 0}</style>';
  const wa = t => 'https://wa.me/?text=' + encodeURIComponent(t);
  page({ slug: EN, h1: '31 kitchens in 31 days', short: 'January tour', kind: 'tour', name: '31 kitchens in 31 days', hi: '31 दिन, 31 रसोइयाँ', hs: HI, og: 'og-31.jpg', alt, links: 1,
    title: '31 Kitchens in 31 Days: One Dish from Every Indian State', desc: 'One home dish a day through January, from 28 states, Delhi, Jammu and Kashmir and Ladakh, with calories. A veg dish every day, and Jain versions. Free.',
    lead: 'January has 31 days. India has 28 states, and with Delhi, Jammu and Kashmir and Ladakh that makes 31 kitchens. Cook one home dish from a new one each day.',
    cta: ['Put today\u2019s dish on my plate', '/?tour=1&utm_source=31days#planner'], cta2: ['Invite the family', wa(`31 kitchens in 31 days: one home dish from a new state every day of January. Cook along with me? ${SITE}/${EN}/`)],
    body: `${css}
<p style="margin-top:20px">Make your plan once. It takes a minute and needs no sign-up. All through January the day\u2019s kitchen waits on your Today page, in your own amounts and by your food rule. Eat it, and that state fills in on your map of India.</p>
<h2>The 31 dishes</h2>
<p>One full plate each. Your own plate may be bigger or smaller.</p>
<ol class="tour">${TOUR.map(card('en')).join('')}</ol>`,
    faq: [['Do I have to start on 1 January?', 'No. Open it on any day and cook that day\u2019s dish. When January is over, the app suggests the next kitchen you have not eaten from yet.'],
      ['We are vegetarian, or keep Jain food. Does it work for us?', 'Yes. Every one of the 31 days has a vegetarian dish, and each of them can be cooked without onion, garlic, potato or other roots. Choose your food rule once and the app changes the ingredients.'],
      ['What if I cannot get an ingredient?', 'Open that state in the Kitchens tab and pick another of its dishes. Any dish from the state counts for the day.'],
      ['Is this a weight-loss diet?', 'Only if you want it to be. Everyone gets the same dish, and the amounts follow your own calories. The planner does not cut calories for anyone whose BMI is under 23, and it is not for anyone under 18.']] });
  page({ slug: HI, lang: 'hi', h1: '31 दिन, 31 रसोइयाँ', short: 'जनवरी का सफ़र', kind: 'tourhi', og: 'og-31-hi.jpg', alt,
    title: '31 दिन, 31 रसोइयाँ: हर राज्य का एक व्यंजन', desc: 'जनवरी में हर दिन एक नए राज्य का घर का खाना: 28 राज्य, दिल्ली, जम्मू-कश्मीर और लद्दाख। हर दिन एक शाकाहारी व्यंजन, जो जैन रसोई में भी बनता है। मुफ़्त।',
    lead: 'जनवरी में 31 दिन होते हैं। भारत के 28 राज्य, और दिल्ली, जम्मू-कश्मीर व लद्दाख मिलाकर 31 रसोइयाँ बनती हैं। हर दिन एक नई रसोई का घर का खाना बनाइए।',
    cta: ['आज का व्यंजन मेरी थाली में रखें', '/hi/?tour=1&utm_source=31days-hi#planner'], cta2: ['घर वालों को बुलाएँ', wa(`31 दिन, 31 रसोइयाँ: जनवरी में हर दिन एक नए राज्य का घर का खाना। साथ बनाएँगे? ${SITE}/${HI}/`)],
    body: `${css}
<p style="margin-top:20px">प्लान एक ही बार बनाना है। एक मिनट लगता है, साइन-अप नहीं चाहिए। पूरी जनवरी उस दिन की रसोई आपके "आज" वाले पेज पर मिलेगी, आपकी मात्रा में और आपके खाने के नियम से। खाइए, और वह राज्य आपके भारत के नक्शे में भर जाएगा।</p>
<h2>31 व्यंजन</h2>
<p>हर एक की पूरी थाली। आपकी थाली इससे बड़ी या छोटी हो सकती है।</p>
<ol class="tour">${TOUR.map(card('hi')).join('')}</ol>`,
    faq: [['क्या 1 जनवरी से ही शुरू करना ज़रूरी है?', 'नहीं। किसी भी दिन खोलिए और उस दिन का व्यंजन बनाइए। जनवरी के बाद ऐप वह रसोई बताता है जहाँ का आपने अभी नहीं खाया।'],
      ['हम शाकाहारी हैं, या जैन खाना खाते हैं। क्या यह चलेगा?', 'हाँ। 31 में से हर दिन एक शाकाहारी व्यंजन है, और हर एक बिना प्याज़, लहसुन, आलू और ज़मीन के नीचे की सब्ज़ियों के बन सकता है। अपना नियम एक बार चुन लीजिए, सामग्री ऐप बदल देगा।'],
      ['कोई चीज़ न मिले तो?', '"रसोइयाँ" में वह राज्य खोलिए और उसका कोई और व्यंजन चुन लीजिए। उस राज्य का कोई भी व्यंजन उस दिन के लिए गिना जाएगा।'],
      ['क्या यह वज़न घटाने की डाइट है?', 'आप चाहें तभी। व्यंजन सबके लिए एक है, मात्रा आपकी अपनी कैलोरी से बनती है। जिनका BMI 23 से कम है, उनके लिए यह प्लानर कैलोरी नहीं घटाता। 18 से कम उम्र वालों के लिए यह नहीं है।']] });
}

/* what a diet plan costs, and the guides in Hindi */
vm.runInContext(fs.readFileSync(path.join(SRC, 'app1.js'), 'utf8').match(/var STATE_HI=\{[^}]*\};/)[0] + ';this.STATE_HI=STATE_HI;', ctx);
require('./guides-more.js')({ F, page, days, weekDays, glance, dish, dayTable, dishTable, list, nf, esc, fill, tips, thumb, ctx, SITE, stateHi: c => ctx.STATE_HI[c], basics: basicsOf });

/* policies */
page({ slug: 'policies', h1: 'Terms, privacy and refunds', short: 'Terms, privacy and refunds', kind: 'policy', noindex: 0, nonote: 1, title: 'Terms, Privacy and Refunds', desc: 'The terms of use, pricing, privacy, delivery and refund policy of Diet AI (dietai.in).',
  lead: 'Last updated 26 December 2026.', body: SELLER.put(priced(FLAGS.blocks(fs.readFileSync(path.join(__dirname, 'policies.html'), 'utf8').trim()))).replace('{{contact}}', FLAGS.seller ? 'The email, the phone number and the person for complaints stand <a href="#seller">at the top of this page</a>.' : CONTACT
    ? `Write to <a href="mailto:${CONTACT}">${CONTACT}</a>. For a payment, add your payment ID, which starts with pay_.`
    : 'Email the address shown under "Contact Us" on <a href="https://pages.razorpay.com/dietai-premium" rel="nofollow noopener">the Razorpay payment page</a>, and add your payment ID, which starts with pay_. That page also names the seller, DIETAI Pvt Ltd.') });

/* the yearly self-audit for dark patterns, once it is signed (src/seller.js) */
if (FLAGS.audit) page({ slug: 'self-audit', h1: 'No tricks, and we check it every year', short: 'Self-audit certificate', kind: 'policy', noindex: 0, nonote: 1, title: 'Self-Audit Certificate, Dark Patterns', desc: 'The yearly self-audit of dietai.in under the Guidelines for Prevention and Regulation of Dark Patterns, 2023.',
  lead: 'From 2027 every online seller in India has to check its own site for dark patterns once a year and show the result. This is ours.', body: SELLER.put(fs.readFileSync(path.join(__dirname, 'self-audit.html'), 'utf8').trim()) });

/* what somebody sees at an address that does not exist; GitHub Pages serves 404.html for it */
page({ slug: '404', file: '404.html', h1: 'This plate is empty', short: 'Page not found', kind: 'lost', noindex: 1, nonote: 1, title: 'Page not found', desc: 'There is no page at this address on dietai.in.',
  lead: 'There is no page at this address. The link may have lost a letter on the way. Your plan is safe on your phone, and today\u2019s food is one tap away.',
  cta: ['Open Diet AI', '/'], cta2: null, fig: { t: 'Nothing here yet', ps: [] }, links: 1,
  body: '<p lang="hi" style="margin-top:34px">इस पते पर कोई पेज नहीं है। शायद लिंक का कोई अक्षर छूट गया। आपका प्लान आपके फ़ोन में सुरक्षित है। <a href="/hi/">Diet AI हिंदी में खोलें</a></p>' });

/* ---------- links between pages, then write everything ---------- */
const link = p => `<a href="/${p.slug}/">${esc(p.name || p.h1)}</a>`;
const kinds = { tour: pages.filter(p => p.kind === 'tour'), need: pages.filter(p => p.kind === 'need'), rule: pages.filter(p => p.kind === 'rule'), state: pages.filter(p => p.kind === 'state'), region: pages.filter(p => p.kind === 'region'), kcal: pages.filter(p => p.kind === 'kcal'), needhi: pages.filter(p => p.kind === 'needhi') };
function related(p) {
  const near = p.kind === 'state' ? kinds.state.filter(x => F.REGION_OF[x.home] === F.REGION_OF[p.home]).concat(kinds.region.filter(x => x.home === F.REGION_OF[p.home])) : p.kind === 'region' ? kinds.state.filter(x => p.home === 'pan' || F.REGION_OF[x.home] === p.home) : kinds[p.kind] || [];
  const all = near.concat(kinds.tour, kinds.need, kinds.rule, kinds.kcal, p.kind === 'region' ? kinds.region : [], p.kind === 'rule' || p.kind === 'need' ? kinds.state : []);
  return all.filter((x, i) => x !== p && all.indexOf(x) === i);
}
pages.forEach(p => {
  p.html = p.html.replace(`<!--LINKS ${p.slug}-->`, related(p).map(link).join('\n'));
  if (/NaN|undefined|\[(k|p|a|u|up|qp) /.test(p.html.replace(/<script>[\s\S]*?<\/script>/g, ''))) throw new Error('bad text on ' + p.slug + ': ' + p.html.match(/.{60}(NaN|undefined|\[(k|p|a|u|up|qp) ).{40}/)[0]);
  if (p.file) { fs.writeFileSync(path.join(ROOT, p.file), p.html); return; }
  fs.mkdirSync(path.join(ROOT, p.slug), { recursive: true }); fs.writeFileSync(path.join(ROOT, p.slug, 'index.html'), p.html);
});
const front = kinds.tour.concat(kinds.need, kinds.rule, kinds.state, kinds.region, kinds.kcal);
fs.mkdirSync(path.join(ROOT, 'tools'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tools', 'guides.json'), JSON.stringify(front.map(p => ({ slug: p.slug, name: p.name || p.h1, hi: p.hi, hs: p.hs })), null, 1) + '\n');
const today = new Date().toISOString().slice(0, 10), urls = [['/', '1.0'], ['/hi/', '0.9'], ['/hi/31-din-31-rasoi/', '0.8'], ['/my-orders/', '0.8'], ['/hi/my-orders/', '0.7'], ...kinds.needhi.map(p => ['/' + p.slug + '/', '0.8'])].concat(front.map(p => ['/' + p.slug + '/', p.kind === 'kcal' || p.kind === 'region' ? '0.7' : '0.8']));
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p]) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`);
const N = Math.floor(F.DISHES.length / 10) * 10;
fs.writeFileSync(path.join(ROOT, 'llms.txt'), priced(FLAGS.blocks(fs.readFileSync(path.join(__dirname, 'llms-head.txt'), 'utf8'))).replace(/\{\{DISHES\}\}/g, N) + '\n## Main pages\n\n- [Planner](https://dietai.in/): make a free plan\n- [Planner in Hindi](https://dietai.in/hi/)\n- [Food order score](https://dietai.in/my-orders/): what somebody\'s Swiggy, Zomato and Blinkit orders say, a score out of 100 and a better next order\n' + front.map(p => `- [${p.h1}](${SITE}/${p.slug}/)`).concat(kinds.needhi.map(p => `- [${p.h1}](${SITE}/${p.slug}/), in Hindi`)).join('\n') + `\n- [Terms, privacy, delivery and refunds policy](${SITE}/policies/)\n`);
console.log(pages.length + ' pages, ' + urls.length + ' URLs in the sitemap, largest ' + Math.max(...pages.map(p => p.html.length)) + ' bytes');
