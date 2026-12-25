#!/usr/bin/env node
/* Checks worker/chatgpt.js: the protocol with the official MCP client, the food rules over many calls, and
   the picture frame inside a stand-in for ChatGPT.  NODE_PATH=<node_modules with playwright and the MCP SDK> node tools/check-mcp.js */
'use strict';
const http = require('http'), path = require('path'), { pathToFileURL } = require('url'), fs = require('fs'), os = require('os');
let failed = 0; const ok = (c, l, d) => { console.log((c ? '  PASS ' : '  FAIL ') + l + (d ? '  - ' + d : '')); if (!c) failed++; };
(async () => {
  const tmp = path.join(os.tmpdir(), 'dietai-mcp-' + process.pid + '.mjs'); fs.copyFileSync(path.join(__dirname, '..', 'worker', 'chatgpt.js'), tmp);
  const { handle } = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
  const srv = http.createServer(async (q, s) => { let b = ''; for await (const c of q) b += c; const r = await handle(new Request('http://localhost' + q.url, { method: q.method, headers: q.headers, body: q.method === 'POST' ? b : undefined }), { OPENAI_CHALLENGE: 'abc123' }); s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(await r.text()); });
  await new Promise((r) => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port;
  console.log('Protocol');
  const { Client } = await import(require.resolve('@modelcontextprotocol/sdk/client/index.js')), { StreamableHTTPClientTransport } = await import(require.resolve('@modelcontextprotocol/sdk/client/streamableHttp.js'));
  const c = new Client({ name: 'check', version: '1' }); await c.connect(new StreamableHTTPClientTransport(new URL(base + '/mcp')));
  ok(c.getServerVersion().name === 'diet-ai' && /never age, height, weight/.test(c.getInstructions()), 'the official MCP client connects');
  const { tools } = await c.listTools();
  ok(tools.length === 2 && tools.every((t) => t.description.length > 80 && t.annotations.readOnlyHint === true && t.annotations.destructiveHint === false && t.annotations.openWorldHint === false), 'two tools, both marked read-only and closed-world', tools.map((t) => t.name).join(', '));
  ok(!/₹|price|premium|upgrade|subscri|best|better than|#1/i.test(JSON.stringify(tools)), 'no prices, offers or comparisons in what ChatGPT reads');
  ok(!Object.keys(tools[0].inputSchema.properties).some((k) => /age|height|weight|sex|gender|name|email|phone/.test(k)), 'it never asks for body or personal details', Object.keys(tools[0].inputSchema.properties).join(', '));
  const { resources } = await c.listResources(), ui = await c.readResource({ uri: tools[0]._meta.ui.resourceUri });
  ok(resources.length === 1 && ui.contents[0].mimeType === 'text/html;profile=mcp-app' && !/https?:\/\/(?!www\.w3\.org)/.test(ui.contents[0].text), 'the picture frame is served and loads nothing from outside');
  for (const [m, u, want] of [['GET', '/mcp', 405], ['GET', '/nope', 404], ['GET', '/.well-known/openai-apps-challenge', 200], ['OPTIONS', '/mcp', 204]]) ok((await fetch(base + u, { method: m })).status === want, m + ' ' + u + ' answers ' + want);
  ok(await (await fetch(base + '/.well-known/openai-apps-challenge')).text() === 'abc123', 'the domain check answers with the token alone');
  ok((await fetch(base + '/mcp', { method: 'POST', body: '{oops' })).status === 400 && (await fetch(base + '/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) })).status === 202, 'broken JSON is refused and notifications get 202');
  console.log('What it says');
  const plan = (a) => c.callTool({ name: 'plan_indian_meals', arguments: a }), find = (a) => c.callTool({ name: 'find_indian_dishes', arguments: a });
  const homes = tools[0].inputSchema.properties.home.enum, rules = tools[0].inputSchema.properties.food_rule.enum; let n = 0, off = 0, own = 0, ownN = 0, meatless = 0; const bad = [];
  const TAG = {}; { const F = require('../foods.js'); F.DISHES.forEach((d) => { const x = F.dish(d, 'none'); if (x) TAG[x.t] = x.g; }); } // egg and meat dishes by the table, not by their names
  const BAN = { jain: /onion|garlic|potato|\baloo\b|carrot|\begg|chicken|mutton|fish|prawn|brinjal|mushroom|sprout/i, no_onion_garlic: /onion|garlic/i, vegan: /\b(curd|paneer|ghee|lassi|chaas|raita)\b|\begg|chicken|mutton|fish/i, vrat: /\broti\b(?<!kuttu roti|rajgira roti)|\bdal\b|\brice\b(?<!samak rice)|onion|garlic|\begg|chicken|poha|idli|dosa/i };
  for (const home of homes) for (const food_rule of rules) for (const diet of ['veg', 'non_veg']) for (const daily_kcal of [1250, 1700, 2600]) {
    const r = await plan({ home, diet, food_rule, daily_kcal, other_day: n % 20 }), s = r.structuredContent; n++;
    if (r.isError || s.meals.length !== 4 || /undefined|NaN/.test(JSON.stringify(s))) { bad.push([home, food_rule, 'broken']); continue; }
    if (Math.abs(s.total_kcal - daily_kcal) > daily_kcal * 0.08) off++;
    const t = s.meals.map((m) => m.dish + ' ' + m.items.map((x) => x.amount).join(' ')).join(' '); const told = food_rule === 'vegan' ? t.replace(/soy or peanut (curd|dahi)/gi, '') : t; if (BAN[food_rule] && BAN[food_rule].test(told)) bad.push([home, food_rule, told.match(BAN[food_rule])[0]]);
    if (diet === 'veg' && /\begg|chicken|mutton|fish|prawn/i.test(t)) bad.push([home, 'veg', t]); if (s.meals.reduce((a, m) => a + m.kcal, 0) !== s.total_kcal) bad.push([home, 'sum']);
    if (diet === 'non_veg' && food_rule === 'none' && !s.meals.some((m) => (TAG[m.dish] || 'v') !== 'v' || /\begg|chicken|mutton|fish|prawn/i.test(m.dish + m.items.map((x) => x.amount).join(' ')))) meatless++;
    if (!/India$/.test(home) && food_rule === 'none') { ownN++; if (s.meals[1].from.includes(home) || s.meals[3].from.includes(home)) own++; }
  }
  ok(bad.length === 0, n + ' plans: every rule kept, every total adds up', JSON.stringify(bad.slice(0, 3))); ok(off / n < 0.02, 'calories land within 8% of what was asked', off + ' of ' + n + ' outside'); ok(own / ownN > 0.95, 'somebody who names a state gets that state at lunch or dinner', own + ' of ' + ownN);
  ok(meatless < 8, 'non-veg eaters get egg, fish or meat', meatless + ' days without');
  { const F = require('../foods.js'), E = tools[0].inputSchema.properties.never_eat.items.enum, KEY = { peanuts_and_nuts: 'nuts', milk_curd_paneer: 'milk', fish_and_prawns: 'fish' }, by = {}; F.DISHES.forEach((d) => Object.keys(F.RULES).forEach((q) => { const x = F.dish(d, q); if (x) by[q + x.t] = x; })); let m = 0; const hit = [];
    for (const e of E) for (const home of ['Punjab', 'Kerala', 'West Bengal', 'Gujarat', 'Nagaland', 'All India']) for (const [diet, food_rule] of [['non_veg', 'none'], ['veg', 'jain'], ['veg', 'vrat']]) { const x = await plan({ home, diet, food_rule, daily_kcal: 1700, never_eat: [e], other_day: m++ % 9 }); if (x.isError) { hit.push([e, home, food_rule, x.content[0].text]); continue; } const q = food_rule === 'none' ? 'none' : food_rule; x.structuredContent.meals.forEach((y) => { const z = by[q + y.dish] || by['none' + y.dish]; if (z && F.hasRefused(z, [KEY[e] || e])) hit.push([e, home, y.dish]); }); if (!/Never: /.test(x.structuredContent.kitchen_message)) hit.push([e, 'message']); }
    ok(hit.length === 0, m + ' plans without one food each: it is in no dish, and the kitchen is told', JSON.stringify(hit.slice(0, 3)));
    const x = await find({ words: 'paneer', never_eat: ['milk_curd_paneer'] }); ok(x.structuredContent.found === 0, 'a search leaves it out too');
    const small = await plan({ home: 'Punjab', diet: 'veg', daily_kcal: 1200 }), usual = await plan({ home: 'Punjab', diet: 'veg', daily_kcal: 1800 }); ok(/Under 1,500 kcal is too little for most men/.test(small.structuredContent.note) && /too little for most men/.test(small.content[0].text) && !/most men/.test(usual.structuredContent.note), 'a day under 1,500 kcal says that it is too little for most men');
    let few = 0, said = 0; for (const daily_kcal of [1200, 1500, 2200]) for (const home of ['Punjab', 'Tamil Nadu', 'All India']) for (let other_day = 0; other_day < 6; other_day++) for (const never_eat of [[], ['soya', 'peanuts_and_nuts', 'wheat', 'potato', 'mushroom', 'coconut', 'lauki', 'bhindi', 'brinjal']]) { const q = (await plan({ home, diet: 'veg', food_rule: 'vegan', daily_kcal, other_day, never_eat })).structuredContent; if (q.total_protein_g < Math.round(daily_kcal * 0.13 / 4)) { few++; if (/protein estimate is low/.test(q.note) && /dietitian/.test(q.note)) said++; } } ok(few === said, 'a day with little protein says so, and what to do', few + ' of 108 days');
    const y = await plan({ home: 'Punjab', diet: 'veg', daily_kcal: 1600, never_eat: ['pineapple'] }); ok(y.isError && /can hold: brinjal/.test(y.content[0].text), 'a food it does not know is said, not ignored'); }
  let r = await plan({ home: 'Kerala', diet: 'veg', daily_kcal: 900 }); ok(r.isError && /under 1,200/.test(r.content[0].text), 'under 1,200 kcal: refused, points to a doctor or dietitian');
  r = await plan({ home: 'Atlantis', diet: 'veg', daily_kcal: 1600 }); ok(r.isError && /must be one of/.test(r.content[0].text), 'an unknown place is explained, not guessed');
  r = await plan({ home: 'Punjab', diet: 'veg', daily_kcal: 1600, weight_kg: 70 }); ok(r.isError && /not something this tool takes/.test(r.content[0].text), 'body details are turned away');
  const [d1, d2] = [await plan({ home: 'Bihar', diet: 'non_veg', daily_kcal: 1800 }), await plan({ home: 'Bihar', diet: 'non_veg', daily_kcal: 1800, other_day: 1 })]; ok(d1.structuredContent.meals[1].dish !== d2.structuredContent.meals[1].dish, '"another day" gives other dishes');
  r = await find({ words: 'rajma chawal' }); ok(/Rajma-chawal/.test(r.structuredContent.dishes[0].dish), '"calories in rajma chawal" finds it', r.content[0].text.split('\n')[0]);
  r = await find({ food_rule: 'jain', meal: 'breakfast', sort: 'most_protein_for_calories' }); ok(r.structuredContent.dishes.length === 8 && !BAN.jain.test(r.content[0].text), 'a Jain breakfast search stays Jain', r.structuredContent.dishes.slice(0, 3).map((x) => x.dish).join(', '));
  r = await find({ words: 'pizza' }); ok(r.structuredContent.found === 0 && /No dish/.test(r.content[0].text), 'what is not in the table is not made up');
  console.log('The picture frame, inside a stand-in for ChatGPT');
  const { chromium } = require('playwright'), b = await chromium.launch(), page = await b.newPage({ viewport: { width: 420, height: 900 } }), errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const first = await plan({ home: 'West Bengal', diet: 'non_veg', daily_kcal: 1600 }); await page.exposeFunction('callTool', (p) => c.callTool(p)); await page.setContent('<body style="margin:0;background:#fff"><iframe id="f" style="width:100%;border:0;height:200px" sandbox="allow-scripts"></iframe></body>');
  await page.evaluate(({ html, first }) => { window.log = []; const f = document.getElementById('f'); window.addEventListener('message', async (e) => { const m = e.data; if (!m || m.jsonrpc !== '2.0') return; window.log.push(m.method || 'response'); const send = (x) => f.contentWindow.postMessage(Object.assign({ jsonrpc: '2.0' }, x), '*');
    if (m.method === 'ui/initialize') send({ id: m.id, result: { protocolVersion: '2026-01-26', hostInfo: { name: 'x', version: '1' }, hostCapabilities: {}, hostContext: { theme: window.theme || 'light' } } });
    if (m.method === 'ui/notifications/initialized') { send({ method: 'ui/notifications/tool-input', params: { arguments: { home: 'West Bengal' } } }); send({ method: 'ui/notifications/tool-result', params: first }); }
    if (m.method === 'ui/notifications/size-changed') f.style.height = m.params.height + 'px'; if (m.method === 'tools/call') { window.called = m.params; send({ id: m.id, result: await window.callTool(m.params) }); } if (m.method === 'ui/open-link') { window.link = m.params.url; send({ id: m.id, result: {} }); } }); f.srcdoc = html; }, { html: ui.contents[0].text, first });
  await page.waitForTimeout(900); const f = page.frames()[1]; const seen = () => f.evaluate(() => ({ h: document.querySelector('h1').textContent, svgs: document.querySelectorAll('.m svg').length, dishes: [...document.querySelectorAll('.m b')].map((x) => x.textContent).join('|') })); const s1 = await seen();
  ok(s1.svgs === 4 && /West Bengal/.test(s1.h), 'four plates are drawn from the tool result', s1.dishes); await page.screenshot({ path: '/tmp/mcp-widget.png' });
  await f.click('#next'); await page.waitForTimeout(700); const s2 = await seen(), called = await page.evaluate(() => window.called); ok(s2.dishes !== s1.dishes && called.arguments.other_day === 1 && called.arguments.home === 'West Bengal', '"Another day" asks again and redraws', s2.dishes);
  await f.click('#open'); await page.waitForTimeout(200); ok(/^https:\/\/dietai\.in\/\?state=WB&diet=nonveg&utm_source=chatgpt-app#planner$/.test(await page.evaluate(() => window.link)), 'the link opens the planner, already filled in', await page.evaluate(() => window.link));
  ok(errs.length === 0, 'no errors on the way', errs.join(' ')); await b.close(); await c.close(); srv.close();
  console.log(failed ? '\n' + failed + ' check(s) FAILED' : '\nAll checks passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
