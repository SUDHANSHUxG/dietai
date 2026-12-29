// ---------------------------------------------------------------- the MCP server
// Streamable HTTP, stateless, no sign-in, nothing stored. Two read-only tools and one picture frame.
// It is told a state, a diet, a food rule and a calorie number. It never asks for age, height, weight or
// anything about health: ChatGPT works the calorie number out with the person, or they bring their own.
const INFO = { name: 'diet-ai', title: 'Diet AI', version: '1.0.0', websiteUrl: 'https://dietai.in' };
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];
const UI_URI = 'ui://diet-ai/day-v1.html';
const VRAT = /*flag:vrat*/false; // fasting days wait for a dietitian's reading (tools/src/flags.js)
const ADULTS = 'For healthy adults only. Do not use it for anyone under 18, pregnant or breastfeeding, with a BMI under 18.5 or of 40 and more, wanting to lose weight at a BMI under 23 or from the age of 65, recovering from an eating disorder, or managing a medical condition: suggest a doctor or registered dietitian instead. Never suggest that somebody brings back a food or a rule they keep.';
const INSTRUCTIONS = 'Diet AI plans Indian home food from a fixed table of dishes, so amounts add up and a food rule holds for every meal of the day. Ask for the state or region, veg, egg or non-veg, and any food rule at home before planning. Send only a daily calorie number, never age, height, weight or health details. ' + ADULTS;
const STATE_NAMES = Object.keys(F.STATES).map((k) => F.STATES[k]);
const OLD_NAMES = { Kerala: 'KL' }; // Keralam since 25 August 2026; people and ChatGPT still say both
const HOMES = ['All India', 'North India', 'South India', 'East India', 'West India', 'Central India', 'North-East India'].concat(STATE_NAMES, Object.keys(OLD_NAMES));
const REGION_KEY = { 'All India': 'pan', 'North India': 'north', 'South India': 'south', 'East India': 'east', 'West India': 'west', 'Central India': 'central', 'North-East India': 'northeast' };
const homeKey = (n) => REGION_KEY[n] || OLD_NAMES[n] || Object.keys(F.STATES).find((k) => F.STATES[k] === n) || null;
const DIET = { veg: 'veg', veg_and_egg: 'egg', non_veg: 'nonveg' };
const RULE = { none: 'none', jain: 'jain', no_onion_garlic: 'satvik', halal: 'halal', no_halal_meat: 'sikh', vegan: 'vegan', vrat: 'vrat' };
if (!VRAT) delete RULE.vrat;
const RULE_TEXT = { jain: 'Jain: no onion, garlic, potato or other roots', satvik: 'No onion or garlic', halal: 'Buy halal chicken and mutton', sikh: 'No halal meat', vegan: 'No milk, curd, paneer or ghee', vrat: 'Vrat: no wheat, rice, dal, onion or garlic' };
const NEVER = { brinjal: 'brinjal', mushroom: 'mushroom', bhindi: 'bhindi', lauki: 'lauki', potato: 'potato', coconut: 'coconut', soya: 'soya', peanuts_and_nuts: 'nuts', milk_curd_paneer: 'milk', wheat: 'wheat', egg: 'egg', chicken: 'chicken', mutton: 'mutton', fish_and_prawns: 'fish' };
const NOTE = 'General estimate for a healthy adult from ordinary home recipes, not medical advice.';
const PLAN_IN = { type: 'object', additionalProperties: false, required: ['daily_kcal', 'home', 'diet'], properties: {
  daily_kcal: { type: 'integer', minimum: 1200, maximum: 4000, description: 'Calories for the day. If the person does not know their number, estimate it with them first (Mifflin-St Jeor times activity; to lose fat about 500 less, never more than a quarter less, and no cut at all at a BMI under 23, from the age of 65, or when the home is Jain or vegan or leaves out two everyday sources of protein; never under 1200 for women or 1500 for men) and pass only the result.' },
  home: { type: 'string', enum: HOMES, description: 'Whose home food to plan from: an Indian state or territory, a region, or All India.' },
  diet: { type: 'string', enum: Object.keys(DIET), description: 'veg, veg_and_egg or non_veg.' },
  food_rule: { type: 'string', enum: Object.keys(RULE), default: 'none', description: 'A food rule the home keeps. jain: no onion, garlic, potato, other roots, egg or meat. ' + (VRAT ? 'vrat: Hindu fasting food for that day. jain, vegan and vrat are vegetarian;' : 'jain and vegan are vegetarian; fasting days are not planned here;') + ' halal and no_halal_meat go with non_veg.' },
  never_eat: { type: 'array', maxItems: 14, items: { type: 'string', enum: Object.keys(NEVER) }, description: 'Foods this person never eats; dishes that our recipes make with them are left out. For taste or custom. It is not an allergy check: with an allergy, tell the person to check every ingredient and packet.' },
  more_protein: { type: 'boolean', default: false, description: 'true adds soya, paneer, eggs or dahi inside the same calories.' },
  other_day: { type: 'integer', minimum: 0, maximum: 60, default: 0, description: '0 is today. Use 1, 2, 3 and so on for the days after it, or when the person wants different dishes.' },
} };
const FIND_IN = { type: 'object', additionalProperties: false, properties: {
  words: { type: 'string', maxLength: 60, description: 'Words in the dish or its ingredients, in English or Hindi, such as "rajma", "paneer" or "इडली".' },
  home: { type: 'string', enum: HOMES, description: 'Only dishes from this state, territory or region.' },
  diet: { type: 'string', enum: Object.keys(DIET) }, food_rule: { type: 'string', enum: Object.keys(RULE), default: 'none' },
  never_eat: PLAN_IN.properties.never_eat,
  meal: { type: 'string', enum: ['breakfast', 'lunch', 'snack', 'dinner'] },
  max_kcal: { type: 'integer', minimum: 50, maximum: 1500 }, min_protein_g: { type: 'integer', minimum: 0, maximum: 80 },
  sort: { type: 'string', enum: ['closest_match', 'most_protein_for_calories', 'fewest_calories'], default: 'closest_match' },
  limit: { type: 'integer', minimum: 1, maximum: 20, default: 8 },
} };
const ITEM = { type: 'object', properties: { amount: { type: 'string' }, amount_hindi: { type: 'string' } }, required: ['amount'] };
const READ = { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true };
const TOOLS = [
  { name: 'plan_indian_meals', title: 'Plan a day of Indian home food', annotations: Object.assign({ title: 'Plan a day of Indian home food' }, READ),
    description: 'Builds one full day of Indian home meals (breakfast, lunch, evening snack and dinner) for a daily calorie number, from about {{DISHES}} home dishes of 31 Indian states and territories. Returns the estimated amount of each thing in rotis, katoris, pieces and grams, calories and protein for each meal, and a short message for whoever cooks, in English and Hindi. Keeps food rules: Jain, no onion or garlic, halal, no halal meat' + (VRAT ? ', vegan, and vrat fasting food' : ' and vegan') + ', and leaves out dishes made with foods the person never eats. Use it when somebody wants an Indian diet plan, meal plan or diet chart, or asks what Indian food to eat today. ' + ADULTS,
    inputSchema: PLAN_IN,
    outputSchema: { type: 'object', required: ['title', 'meals', 'total_kcal', 'total_protein_g', 'open_url'], properties: { title: { type: 'string' }, asked_kcal: { type: 'integer' }, total_kcal: { type: 'integer' }, total_protein_g: { type: 'integer' }, food_rule_text: { type: 'string' },
      meals: { type: 'array', items: { type: 'object', properties: { meal: { type: 'string' }, dish: { type: 'string' }, dish_hindi: { type: 'string' }, from: { type: 'array', items: { type: 'string' } }, items: { type: 'array', items: ITEM }, kcal: { type: 'integer' }, protein_g: { type: 'integer' } } } },
      kitchen_message: { type: 'string' }, kitchen_message_hindi: { type: 'string' }, note: { type: 'string' }, open_url: { type: 'string' }, request: { type: 'object' } } },
    _meta: { ui: { resourceUri: UI_URI }, 'openai/outputTemplate': UI_URI, 'openai/toolInvocation/invoking': 'Laying the plates', 'openai/toolInvocation/invoked': 'Plates ready' } },
  { name: 'find_indian_dishes', title: 'Find Indian dishes with portions and calories', annotations: Object.assign({ title: 'Find Indian dishes with portions and calories' }, READ),
    description: 'Looks up Indian home dishes and what one plate of each holds: the amount of each thing in rotis, katoris and grams, calories and protein, and the state it comes from. Filter by words, state, meal, diet, food rule, most calories or least protein. Use it for questions like "calories in rajma chawal", "Jain breakfast with more protein" or "light Bengali dinner".',
    inputSchema: FIND_IN,
    outputSchema: { type: 'object', required: ['found', 'dishes'], properties: { found: { type: 'integer' }, dishes: { type: 'array', items: { type: 'object', properties: { dish: { type: 'string' }, dish_hindi: { type: 'string' }, from: { type: 'array', items: { type: 'string' } }, plate: { type: 'string' }, kcal: { type: 'integer' }, protein_g: { type: 'integer' } } } }, note: { type: 'string' }, source_url: { type: 'string' } } } },
];

