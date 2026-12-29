#!/usr/bin/env node
/* Builds the food order score, /my-orders/ and /hi/my-orders/, from src/orders-engine.js, src/orders-page.js and
   src/orders.css. The plates of home food and the table of common orders are worked out here, from the planner's own
   food table and from the engine itself, so neither can drift away from what the page does. Run after build-site.js. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = process.env.OUT || path.resolve(__dirname, '..'), SRC = path.join(__dirname, 'src'), SITE = 'https://dietai.in';
const F = require(path.join(path.resolve(ROOT), 'foods.js')), D = require('./src/orders-engine.js'), FLAGS = require('./src/flags.js');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ctx = { F }; vm.createContext(ctx);
vm.runInContext('function esc(s){return String(s).replace(/[&<>"\']/g,function(c){return "&#"+c.charCodeAt(0)+";";});}\n' + read('plate.js'), ctx);
const style = read('style.css'), slim = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n/g, '');
const CSS = slim(style.slice(style.indexOf('@font-face'), style.indexOf('/* first visit */'))) + slim(read('orders.css'));
const HTTPS_JS = "<script>/* http:// visitors go to https://dietai.in */(function(l){if(l.protocol==='http:'&&/(^|\\.)dietai\\.in$/i.test(l.hostname))l.replace('https://dietai.in'+l.pathname+l.search+l.hash)})(location);</script>";
const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), t); };
const tag = t => crypto.createHash('sha1').update(t).digest('hex').slice(0, 8);

/* the same craving from a home kitchen, for each food type */
const HOME = { biryani: ['veg-pulao-and-raita', 'hyderabadi-biryani-and-raita'], street: ['pav-bhaji-home-style'], south: ['dosa-and-sambar'], fast: ['moong-chilla-with-paneer', 'chicken-tikka-roti-salad'], chinese: ['thukpa-with-paneer', 'chicken-thukpa'],
  gravy: ['palak-paneer-and-roti', 'chicken-curry-and-roti'], fresh: ['sprouts-chaat-and-toast', 'chicken-tikka-roti-salad'], sweet: ['jhangora-kheer'], home: ['gujarati-thali'], thali: ['gujarati-thali'], late: ['dal-khichdi-and-dahi'], mix: ['rajma-chawal', 'chicken-curry-and-rice'] };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function home(id, hi) {
  const d = F.DISHES.find(x => x.id === id); if (!d) throw new Error('no dish ' + id); const x = F.dish(d, 'none');
  return Object.assign({ k: Math.round(x.k / 10) * 10, p: Math.round(x.p), svg: ctx.plateSVG(x.ps, { s: 1, label: hi ? x.hi : x.t }) }, hi ? { hi: x.hi, ah: F.sayAll(x.ps, 'hi', 1) } : { t: x.t, a: F.sayAll(x.ps, 'en', 1) });
}
const homes = hi => { const o = {}; Object.keys(HOME).forEach(k => { o[k] = { v: home(HOME[k][0], hi) }; if (HOME[k][1]) o[k].n = home(HOME[k][1], hi); }); return o; };

/* what one kind of order scores when it is all somebody orders: three of the same through the engine */
const page = read('orders-page.js'), box = { document: { documentElement: { lang: 'en' } } };
const MEAL = vm.runInNewContext('(' + page.slice(page.indexOf('var MEAL=') + 9, page.indexOf('},SIDE={') + 1) + ')'), SIDE = vm.runInNewContext('(' + page.slice(page.indexOf('},SIDE={') + 7, page.indexOf('};\nfunction pic(') + 1) + ')');
const three = t => { const o = [t, t, t]; return D.analyse(D.parse('DIETAI ORDERS\n' + o.map(x => ' | | | ' + x + ' | ').join('\n') + '\nEND | 3', { now: new Date(2026, 11, 26) }).orders); };
const RANK = Object.keys(MEAL).map(k => { const a = three(MEAL[k][2]); if (!a.enough) throw new Error('no score for ' + k); return { k, en: MEAL[k][0], hi: MEAL[k][1], s: a.score.value, bare: !a.score.c.vegFull }; }).sort((a, b) => b.s - a.s || a.en.localeCompare(b.en));
Object.keys(MEAL).concat(Object.keys(SIDE)).forEach(k => (MEAL[k] || SIDE[k])[3].split(' ').forEach(n => { if (!fs.existsSync(path.join(__dirname, '..', 'food', 's', n + '.webp'))) throw new Error('no picture ' + n); }));
const BARE = RANK.filter(r => r.bare).length; if (BARE * 2 < RANK.length) throw new Error('most common orders have a vegetable: change the answer about a low score');
const PTS = {}; D.PARTS.forEach(p => { PTS[p.k] = p.max; });

const engine = read('orders-engine.js');
put('my-orders/engine.js', engine); put('my-orders/page.js', page);
const V1 = tag(engine), V2 = tag(page);

const T = {
  en: { html: 'en-IN', url: '/my-orders/', other: ['/hi/my-orders/', 'हिंदी', 'hi'], home: '/', title: 'Food order score: what do your Swiggy and Zomato orders say?', desc: 'Tap what you ordered lately and get your food type, a score out of 100 and a better next order in ten seconds. Free, no sign-up. What you tap stays on your phone.',
    h1: 'What do your food orders say?', lead: 'Tap what you ordered in lately. Get your food type, a score out of 100 and a better next order. Free, no sign-up, and what you tap stays on this phone.',
    pick: 'My last few orders', pickp: 'One tap for each time you ordered it. Three or more.', with: 'Snacks, sweets and drinks with it', go: 'See what they say',
    ai: 'Or read the real list', aip: 'More exact: your own AI app reads your order history, and you also see what it costs you.', aiopen: 'Use ChatGPT, Claude or Gemini',
    s1: 'Screenshot your orders', s1p: 'Open "Your orders" in Swiggy, Zomato, Blinkit, Zepto or any other food app and take a few screenshots. Crop out your name, address and phone number.',
    s2: 'Send them to your AI app', s2p: 'Tap yours. Our prompt is copied for you: attach the screenshots, paste it and send.', s2n: 'The screenshots go to that AI app, not to Diet AI. Its own privacy terms apply.', other2: 'Another app? Copy the prompt',
    live: 'Connect Swiggy or Zomato instead', livep: 'If your AI app supports Swiggy or Zomato, connect it and send this prompt to let the app read your order history. No screenshots needed.', copyl: 'Copy the prompt for connected apps',
    live1: '<b>ChatGPT:</b> add Swiggy\'s own <a href="https://chatgpt.com/plugins/plugin_asdk_app_695b93b28d3c8191b71c50c46c2a4d3a" target="_blank" rel="noopener">food</a> plugin or find Zomato in ChatGPT\'s plugins, and sign in. Then type @Swiggy or @Zomato before you paste the prompt.', live2: '<b>Claude:</b> open Settings, then Connectors. Pick Zomato from the list, or add Swiggy as a custom connector with the address <span style="overflow-wrap:anywhere">https://mcp.swiggy.com/food</span>.', live3: 'You sign in with Swiggy or Zomato themselves. Diet AI never sees it. Swiggy can give your AI app up to 15 of your last food orders.',
    see: 'See the prompt', s3: 'Paste its answer here', s3p: 'No AI app? Type your orders, one on each line.', ph: 'butter chicken, 3 butter naan - 612\nmasala dosa, filter coffee - 180\nchicken biryani, coke - 340', paste: 'Paste', score: 'Score my orders', sample: 'See it with sample orders',
    cardh: 'Your card', on: 'Show my score on it', send: 'Share this picture', wa: 'Send the words on WhatsApp', shut: 'Close',
    how: 'How the score works', howp: `Up to 100 points, from the names of what you ordered: vegetables and fruit ${PTS.veg}, dal, curd, egg, paneer, fish or meat ${PTS.pro}, easy on fried and rich food ${PTS.fried}, whole grains ${PTS.whole}, easy on sweets, sugary drinks and packets ${PTS.sweet}.`, howp2: 'The idea behind each part comes from the <a href="https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf" target="_blank" rel="noopener">Dietary Guidelines for Indians, 2024</a>, by ICMR-NIN: vegetables with every meal, grain together with enough dal, at least half of the grain whole, and easy on oil, sugar, salt and ultra-processed food. How many points each part gets is our own choice. A name says nothing about the size of the portion, the oil or what you eat at home. So this is about how you order, not a health check.',
    rank: 'What common orders score', rankp: 'If it were all you ever ordered in, worked out by the same score:', rn: 'Order', rs: 'Score',
    q: 'Questions', faq: [['Does Diet AI see my orders?', 'No. What you tap or paste is read on your own phone and is never sent to us or saved by us. We count only that somebody made a score, by tapping or by pasting, and from how many orders. If you go by screenshots, those go to the AI app you choose, under its own terms.'],
      ['What is the best thing to order on Swiggy or Zomato?', `By this score, ${RANK[0].en === 'Thali' ? 'a veg thali' : RANK[0].en}: dal, sabzi, roti, rice and curd on one plate get ${RANK[0].s} out of 100. For most other orders the biggest gain is one vegetable: a kachumber or green salad, a dry sabzi, or extra sambar.`],
      ['My score is low. Is that bad?', `It says something about the menu, not about you. Of the ${RANK.length} common orders in the list above, ${BARE} come without a clear vegetable or fruit dish, so those points are easy to miss. The page shows the one change that lifts your own score most, and you keep the dish you love.`],
      ['Where does the price of a home thali come from?', `From Crisil's Roti Rice Rate for ${D.THALI.month}: about ₹${D.THALI.veg} for a veg thali and ₹${D.THALI.nonveg} for a chicken thali, an all-India average for ingredients and cooking gas. It leaves out the time it takes, and your city will differ.`]],
    not: 'A general guide for healthy adults, not medical advice. If you are pregnant or breastfeeding, under 18, managing a health condition or having a difficult time with food, leave the score alone and go by your doctor or dietitian. Diet AI is not connected with Swiggy, Zomato, Blinkit, Zepto or any AI app.', pol: 'terms, privacy and refunds', hm: 'Free home food plan' },
  hi: { html: 'hi-IN', url: '/hi/my-orders/', other: ['/my-orders/', 'English', 'en'], home: '/hi/', title: 'आपके Swiggy और Zomato ऑर्डर क्या कहते हैं? फ़ूड ऑर्डर स्कोर', desc: 'हाल में जो मँगवाया उसे छूते जाइए, और दस सेकंड में अपना फ़ूड टाइप, 100 में से स्कोर और अगला बेहतर ऑर्डर देखिए। मुफ़्त, साइन-अप नहीं। आप जो छूते हैं, वह आपके फ़ोन में ही रहता है।',
    h1: 'आपके फ़ूड ऑर्डर क्या कहते हैं?', lead: 'हाल में जो मँगवाया, उसे छूते जाइए। अपना फ़ूड टाइप, 100 में से स्कोर और अगला बेहतर ऑर्डर देखिए। मुफ़्त, साइन-अप नहीं, और आप जो छूते हैं वह इसी फ़ोन में रहता है।',
    pick: 'मेरे पिछले कुछ ऑर्डर', pickp: 'जितनी बार मँगवाया, उतनी बार छुएँ। तीन या ज़्यादा।', with: 'साथ में स्नैक्स, मीठा और ड्रिंक', go: 'देखें क्या कहते हैं',
    ai: 'या असली लिस्ट पढ़वाइए', aip: 'ज़्यादा सटीक: आपका अपना AI ऐप आपके ऑर्डर पढ़ता है, और यह भी दिखता है कि कितना ख़र्च होता है।', aiopen: 'ChatGPT, Claude या Gemini से',
    s1: 'ऑर्डर के स्क्रीनशॉट लीजिए', s1p: 'Swiggy, Zomato, Blinkit, Zepto या किसी भी फ़ूड ऐप में "Your orders" खोलिए और कुछ स्क्रीनशॉट लीजिए। अपना नाम, पता और फ़ोन नंबर काट दीजिए।',
    s2: 'अपने AI ऐप को भेजिए', s2p: 'अपना ऐप छूइए। हमारा प्रॉम्प्ट कॉपी हो जाता है (अंग्रेज़ी में, AI समझ लेता है): स्क्रीनशॉट लगाइए, पेस्ट कीजिए और भेजिए।', s2n: 'स्क्रीनशॉट उसी AI ऐप को जाते हैं, Diet AI को नहीं। उस ऐप के अपने निजता नियम लागू होते हैं।', other2: 'दूसरा ऐप? प्रॉम्प्ट कॉपी करें',
    live: 'स्क्रीनशॉट की जगह Swiggy या Zomato जोड़िए', livep: 'अगर आपका AI ऐप Swiggy या Zomato से जुड़ सकता है, तो उसे जोड़िए और यह प्रॉम्प्ट भेजिए। फिर ऐप आपके पिछले ऑर्डर पढ़ सकता है। स्क्रीनशॉट की ज़रूरत नहीं।', copyl: 'जुड़े हुए ऐप का प्रॉम्प्ट कॉपी करें',
    live1: '<b>ChatGPT:</b> Swiggy का अपना <a href="https://chatgpt.com/plugins/plugin_asdk_app_695b93b28d3c8191b71c50c46c2a4d3a" target="_blank" rel="noopener">food</a> प्लगइन जोड़िए या ChatGPT के plugins में Zomato ढूँढिए, और साइन-इन कीजिए। फिर प्रॉम्प्ट से पहले @Swiggy या @Zomato लिखिए।', live2: '<b>Claude:</b> Settings में Connectors खोलिए। लिस्ट से Zomato चुनिए, या Swiggy को custom connector की तरह जोड़िए, पता: <span style="overflow-wrap:anywhere">https://mcp.swiggy.com/food</span>', live3: 'साइन-इन आप सीधे Swiggy या Zomato में करते हैं। Diet AI उसे कभी नहीं देखता। Swiggy आपके AI ऐप को पिछले ज़्यादा से ज़्यादा 15 फ़ूड ऑर्डर दे सकता है।',
    see: 'प्रॉम्प्ट देखें', s3: 'उसका जवाब यहाँ पेस्ट कीजिए', s3p: 'AI ऐप नहीं है? अपने ऑर्डर लिखिए, हर लाइन में एक।', ph: 'butter chicken, 3 butter naan - 612\nमसाला डोसा, कॉफ़ी - 180\nchicken biryani, coke - 340', paste: 'पेस्ट', score: 'मेरे ऑर्डर का स्कोर', sample: 'नमूने के ऑर्डर से देखें',
    cardh: 'आपका कार्ड', on: 'इस पर मेरा स्कोर दिखाएँ', send: 'यह तस्वीर भेजें', wa: 'WhatsApp पर सिर्फ़ शब्द भेजें', shut: 'बंद करें',
    how: 'स्कोर कैसे बनता है', howp: `कुल 100 अंक, सिर्फ़ ऑर्डर के नाम से: सब्ज़ी और फल ${PTS.veg}, दाल, दही, अंडा, पनीर, मछली या मीट ${PTS.pro}, तला और भारी कम ${PTS.fried}, साबुत अनाज ${PTS.whole}, मीठा, मीठी ड्रिंक और पैकेट कम ${PTS.sweet}।`, howp2: 'हर हिस्से के पीछे की बात ICMR-NIN की <a href="https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf" target="_blank" rel="noopener">Dietary Guidelines for Indians, 2024</a> से है: हर खाने में सब्ज़ी, अनाज के साथ काफ़ी दाल, कम से कम आधा अनाज साबुत, और तेल, चीनी, नमक और ज़्यादा प्रोसेस्ड खाना कम। किस हिस्से को कितने अंक मिलें, यह हमारा अपना चुनाव है। नाम से यह पता नहीं चलता कि मात्रा कितनी थी, तेल कितना था या आप घर पर क्या खाते हैं। इसलिए यह आपके ऑर्डर की बात है, सेहत की जाँच नहीं।',
    rank: 'आम ऑर्डर का स्कोर', rankp: 'अगर कोई बस यही मँगवाए, तो इसी स्कोर से:', rn: 'ऑर्डर', rs: 'स्कोर',
    q: 'सवाल-जवाब', faq: [['क्या Diet AI मेरे ऑर्डर देखता है?', 'नहीं। आप जो छूते या पेस्ट करते हैं, वह आपके अपने फ़ोन पर पढ़ा जाता है। वह न हमें भेजा जाता है, न हम उसे सेव करते हैं। हम सिर्फ़ यह गिनते हैं कि किसी ने स्कोर बनाया, छूकर या पेस्ट करके, और कितने ऑर्डर से। स्क्रीनशॉट वाला तरीक़ा चुनें तो वे उस AI ऐप को जाते हैं जो आप चुनते हैं, उसके अपने नियमों के साथ।'],
      ['Swiggy या Zomato पर सबसे अच्छा क्या मँगवाएँ?', `इस स्कोर के हिसाब से वेज थाली: दाल, सब्ज़ी, रोटी, चावल और दही एक साथ, 100 में से ${RANK[0].s}। बाक़ी ज़्यादातर ऑर्डर में सबसे बड़ा फ़ायदा एक सब्ज़ी से है: कचूमर या हरा सलाद, सूखी सब्ज़ी, या थोड़ा और सांभर।`],
      ['मेरा स्कोर कम है। क्या यह बुरा है?', `यह मेन्यू की बात है, आपकी नहीं। ऊपर की लिस्ट के ${RANK.length} आम ऑर्डर में से ${BARE} में सब्ज़ी या फल की कोई साफ़ डिश नहीं है, इसलिए ये अंक आसानी से छूट जाते हैं। पेज वह एक बदलाव दिखाता है जिससे आपका स्कोर सबसे ज़्यादा बढ़ता है, और आपका पसंदीदा व्यंजन वहीं रहता है।`],
      ['घर की थाली की क़ीमत कहाँ से आई?', `Crisil के Roti Rice Rate से, नवंबर 2026: वेज थाली क़रीब ₹${D.THALI.veg} और चिकन थाली ₹${D.THALI.nonveg}, पूरे भारत का औसत, सामान और गैस का। इसमें बनाने का समय नहीं है, और आपके शहर में दाम अलग होंगे।`]],
    not: 'स्वस्थ वयस्कों के लिए सामान्य जानकारी, डॉक्टर की सलाह नहीं। अगर आप गर्भवती हैं या स्तनपान कराती हैं, 18 से कम उम्र के हैं, कोई बीमारी है या खाने को लेकर मुश्किल दौर में हैं, तो स्कोर को रहने दीजिए और अपने डॉक्टर या डाइटीशियन की सुनिए। Diet AI का Swiggy, Zomato, Blinkit, Zepto या किसी AI ऐप से कोई संबंध नहीं है।', pol: 'नियम, निजता और रिफ़ंड', hm: 'घर के खाने का मुफ़्त प्लान' }
};
function build(l) {
  const t = T[l], hi = l === 'hi', url = SITE + t.url;
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: t.h1, url, applicationCategory: 'HealthApplication', operatingSystem: 'Any', inLanguage: t.html, isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' }, description: t.desc, publisher: { '@type': 'Organization', name: 'Diet AI', url: SITE + '/' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  put(t.url.slice(1) + 'index.html', `<!DOCTYPE html>
<html lang="${t.html}">
<head>
<meta charset="UTF-8">
${HTTPS_JS}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}/my-orders/"><link rel="alternate" hreflang="hi" href="${SITE}/hi/my-orders/">
<meta name="theme-color" content="#FFBE8C" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#54301D" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website"><meta property="og:site_name" content="Diet AI"><meta property="og:title" content="${esc(t.h1)}"><meta property="og:description" content="${esc(t.desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og-orders${hi ? '-hi' : ''}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/app-192.png"><link rel="preload" href="/fonts/anek.woff2" as="font" type="font/woff2" crossorigin>
<script src="/events.js"></script>
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="bar flat"><div class="wrap"><a class="mark" href="${t.home}"><img src="/app-192.png" alt="" width="30" height="30">Diet AI</a><nav><a class="lang" href="${t.other[0]}" lang="${t.other[2]}" hreflang="${t.other[2]}">${t.other[1]}</a></nav></div></header>
<main>
<section id="start">
  <div class="hero" data-m="2"><div class="wrap"><h1>${esc(t.h1)}</h1><p class="lead">${esc(t.lead)}</p></div></div>
  <div class="col">
    <section class="card change" id="goalTop" hidden></section>
    <section class="card" aria-labelledby="pickH"><h2 id="pickH">${esc(t.pick)}</h2><p class="small">${esc(t.pickp)}</p><div class="foods" id="foods"></div><h3 class="group">${esc(t.with)}</h3><div class="foods" id="sides"></div></section>
    <section class="card ai" aria-labelledby="aiH"><h2 id="aiH">${esc(t.ai)}</h2><p class="small">${esc(t.aip)}</p>
      <details id="aiBox"><summary>${esc(t.aiopen)}</summary><div>
        <ol class="stepsN">
          <li><h3>${esc(t.s1)}</h3><p class="small">${esc(t.s1p)}</p></li>
          <li><h3>${esc(t.s2)}</h3><p class="small">${esc(t.s2p)}</p>
            <div class="apps"><a class="btn sm" data-ai href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a class="btn sm" data-ai href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a><a class="btn sm" data-ai href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a></div>
            <button type="button" class="link" id="copyP">${esc(t.other2)}</button><p class="small">${esc(t.s2n)}</p>
            <details><summary>${esc(t.live)}</summary><div><p class="small">${esc(t.livep)}</p><button type="button" class="btn quiet sm" id="copyL" style="margin-top:10px">${esc(t.copyl)}</button><p class="small">${t.live1}</p><p class="small">${t.live2}</p><p class="small">${esc(t.live3)}</p></div></details>
            <details><summary>${esc(t.see)}</summary><div><pre id="prompt" lang="en"></pre></div></details></li>
          <li><h3>${esc(t.s3)}</h3><p class="small">${esc(t.s3p)}</p><label class="sr" for="in">${esc(t.s3)}</label><textarea id="in" spellcheck="false" autocomplete="off" placeholder="${esc(t.ph)}"></textarea><p class="warn" id="msg" role="alert" hidden></p>
            <div class="two"><button type="button" class="btn quiet" id="paste" hidden>${esc(t.paste)}</button><button type="button" class="btn" id="score">${esc(t.score)}</button></div></li>
        </ol></div></details>
      <button type="button" class="link" id="sample">${esc(t.sample)}</button></section>
  </div>