class Say extends Error {} // a problem the model can fix or explain, in plain words
function check(schema, a) {
  a = a && typeof a === 'object' && !Array.isArray(a) ? a : {}; const out = {};
  for (const k of Object.keys(a)) if (!schema.properties[k]) throw new Say(`"${k}" is not something this tool takes. It takes: ${Object.keys(schema.properties).join(', ')}.`);
  for (const [k, s] of Object.entries(schema.properties)) {
    let v = a[k]; if (v === undefined || v === null) { if ((schema.required || []).includes(k)) throw new Say(`Please give "${k}". ${s.description || ''}`); if (s.default !== undefined) out[k] = s.default; continue; }
    if (s.type === 'integer') { v = typeof v === 'string' && /^-?\d+$/.test(v) ? Number(v) : v; if (typeof v !== 'number' || !Number.isFinite(v)) throw new Say(`"${k}" must be a whole number.`); v = Math.round(v); if (v < s.minimum || v > s.maximum) throw new Say(k === 'daily_kcal' && v < s.minimum ? 'Diet AI does not plan days under 1,200 kcal. For less than that, please suggest a doctor or registered dietitian.' : `"${k}" must be from ${s.minimum} to ${s.maximum}.`); }
    else if (s.type === 'array') { if (!Array.isArray(v)) v = [v]; v = [...new Set(v.slice(0, 20).map(String))]; const no = v.find((x) => !s.items.enum.includes(x)); if (no) throw new Say(`"${k}" can hold: ${s.items.enum.join(', ')}. "${no.slice(0, 40)}" is not one of them.`); }
    else if (s.type === 'boolean') { if (typeof v !== 'boolean') throw new Say(`"${k}" must be true or false.`); }
    else { v = String(v).slice(0, s.maxLength || 60); if (s.enum && !s.enum.includes(v)) { const m = s.enum.find((e) => e.toLowerCase() === v.toLowerCase()); if (!m) throw new Say(`"${k}" must be one of: ${s.enum.join(', ')}.`); v = m; } }
    out[k] = v;
  }
  return out;
}
const today = () => Math.floor((Date.now() + 5.5 * 36e5 - Date.UTC(1970, 0, 5)) / 864e5); // the day in India, counted from a Monday
const from = (x) => x.st.map((s) => F.STATES[s]);
function plan(raw) {
  const a = check(PLAN_IN, raw); let rule = RULE[a.food_rule], diet = DIET[a.diet];
  if (['jain', 'vegan', 'vrat'].includes(rule)) diet = 'veg';
  if (['halal', 'sikh'].includes(rule) && diet !== 'nonveg') rule = 'none';
  const T = a.daily_kcal, home = homeKey(a.home), p = { home, diet: diet, rule: rule === 'vrat' ? 'none' : rule, target: T, protein: Math.round(T * (a.more_protein ? 0.25 : 0.19) / 4), pmin: Math.round(T * 0.13 / 4), more: a.more_protein ? 1 : 0, vd: [] };
  const no = (a.never_eat || []).map((k) => NEVER[k]); if (no.length) p.no = no;
  // the same line as in the planner (LIM in tools/src/app1.js): a small day in a kitchen that leaves a lot out waits for a dietitian
  const gone = (rule === 'vegan' ? 1 : 0) + ['milk', 'soya', 'nuts', 'wheat'].filter((k) => no.includes(k)).length + (diet !== 'veg' && no.includes('egg') ? 1 : 0) + (diet === 'nonveg' && ['chicken', 'mutton', 'fish'].every((k) => no.includes(k)) ? 1 : 0);
  if (T < 1500 && (rule === 'jain' || rule === 'vegan' || gone > 1)) throw new Say('Diet AI does not plan days under 1,500 kcal for a Jain or vegan kitchen, or one that leaves out two everyday sources of protein. Keep the food rules and the foods left out as they are, and suggest a registered dietitian.');
  const i = today() + a.other_day; if (rule === 'vrat') { p.vr = { [i]: 1 }; if (!F.vratOk(p)) throw new Say('There are not enough vrat dishes without all of those foods. Keep them left out, and suggest a registered dietitian.'); }
  // somebody who names a state wants that state's food: breakfast, lunch and dinner come from it, a different one each day
  if (F.STATES[home] && rule !== 'vrat') {
    const on = new Set(), main = new Set(), meat = i % 2 ? 3 : 1; p.put = {};
    [[1, 'L'], [3, 'D'], [0, 'B']].forEach(([s, slot]) => {
      let l = F.DISHES.filter((x) => x.st[0] === home && x.s.includes(slot) && !on.has(x.id)).map((x) => F.dish(x, rule)).filter((x) => x && F.tagsFor(diet).includes(x.g) && !main.has(x.ps[0].c.id) && !F.hasRefused(x, no));
      // egg, fish or meat in one main meal of the day for those who eat it, dal or paneer in the other
      if (diet !== 'veg' && s !== 0) { const want = l.filter((x) => (x.g !== 'v') === (s === meat)); if (want.length) l = want; }
      if (!l.length) return; const x = l[(i * 5 + s) % l.length]; on.add(x.id); main.add(x.ps[0].c.id); p.put[i + '-' + s] = x.id;
    });
  }
  const d = F.buildDay(p, i);
  if (d.low || d.totP < p.pmin) throw new Say('We can\'t make a plan within these limits: the day would hold too little protein. Keep the food rules and the foods left out as they are, and suggest a registered dietitian.');
  const NAMES = ['Breakfast', 'Lunch', 'Evening snack', 'Dinner'], HI = ['नाश्ता', 'दोपहर का खाना', 'शाम का नाश्ता', 'रात का खाना'];
  const meals = d.meals.map((m, s) => { const all = m.ps.concat(m.adds); return { meal: NAMES[s], dish: m.t, dish_hindi: m.hi, from: from(m), items: all.map((x) => ({ amount: F.say(x), amount_hindi: F.say(x, 'hi') })), kcal: m.k, protein_g: m.p }; });
  const line = (m, s, hi) => (hi ? HI[s] + ': ' + m.dish_hindi : m.meal + (rule === 'jain' && s === 3 ? ' (before sunset)' : '') + ': ' + m.dish) + '\n' + m.items.map((x) => (hi ? x.amount_hindi : x.amount)).join(', ');
  const msg = (hi) => [hi ? 'आज का खाना, एक व्यक्ति के लिए' : "Today's food, for one person"].concat(meals.map((m, s) => line(m, s, hi)), RULE_TEXT[rule] && !hi ? [RULE_TEXT[rule] + '.'] : [], no.length ? [(hi ? 'कभी नहीं: ' : 'Never: ') + no.map((k) => F.NEVER[k][hi ? 1 : 0]).join(', ')] : [], [hi ? '1 कटोरी = करीब 150 मिली' : '1 katori = about 150 ml']).join('\n\n');
  const has = (k) => !no.includes(k), plants = !((rule !== 'vegan' && has('milk')) || (diet !== 'veg' && has('egg')) || (diet === 'nonveg' && (has('chicken') || has('mutton') || has('fish')))), note = [NOTE, plants ? 'Without milk, eggs, fish or meat there is almost no vitamin B12 in this food: ask a doctor about a supplement or fortified food.' : '', T < 1500 ? 'Under 1,500 kcal is too little for most men.' : '', d.raised ? `This day is a little over ${T.toLocaleString('en-IN')} kcal so that it holds enough protein.` : ''].filter(Boolean).join(' ');
  const q = new URLSearchParams({ [F.STATES[home] ? 'state' : 'region']: home, diet: diet, utm_source: 'chatgpt-app' }); if (rule !== 'none') q.set('rule', rule);
  const out = { title: `${a.home === 'All India' ? 'Indian home food' : 'Home food from ' + (F.STATES[home] || a.home)}, about ${T.toLocaleString('en-IN')} kcal`, asked_kcal: T, total_kcal: d.totK, total_protein_g: d.totP, food_rule_text: [RULE_TEXT[rule], no.length ? 'Left out: ' + no.map((k) => F.NEVER[k][0].toLowerCase()).join(', ') : ''].filter(Boolean).join('. '), meals, kitchen_message: msg(false), kitchen_message_hindi: msg(true), note, open_url: 'https://dietai.in/?' + q + '#planner', request: Object.assign({}, a) };
  const text = [out.title + (out.food_rule_text ? '. ' + out.food_rule_text : '')].concat(meals.map((m) => `${m.meal}: ${m.dish}${m.from.length ? ' (' + m.from[0] + ')' : ''}: ${m.items.map((x) => x.amount).join(', ')}. ${m.kcal} kcal, ${m.protein_g} g protein`), `Day: ${d.totK} kcal, ${d.totP} g protein. ${note}`, 'The person can size this to their own body, privately on their phone, at ' + out.open_url).join('\n');
  return { content: [{ type: 'text', text }], structuredContent: out, _meta: { plates: d.meals.map((m) => plateSVG(m.ps.concat(m.adds), { label: m.t }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('>', '>' + DEFS)) } };
}
function find(raw) {
  const a = check(FIND_IN, raw), no = (a.never_eat || []).map((k) => NEVER[k]), rule = RULE[a.food_rule || 'none'], key = a.home ? homeKey(a.home) : null, slot = { breakfast: 'B', lunch: 'L', snack: 'S', dinner: 'D' }[a.meal], tags = ['jain', 'vegan', 'vrat'].includes(rule) ? 'v' : a.diet ? F.tagsFor(DIET[a.diet]) : 'ven';
  const words = (a.words || '').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1 && !/^(and|with|the|of|in|indian|calories|dish)$/.test(w));
  let l = F.DISHES.filter((d) => (rule === 'vrat' || !d.vr) && (!slot || d.s.includes(slot)) && (!key || key === 'pan' || d.st.some((s) => s === key || F.REGION_OF[s] === key))).map((d) => F.dish(d, rule)).filter((x) => x && tags.includes(x.g) && !F.hasRefused(x, no) && (!a.max_kcal || x.k <= a.max_kcal) && (!a.min_protein_g || x.p >= a.min_protein_g));
  const hay = (x) => (x.t + ' ' + x.hi + ' ' + F.sayAll(x.ps) + ' ' + F.sayAll(x.ps, 'hi')).toLowerCase(), name = (x) => (x.t + ' ' + x.hi).toLowerCase();
  if (words.length) l = l.map((x) => [x, words.reduce((s, w) => s + (name(x).includes(w) ? 3 : hay(x).includes(w) ? 1 : 0), 0), words.every((w) => hay(x).includes(w))]).filter((r) => r[1] > 0).sort((p, q) => (q[2] - p[2]) || q[1] - p[1]).map((r) => r[0]);
  if (a.sort === 'most_protein_for_calories') l.sort((p, q) => q.p / q.k - p.p / p.k); if (a.sort === 'fewest_calories') l.sort((p, q) => p.k - q.k);
  const dishes = l.slice(0, a.limit).map((x) => ({ dish: x.t, dish_hindi: x.hi, from: from(x), plate: F.sayAll(x.ps), kcal: x.k, protein_g: Math.round(x.p) }));
  const out = { found: l.length, dishes, note: NOTE, source_url: 'https://dietai.in/indian-food-calorie-chart/' };
  return { content: [{ type: 'text', text: dishes.length ? dishes.map((x) => `${x.dish}${x.from.length ? ' (' + x.from[0] + ')' : ''}: ${x.plate}. ${x.kcal} kcal, ${x.protein_g} g protein`).join('\n') + `\n${l.length} found. ${NOTE}` : 'No dish in the table matches that. Try fewer filters or another word.' }], structuredContent: out };
}