</section>
<section id="res" hidden>
  <div class="hero" id="top" data-m="2"><div class="wrap"><div class="two2" id="topIn"></div></div></div>
  <div class="col wide">
    <div><section class="card" id="one" hidden></section><section class="card" id="unread" hidden></section><section class="card" id="money" hidden></section><section class="card" id="other" hidden></section></div>
    <div><section class="card" id="next" hidden></section><section class="card" id="homeBox" hidden></section><section class="card more" id="more"></section></div>
  </div>
</section>
<section class="about"><h2>${esc(t.how)}</h2><p>${esc(t.howp)}</p><p>${t.howp2}</p>
  <details><summary>${esc(t.rank)}</summary><div><p>${esc(t.rankp)}</p><table><thead><tr><th scope="col">${esc(t.rn)}</th><th scope="col">${esc(t.rs)}</th></tr></thead><tbody>${RANK.map(r => `<tr><td>${esc(hi ? r.hi : r.en)}</td><td>${r.s}</td></tr>`).join('')}</tbody></table></div></details>
  <h2>${esc(t.q)}</h2>${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div>${esc(a)}</div></details>`).join('')}
  <p class="small" style="margin-top:26px">${esc(t.not)}</p></section>
</main>
<div class="go" id="go" hidden><div><b id="goSay" aria-live="polite"></b><button type="button" class="btn" id="goBtn" aria-disabled="true">${esc(t.go)}</button></div></div>
<dialog id="cardBox" aria-labelledby="cardH"><h3 id="cardH" class="sr">${esc(t.cardh)}</h3><img id="cardImg" alt="" width="1080" height="1350"><label class="sw">${esc(t.on)}<input type="checkbox" role="switch" id="cardScore"></label><p class="small" id="cardNote"></p>
<div class="stack"><button type="button" class="btn wide" id="cardBtn" aria-disabled="true">${esc(t.send)}</button><button type="button" class="btn quiet wide" id="cardWa">${esc(t.wa)}</button><button type="button" class="link" id="cardShut" style="justify-self:center">${esc(t.shut)}</button></div></dialog>
<footer><div class="wrap">&copy; ${new Date().getFullYear()} dietai.in, <a href="${t.home}">${esc(t.hm)}</a>, <a href="/policies/">${esc(t.pol)}</a>${FLAGS.seller ? `, <a href="/policies/#seller">${hi ? 'Diet AI कौन चलाता है' : 'who runs Diet AI'}</a>` : ''}${FLAGS.audit ? `, <a href="/self-audit/">${hi ? 'सेल्फ़-ऑडिट प्रमाणपत्र' : 'self-audit certificate'}</a>` : ''}</div></footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script>window.DIETAI_HOME=${JSON.stringify(homes(hi)).replace(/</g, '\\u003c')};</script>
<script src="/my-orders/engine.js?v=${V1}"></script>
<script src="/my-orders/page.js?v=${V2}"></script>
</body>
</html>
`);
}
build('en'); build('hi');
module.exports = { RANK };
if (require.main === module) console.log('order score: 2 pages,', RANK.map(r => r.en + ' ' + r.s).join(', '));