const ok = (id, result) => ({ jsonrpc: '2.0', id, result }), bad = (id, code, message) => ({ jsonrpc: '2.0', id: id === undefined ? null : id, error: { code, message } });
function answer(m) {
  if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return bad(m && m.id, -32600, 'Invalid request');
  if (m.id === undefined) return null; // a notification
  const p = m.params || {};
  switch (m.method) {
    case 'initialize': return ok(m.id, { protocolVersion: VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[0], capabilities: { tools: {}, resources: {} }, serverInfo: INFO, instructions: INSTRUCTIONS });
    case 'ping': return ok(m.id, {});
    case 'tools/list': return ok(m.id, { tools: TOOLS });
    case 'tools/call': {
      const run = { plan_indian_meals: plan, find_indian_dishes: find }[p.name]; if (!run || !Object.hasOwn({ plan_indian_meals: 1, find_indian_dishes: 1 }, p.name)) return bad(m.id, -32602, 'Unknown tool: ' + String(p.name).slice(0, 60));
      try { return ok(m.id, run(p.arguments)); } catch (e) { return ok(m.id, { content: [{ type: 'text', text: e instanceof Say ? e.message : 'That plan could not be made. Try another state or fewer rules.' }], isError: true }); }
    }
    case 'resources/list': return ok(m.id, { resources: [{ uri: UI_URI, name: 'A day of plates', mimeType: 'text/html;profile=mcp-app' }] });
    case 'resources/templates/list': return ok(m.id, { resourceTemplates: [] });
    case 'resources/read': return p.uri === UI_URI ? ok(m.id, { contents: [{ uri: UI_URI, mimeType: 'text/html;profile=mcp-app', text: WIDGET, _meta: { ui: { prefersBorder: true, domain: 'https://dietai.in', csp: { connectDomains: [], resourceDomains: [] } }, 'openai/widgetDescription': 'Four steel plates, one for each meal, with the amounts under them.' } }] }) : bad(m.id, -32002, 'Resource not found');
    case 'prompts/list': return ok(m.id, { prompts: [] });
    default: return bad(m.id, -32601, 'Method not found');
  }
}
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Authorization', 'Access-Control-Max-Age': '86400' };
const reply = (body, status, type) => new Response(body, { status, headers: Object.assign({ 'Content-Type': type || 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, CORS) });
async function handle(request, env) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (url.pathname === '/.well-known/openai-apps-challenge') return env && env.OPENAI_CHALLENGE ? reply(String(env.OPENAI_CHALLENGE), 200, 'text/plain; charset=utf-8') : reply('not set', 404, 'text/plain; charset=utf-8');
  if (url.pathname === '/') return reply('Diet AI for AI assistants. The MCP server is at /mcp. About Diet AI: https://dietai.in\n', 200, 'text/plain; charset=utf-8');
  if (url.pathname !== '/mcp') return reply('{"error":"not found"}', 404);
  if (request.method !== 'POST') return new Response('{"error":"use POST"}', { status: 405, headers: Object.assign({ Allow: 'POST, OPTIONS', 'Content-Type': 'application/json' }, CORS) });
  const text = await request.text(); if (text.length > 20000) return reply(JSON.stringify(bad(null, -32600, 'Too large')), 413);
  let m; try { m = JSON.parse(text); } catch (e) { return reply(JSON.stringify(bad(null, -32700, 'Not JSON')), 400); }
  if (Array.isArray(m)) { const r = m.slice(0, 20).map(answer).filter(Boolean); return r.length ? reply(JSON.stringify(r), 200) : new Response(null, { status: 202, headers: CORS }); }
  const r = answer(m); return r ? reply(JSON.stringify(r), 200) : new Response(null, { status: 202, headers: CORS });
}
export { handle, plan, find, TOOLS };
export default { fetch: handle };
