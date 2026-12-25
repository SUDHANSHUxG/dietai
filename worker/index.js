// dietai-events — Cloudflare Worker for dietai.in
//   1. funnel events   POST /e            (unchanged contract, wider allow-list)
//   2. Diet AI Plus     POST /pay/order    start a purchase: a Razorpay order, or a subscription (prices are fixed here)
//                      POST /pay/verify   check Razorpay's signature + the payment, issue an unlock token
//                      POST /pay/status   "did this get paid?" — for when the UPI app killed the tab
//                      POST /pay/restore  unlock again on a new phone: a payment ID and the phone number or email that paid
//                      POST /pay/check    is this token ours, and how long does it run? Renewed ones come back longer
//                      POST /pay/cancel   stop the renewal; what is paid for stays open
//                      POST /pay/reset    close Plus on every other phone; older codes and links stop working
//                      POST /pay/gift     open a gift once and start its year
//   3. accounts        POST /acct/*       optional: a passkey and one locked box per person (see below)
//   3b. health         GET  /api/health   never shows a secret, only what is switched on
//   4. owner funnel    GET  /funnel?key=  (ADMIN_KEY)
//
// Source of truth: github.com/SUDHANSHUxG/dietai — worker/index.js. The live copy is pasted
// into Cloudflare → Workers & Pages → dietai-events → Edit code.
//
// Bindings / secrets (Worker → Settings → Variables and Secrets):
//   EVENTS               D1 database (already bound)
//   ADMIN_KEY            secret, not set yet — /funnel answers 401 until it is
//   RAZORPAY_KEY_ID      secret — rzp_test_... first, rzp_live_... when going live
//   RAZORPAY_KEY_SECRET  secret — shown once by Razorpay when the key is generated
//   RAZORPAY_OLD_SECRET  secret, only after changing the key: codes signed with the old one are taken and signed again
//   SELLER_NAME          text, the registered name of the seller, shown before anybody pays
//   SELLER_CONTACT       text, the email address (and phone) customers may write to, shown before anybody pays
//   PLANS_OPEN           text. "test" with test keys: a rehearsal, seen only at dietai.in/?plans=test. "yes" with live keys:
//                        the plans are sold. Set it last. Without it, or without the two lines above, the site offers only
//                        the old ₹99 pack.
//   RENEWALS             text, "on" once Subscriptions is switched on in the Razorpay dashboard. Until then the
//                        yearly and monthly plans are sold as a single payment that ends by itself.
// Same names as the ClaimFight worker, so one Razorpay key pair can serve both.
//
// Why this exists: the ₹99 pack used to unlock from a URL (?premium=unlocked). Anyone who
// typed it got the pack, and the funnel counted a "sale" whenever the URL was opened. Now
// the page only unlocks with a token this Worker issues after Razorpay confirms the money.

const SITE_ORIGINS = ['https://dietai.in', 'https://www.dietai.in'];
const ALLOWED_EVENTS = [
  'page_view', 'plan_generated', 'premium_click', 'premium_unlocked', 'pack_opened',
  'share_plan', 'share_week', 'pack_printed', 'restore_copied',
  'checkout_opened', 'checkout_error', 'checkout_closed', 'payment_failed',
  'restore_used', 'legacy_unlock_link', 'premium_seen', 'week_cta_click', 'js_error',
  'meal_eaten', 'account_made', 'account_opened', 'plan_chosen', 'gift_sent', 'renewal_stopped',
];
// The only place a price is decided. people: whose plates it covers. days: how long one payment lasts (0 = for ever).
// renew: charged again each month or year, if RENEWALS is on. trial: days before the first charge. The page shows the
// same numbers from tools/src/plans.js; a test fails if the two ever differ, and the page stops if they do.
const PLANS = {
  me_y: { paise: 79900, people: 1, days: 365, renew: 'yearly', trial: 7 },
  me_m: { paise: 14900, people: 1, days: 30, renew: 'monthly' },
  me_30: { paise: 19900, people: 1, days: 30 },
  me_ever: { paise: 249900, people: 1, days: 0 },
  home_y: { paise: 129900, people: 6, days: 365, renew: 'yearly', trial: 7 },
  home_m: { paise: 24900, people: 6, days: 30, renew: 'monthly' },
  home_30: { paise: 29900, people: 6, days: 30 },
  home_ever: { paise: 399900, people: 6, days: 0 },
  gift_me: { paise: 79900, people: 1, days: 365, gift: 1 },
  gift_home: { paise: 129900, people: 6, days: 365, gift: 1 },
};
const OLD_PACK = 9900; // the ₹99 week pack sold until December 2026; whoever has it keeps Plus for good
const GRACE = 2 * 86400; // a renewal that is a day late does not lock anybody out
const CURRENCY = 'INR';
const renews = (env, plan) => Boolean(PLANS[plan] && PLANS[plan].renew && env.RENEWALS === 'on');
const RZP_API = 'https://api.razorpay.com/v1';
const ID_RE = { order: /^order_[A-Za-z0-9]{6,40}$/, sub: /^sub_[A-Za-z0-9]{6,40}$/, pay: /^pay_[A-Za-z0-9]{6,40}$/, sig: /^[a-f0-9]{64}$/ };
const TOKEN_RE = /^v1\.(pay_[A-Za-z0-9]{6,40})\.(\d{9,11})\.([a-f0-9]{64})$/;                                      // the old pack
const TOKEN2_RE = /^v2\.((?:pay|sub)_[A-Za-z0-9]{6,40})\.([a-z0-9_]{2,14})\.(\d{1,11})\.(\d{9,11})\.([a-f0-9]{64})$/; // v2.<payment or subscription>.<plan>.<open until, 0 = for ever>.<issued>.<signature>
const GIFT_RE = /^g1\.(pay_[A-Za-z0-9]{6,40})\.(gift_[a-z]{2,6})\.([a-f0-9]{64})$/;

// ---------------------------------------------------------------- helpers
const enc = new TextEncoder();
async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function randId(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map((b) => (b % 36).toString(36)).join('');
}
const keyMode = (env) => {
  const k = env.RAZORPAY_KEY_ID || '';
  return k.startsWith('rzp_live_') ? 'live' : k.startsWith('rzp_test_') ? 'test' : k ? 'unknown' : 'off';
};
const paymentsReady = (env) => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
const sellerOf = (env) => (env.SELLER_NAME && env.SELLER_CONTACT ? { name: String(env.SELLER_NAME), contact: String(env.SELLER_CONTACT) } : null);
// true: everybody sees the plans (live keys only, so a test card can never open Plus for the public). 'test': the rehearsal on
// test keys, seen only by whoever opens the site with ?plans=test. false: only the old ₹99 pack is offered.
const plansOpen = (env) => {
  if (!paymentsReady(env) || !sellerOf(env)) return false;
  const test = keyMode(env) === 'test';
  return env.PLANS_OPEN === 'yes' ? !test : env.PLANS_OPEN === 'test' && test ? 'test' : false;
};

// Live keys only answer the real site. Test keys move no money, so any page may use
// them — that is what lets a Vercel preview or a local check run a full test payment.
// With no keys at all every pay endpoint answers 503, and any page may read that.
function allowedOrigin(origin, env) {
  if (SITE_ORIGINS.includes(origin)) return origin;
  const mode = keyMode(env);
  if ((mode === 'test' || mode === 'off') && /^https?:\/\/[^/]+$/.test(origin || '')) return origin;
  return null;
}
function corsFor(origin, env) {
  return {
    'Access-Control-Allow-Origin': allowedOrigin(origin, env) || SITE_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });

// Best-effort limiter (per isolate), same idea as ClaimFight's: stops casual abuse.
const hits = new Map();
function limited(ip, bucket, max, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const key = bucket + ':' + ip;
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return false;
}

// ---------------------------------------------------------------- Razorpay
class RzpError extends Error {
  constructor(status, data) {
    super((data && data.error && data.error.description) || 'razorpay ' + status);
    this.status = status;
    this.data = data;
  }
}
async function rzp(env, method, path, body) {
  const res = await fetch(RZP_API + path, {
    method,
    headers: {
      Authorization: 'Basic ' + btoa(env.RAZORPAY_KEY_ID + ':' + env.RAZORPAY_KEY_SECRET),
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* non-JSON error page */ }
  if (!res.ok) throw new RzpError(res.status, data);
  return data;
}

// What a payment bought. The plan is read from the order's notes, which only this Worker writes, and the amount has to
// match it. An order without a plan is the old ₹99 pack; a payment with no order at all came from the old Razorpay
// payment page. Payment notes are set by the browser, so a tag there proves nothing and is only used to rule out
// another product's sale.
async function planOf(env, p, order) {
  if (!p || p.currency !== CURRENCY) return null;
  const product = p.notes && p.notes.product;
  if (product && product !== 'dietai') return null;
  if (!order && p.order_id) { try { order = await rzp(env, 'GET', '/orders/' + p.order_id); } catch (e) { if (!(e instanceof RzpError) || e.status >= 500) throw e; } }
  const plan = order && order.notes && order.notes.product === 'dietai' && order.notes.plan;
  if (plan && Object.hasOwn(PLANS, plan)) return p.amount === PLANS[plan].paise && order.amount === p.amount ? plan : null;
  return p.amount === OLD_PACK ? 'old' : null;
}
const isRefunded = (p) => p.refund_status === 'full' || (p.amount_refunded || 0) >= p.amount;

// captured → paid. authorized → the money is held for us: capture it so Razorpay does not
// auto-refund it. If the capture call itself fails, the customer still paid, so they still
// get the pack; the failure is logged so the owner can capture it from the dashboard.
async function settle(env, p) {
  if (p.status === 'captured') return { ok: true, p };
  if (p.status !== 'authorized') return { ok: false, p };
  try {
    const c = await rzp(env, 'POST', '/payments/' + p.id + '/capture', { amount: p.amount, currency: p.currency });
    return { ok: true, p: c };
  } catch (e) {
    try {
      const again = await rzp(env, 'GET', '/payments/' + p.id);
      if (again.status === 'captured') return { ok: true, p: again };
    } catch (e2) { /* fall through */ }
    await logServer(env, 'capture_failed', { payment_id: p.id, error: String(e.message).slice(0, 120) });
    return { ok: true, p, captureFailed: true };
  }
}

// ---------------------------------------------------------------- unlock tokens
// Signed with the Razorpay secret, so rotating that key invalidates every token; the page then asks for a new one
// with the payment ID inside it (/pay/restore re-checks with Razorpay).
async function issueToken(env, ref, plan, until, ts = secs()) {
  if (plan === 'old') return 'v1.' + ref + '.' + ts + '.' + await hmacHex(env.RAZORPAY_KEY_SECRET, 'dietai-unlock|v1|' + ref + '|' + ts);
  const body = ref + '.' + plan + '.' + until + '.' + ts;
  return 'v2.' + body + '.' + await hmacHex(env.RAZORPAY_KEY_SECRET, 'dietai-unlock|v2|' + body);
}
/* what a code says, if this server made it. fromOld: it was signed before the Razorpay key was changed */
async function readToken(env, token) {
  const t = String(token || ''), a = TOKEN_RE.exec(t), b = TOKEN2_RE.exec(t); if (!a && !b) return null;
  const [msg, sig] = a ? ['v1|' + a[1] + '|' + a[2], a[3]] : ['v2|' + b.slice(1, 5).join('.'), b[5]];
  for (const secret of [env.RAZORPAY_KEY_SECRET, env.RAZORPAY_OLD_SECRET]) {
    if (!secret || !safeEqual(await hmacHex(secret, 'dietai-unlock|' + msg), sig)) continue;
    const fromOld = secret !== env.RAZORPAY_KEY_SECRET;
    return a ? { ref: a[1], plan: 'old', until: 0, at: Number(a[2]), fromOld } : { ref: b[1], plan: b[2], until: Number(b[3]), at: Number(b[4]), fromOld };
  }
  return null;
}
/* the owner has closed it everywhere else: codes made before that moment open nothing */
const closedHere = async (env, t) => { const row = await payDb(env, 'SELECT v FROM pay_meta WHERE k = ?1', 'cut:' + t.ref); return Boolean(row && t.at < Number(row.v)); };
const giftCode = async (env, id, plan) => 'g1.' + id + '.' + plan + '.' + await hmacHex(env.RAZORPAY_KEY_SECRET, 'dietai-gift|' + id + '|' + plan);
/* a single payment runs from the moment it was made, so restoring it later gives the same end date */
const paidUntil = (plan, p) => (plan === 'old' || !PLANS[plan].days ? 0 : (p.created_at || secs()) + PLANS[plan].days * 86400);
/* what to hand back for a paid order: an unlock for the buyer, or a gift code to pass on */
async function grant(env, plan, p) {
  if (plan !== 'old' && PLANS[plan].gift) return { ok: true, gift: await giftCode(env, p.id, plan), plan, payment_id: p.id };
  const until = paidUntil(plan, p);
  if (until && until < secs()) return { ok: false, error: 'ended', plan, until, payment_id: p.id };
  return { ok: true, token: await issueToken(env, p.id, plan, until), plan, until, payment_id: p.id };
}

// ---------------------------------------------------------------- renewals (Razorpay Subscriptions)
// authenticated: agreed, first charge still to come (the free days). active: paid. pending: a charge failed and is
// being retried. halted, cancelled, completed, expired: no more charges; what was paid for stays open to its end.
function subUntil(s) {
  if (s.status === 'authenticated') return (s.start_at || s.charge_at || 0) + GRACE;
  if (s.status === 'active' || s.status === 'pending') return (s.current_end || 0) + GRACE;
  if (s.current_end) return s.current_end;
  return s.status === 'cancelled' ? s.start_at || 0 : 0;
}
async function grantSub(env, s) {
  const plan = s.notes && s.notes.product === 'dietai' && s.notes.plan;
  if (!plan || !Object.hasOwn(PLANS, plan)) return { ok: false, error: 'not_found' };
  if (await payDb(env, 'SELECT v FROM pay_meta WHERE k = ?1', 'refunded:' + s.id)) return { ok: false, error: 'refunded', plan };
  const live = /^(authenticated|active|pending)$/.test(s.status), stopped = live && await payDb(env, 'SELECT v FROM pay_meta WHERE k = ?1', 'stop:' + s.id);
  const until = stopped ? s.current_end || s.start_at || 0 : subUntil(s), out = { plan, until, renews: live && !stopped, next: !live || stopped ? null : s.status === 'authenticated' ? s.start_at : s.charge_at || s.current_end || null };
  if (s.status === 'created' || until < secs()) return { ok: false, error: s.status === 'created' ? 'not_paid' : 'ended', status: s.status, ...out };
  return { ok: true, token: await issueToken(env, s.id, plan, until), ...out };
}
const PAY_SQL = ['CREATE TABLE IF NOT EXISTS pay_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)', 'CREATE TABLE IF NOT EXISTS pay_gift (id TEXT PRIMARY KEY, plan TEXT NOT NULL, start INTEGER NOT NULL, opened INTEGER NOT NULL)', 'CREATE TABLE IF NOT EXISTS pay_use (id TEXT PRIMARY KEY, n INTEGER NOT NULL)'];
async function payDb(env, sql, ...args) {
  try { return await env.EVENTS.prepare(sql).bind(...args).first(); } catch (e) {
    for (const q of PAY_SQL) await env.EVENTS.prepare(q).bind().run();
    return env.EVENTS.prepare(sql).bind(...args).first();
  }
}
/* A payment ID or a restore link opens a plan on another phone. 10 phones for one person and 30 for a family are far
   more than anybody needs, and stop a link that was posted for the whole world. */
async function anotherPhone(env, g) {
  if (!g.ok || !g.token) return g;
  const ref = (TOKEN2_RE.exec(g.token) || TOKEN_RE.exec(g.token))[1], most = g.plan !== 'old' && PLANS[g.plan].people > 1 ? 30 : 10;
  const row = await payDb(env, 'SELECT n FROM pay_use WHERE id = ?1', ref); if (row && row.n >= most) return { ok: false, error: 'too_many_phones' };
  await env.EVENTS.prepare('INSERT INTO pay_use (id, n) VALUES (?1, 1) ON CONFLICT(id) DO UPDATE SET n = n + 1').bind(ref).run();
  return g;
}
const RESTORE_CODE = { not_found: 404, too_many_phones: 409, not_yours: 403, write_us: 403, too_many_requests: 429 };
/* A payment ID alone is not proof of who paid: it is printed on a receipt that can be forwarded. The phone number or the
   email typed at Razorpay has to match as well. What is typed here is compared and dropped. Eight wrong tries a day for one
   payment, whoever makes them. */
const last10 = (x) => String(x || '').replace(/\D/g, '').slice(-10);
async function whoseIs(env, p, who) {
  const w = String(who || '').trim().toLowerCase().slice(0, 120), email = String(p.email || '').toLowerCase(), phone = last10(p.contact);
  const known = (email && email !== 'void@razorpay.com') || phone.length === 10; if (!known) return 'write_us';
  const key = 'try:' + p.id + ':' + Math.floor(secs() / 86400), row = await payDb(env, 'SELECT n FROM pay_use WHERE id = ?1', key); if (row && row.n >= 8) return 'too_many_requests';
  if (w.includes('@') ? email && w === email : last10(w).length === 10 && last10(w) === phone) return null;
  await env.EVENTS.prepare('INSERT INTO pay_use (id, n) VALUES (?1, 1) ON CONFLICT(id) DO UPDATE SET n = n + 1').bind(key).run();
  return 'not_yours';
}
/* the payment that a subscription was agreed or renewed with */
async function paymentOfSub(env, id) {
  const l = await rzp(env, 'GET', '/invoices?subscription_id=' + id), inv = ((l && l.items) || []).find((x) => x.payment_id);
  return inv ? rzp(env, 'GET', '/payments/' + inv.payment_id) : null;
}
/* Razorpay wants a "plan" object for each price. It is made once, the first time somebody chooses it. */
async function rzpPlan(env, plan) {
  const P = PLANS[plan], key = ['plan', keyMode(env), plan, P.paise].join(':');
  const row = await payDb(env, 'SELECT v FROM pay_meta WHERE k = ?1', key); if (row) return row.v;
  const made = await rzp(env, 'POST', '/plans', { period: P.renew, interval: 1, item: { name: 'Diet AI Plus, ' + (P.people > 1 ? 'family' : 'one person'), amount: P.paise, currency: CURRENCY }, notes: { product: 'dietai', plan } });
  await env.EVENTS.prepare('INSERT OR REPLACE INTO pay_meta (k, v) VALUES (?1, ?2)').bind(key, made.id).run();
  return made.id;
}

// ---------------------------------------------------------------- D1
async function logServer(env, event, meta) {
  if (!env.EVENTS) return;
  try {
    await env.EVENTS.prepare('INSERT INTO events (product, event, source, meta) VALUES (?1, ?2, ?3, ?4)')
      .bind('dietai', event, 'server', JSON.stringify(meta).slice(0, 500)).run();
  } catch (e) { /* logging must never block an unlock */ }
}
// The authoritative sale count: one 'payment_verified' row per Razorpay payment, written
// by the server after Razorpay confirms it — unlike 'premium_unlocked', which the browser sends.
// Payments made with test keys move no money, so they are logged as 'payment_verified_test'
// and can never be counted as a sale, in /funnel or in a hand-written query.
const saleEvent = (env) => (keyMode(env) === 'test' ? 'payment_verified_test' : 'payment_verified');
async function recordSale(env, p, via, plan) {
  if (!env.EVENTS) return;
  const event = saleEvent(env);
  try {
    const seen = await env.EVENTS.prepare('SELECT 1 FROM events WHERE event = ?2 AND meta LIKE ?1 LIMIT 1')
      .bind('%"' + p.id + '"%', event).first();
    if (seen) return;
  } catch (e) { /* if the lookup fails, record anyway */ }
  await logServer(env, event, {
    payment_id: p.id, order_id: p.order_id || null, amount: p.amount, plan: plan || null, method: p.method || null, via, mode: keyMode(env),
  });
}
/* a new renewal is one row; its later charges are in the Razorpay dashboard */
async function recordSub(env, s, paymentId, via) {
  if (!env.EVENTS) return;
  const event = keyMode(env) === 'test' ? 'renewal_started_test' : 'renewal_started';
  try {
    const seen = await env.EVENTS.prepare('SELECT 1 FROM events WHERE event = ?2 AND meta LIKE ?1 LIMIT 1').bind('%"' + s.id + '"%', event).first();
    if (seen) return;
  } catch (e) { /* record anyway */ }
  await logServer(env, event, { sub: s.id, payment_id: paymentId, plan: s.notes && s.notes.plan, free_days: s.status === 'authenticated', via, mode: keyMode(env) });
}

// ---------------------------------------------------------------- /pay/*
async function readBody(request) {
  try { const b = await request.json(); return b && typeof b === 'object' ? b : {}; } catch (e) { return {}; }
}

async function payOrder(request, env) {
  if (!plansOpen(env)) return json({ error: 'payments_not_configured' }, 503);
  const b = await readBody(request);
  const plan = String(b.plan || ''), P = Object.hasOwn(PLANS, plan) ? PLANS[plan] : null;
  if (!P) return json({ error: 'bad_request' }, 400);
  const notes = { product: 'dietai', plan }; // nothing about the person or their food goes to Razorpay
  const same = { key_id: env.RAZORPAY_KEY_ID, plan, amount: P.paise, currency: CURRENCY, mode: keyMode(env) };
  if (renews(env, plan)) {
    const free = P.trial && b.trial !== false ? P.trial : 0, start = secs() + free * 86400;
    const s = await rzp(env, 'POST', '/subscriptions', { plan_id: await rzpPlan(env, plan), total_count: P.renew === 'yearly' ? 10 : 120, quantity: 1, customer_notify: true, ...(free ? { start_at: start } : {}), notes });
    return json({ subscription_id: s.id, renews: P.renew, first_charge: free ? start : 0, ...same });
  }
  const order = await rzp(env, 'POST', '/orders', { amount: P.paise, currency: CURRENCY, receipt: 'dai_' + Date.now().toString(36) + '_' + randId(6), notes });
  return json({ order_id: order.id, ...same });
}

async function payVerify(request, env) {
  const b = await readBody(request);
  const orderId = String(b.order_id || ''), subId = String(b.subscription_id || ''), paymentId = String(b.payment_id || ''), sig = String(b.signature || '');
  if (!ID_RE.pay.test(paymentId) || !ID_RE.sig.test(sig) || !(subId ? ID_RE.sub.test(subId) : ID_RE.order.test(orderId))) return json({ error: 'bad_request' }, 400);
  // Razorpay signs order_id|payment_id (or payment_id|subscription_id) with our secret only when it went through.
  const want = await hmacHex(env.RAZORPAY_KEY_SECRET, subId ? paymentId + '|' + subId : orderId + '|' + paymentId);
  if (!safeEqual(want, sig)) return json({ error: 'bad_signature' }, 400);
  if (subId) {
    let s = await rzp(env, 'GET', '/subscriptions/' + subId);
    if (s.status === 'created') s = { ...s, status: 'authenticated', start_at: s.start_at || secs() + 86400 }; // signed, and Razorpay's own record is a moment behind
    const g = await grantSub(env, s); if (!g.ok) return json(g, g.error === 'not_found' ? 400 : 402);
    await recordSub(env, s, paymentId, 'checkout');
    return json(g);
  }
  let p = null, plan = null;
  try { p = await rzp(env, 'GET', '/payments/' + paymentId); } catch (e) { /* Razorpay unreachable: the signature alone proves payment, the page tries again */ }
  if (!p) return json({ error: 'razorpay_error' }, 502);
  if (p.order_id !== orderId) return json({ error: 'order_mismatch' }, 400);
  plan = await planOf(env, p); if (!plan) return json({ error: 'not_a_dietai_payment' }, 400);
  const s = await settle(env, p);
  if (!s.ok) return json({ error: 'not_paid', status: p.status }, 402);
  await recordSale(env, s.p, 'checkout', plan);
  return json(await grant(env, plan, s.p));
}

async function payStatus(request, env) {
  const b = await readBody(request);
  const orderId = String(b.order_id || '');
  if (ID_RE.sub.test(orderId)) {
    const s = await rzp(env, 'GET', '/subscriptions/' + orderId), g = await grantSub(env, s);
    if (b.look === true) return json({ paid: g.ok, captured: s.status === 'active', payment_id: orderId });
    if (g.ok) await recordSub(env, s, null, 'recovery');
    return json(g.ok ? { paid: true, ...g } : { paid: false, state: s.status === 'created' ? 'no_attempt' : 'failed', reason: null, description: null });
  }
  if (!ID_RE.order.test(orderId)) return json({ error: 'bad_request' }, 400);
  const order = await rzp(env, 'GET', '/orders/' + orderId);
  const list = await rzp(env, 'GET', '/orders/' + orderId + '/payments');
  const items = []; let plan = null;
  for (const p of (list && list.items) || []) { const x = await planOf(env, p, order); if (x) { plan = x; items.push(p); } }
  const good = items.find((p) => p.status === 'captured' || p.status === 'authorized');
  /* look: only tell whether this earlier try was charged as well. A held payment is left alone, so Razorpay gives it back */
  if (b.look === true) return json({ paid: Boolean(good), captured: Boolean(good && good.status === 'captured' && !isRefunded(good)), payment_id: good ? good.id : null });
  if (good && !isRefunded(good)) {
    const s = await settle(env, good);
    await recordSale(env, s.p, 'recovery', plan);
    return json({ paid: true, ...(await grant(env, plan, s.p)) });
  }
  const last = items.sort((x, y) => (y.created_at || 0) - (x.created_at || 0))[0];
  return json({
    paid: false,
    state: last ? last.status : 'no_attempt', // created = still waiting for the UPI app
    reason: (last && last.error_reason) || null,
    description: (last && last.error_description) || null,
  });
}

async function payRestore(request, env) {
  const b = await readBody(request);
  const id = String(b.payment_id || '').trim(), say = (g) => json(g, g.ok ? 200 : RESTORE_CODE[g.error] || 410);
  const gone = (e) => e instanceof RzpError && (e.status === 400 || e.status === 404);
  if (ID_RE.sub.test(id)) {
    let s, p; try { s = await rzp(env, 'GET', '/subscriptions/' + id); p = await paymentOfSub(env, id); } catch (e) { if (gone(e)) return json({ error: 'not_found' }, 404); throw e; }
    const g = await grantSub(env, s); if (!g.ok) return say(g);
    const no = p ? await whoseIs(env, p, b.who) : 'write_us'; return say(no ? { ok: false, error: no } : await anotherPhone(env, g));
  }
  if (!ID_RE.pay.test(id)) return json({ error: 'bad_request' }, 400);
  let p;
  try { p = await rzp(env, 'GET', '/payments/' + id); } catch (e) { if (gone(e)) return json({ error: 'not_found' }, 404); throw e; }
  if (p.invoice_id) { // one charge of a renewal: the receipt names the payment, the invoice names the subscription
    let s = null; try { const inv = await rzp(env, 'GET', '/invoices/' + p.invoice_id); if (inv.subscription_id) s = await rzp(env, 'GET', '/subscriptions/' + inv.subscription_id); } catch (e) { if (!gone(e)) throw e; }
    if (s) { const g = await grantSub(env, s); if (!g.ok) return say(g); const no = await whoseIs(env, p, b.who); return say(no ? { ok: false, error: no } : await anotherPhone(env, g)); }
  }
  if (isRefunded(p)) return json({ error: 'refunded' }, 410);
  const plan = await planOf(env, p); if (!plan) return json({ error: 'not_found' }, 404);
  const no = await whoseIs(env, p, b.who); if (no) return say({ ok: false, error: no });
  const s = await settle(env, p);
  if (!s.ok) return json({ error: 'not_paid', status: p.status }, 402);
  await recordSale(env, s.p, 'restore', plan); // first time we hear of a payment-page sale, it counts once
  return say(await anotherPhone(env, await grant(env, plan, s.p)));
}

/* Is this code ours, and does it still count? A renewed plan answers with a fresh code that runs to the new date. A refunded
   payment, or a code its owner has closed, opens nothing any more. If Razorpay can't be reached, a paid phone stays open. */
async function payCheck(request, env) {
  const b = await readBody(request);
  const t = await readToken(env, b.token), fresh = b.new_phone === true; // new_phone: a restore link was opened
  if (!t) return json({ ok: false });
  if (await closedHere(env, t)) return json({ ok: false, error: 'closed' });
  if (t.ref.startsWith('sub_')) { const g = await grantSub(env, await rzp(env, 'GET', '/subscriptions/' + t.ref)); return json(fresh ? await anotherPhone(env, g) : g); }
  if (t.until && t.until < secs()) return json({ ok: false, error: 'ended', plan: t.plan, until: t.until });
  try { if (isRefunded(await rzp(env, 'GET', '/payments/' + t.ref))) return json({ ok: false, error: 'refunded' }); } catch (e) { if (!(e instanceof RzpError)) throw e; }
  const g = { ok: true, plan: t.plan, until: t.until, payment_id: t.ref, token: t.fromOld ? await issueToken(env, t.ref, t.plan, t.until) : String(b.token) };
  return json(fresh ? await anotherPhone(env, g) : g);
}

/* A lost phone, or a link that went to the wrong person: this phone gets a new code, and every older one stops working. */
async function payReset(request, env) {
  const b = await readBody(request), t = await readToken(env, b.token);
  if (!t) return json({ error: 'bad_request' }, 400);
  if (await closedHere(env, t)) return json({ ok: false, error: 'closed' }, 409);
  let until = t.until, more = {};
  if (t.ref.startsWith('sub_')) { const g = await grantSub(env, await rzp(env, 'GET', '/subscriptions/' + t.ref)); if (!g.ok) return json(g, 410); until = g.until; more = { renews: g.renews, next: g.next }; }
  const at = Math.max(secs(), t.at + 1);
  await env.EVENTS.prepare('INSERT OR REPLACE INTO pay_meta (k, v) VALUES (?1, ?2)').bind('cut:' + t.ref, String(at)).run();
  await env.EVENTS.prepare('INSERT OR REPLACE INTO pay_use (id, n) VALUES (?1, 1)').bind(t.ref).run();
  return json({ ok: true, token: await issueToken(env, t.ref, t.plan, until, at), plan: t.plan, until, ...more });
}

/* Stop the renewal. Nothing already paid for is taken away. */
async function payCancel(request, env) {
  const b = await readBody(request);
  const t = await readToken(env, b.token);
  if (!t || !t.ref.startsWith('sub_')) return json({ error: 'bad_request' }, 400);
  if (await closedHere(env, t)) return json({ ok: false, error: 'closed' }, 409);
  let s = await rzp(env, 'GET', '/subscriptions/' + t.ref);
  if (/^(authenticated|active|pending)$/.test(s.status)) {
    const free = s.status === 'authenticated';
    s = await rzp(env, 'POST', '/subscriptions/' + t.ref + '/cancel', { cancel_at_cycle_end: !free }); // throws unless Razorpay takes it
    if (free && s.status !== 'cancelled') return json({ ok: false, error: 'not_stopped', status: s.status }, 502);
    // until the paid time is over Razorpay still calls it active, so the stop is remembered here
    await payDb(env, 'SELECT 1 FROM pay_meta WHERE k = ?1', 'stop:' + t.ref);
    await env.EVENTS.prepare('INSERT OR REPLACE INTO pay_meta (k, v) VALUES (?1, ?2)').bind('stop:' + t.ref, String(secs())).run();
    await logServer(env, 'renewal_stopped', { sub: t.ref, plan: t.plan, during: free ? 'free days' : 'paid' });
  }
  const g = await grantSub(env, s); return json({ ...g, ok: true, stopped: true, renews: false });
}

/* Once an hour: a refund and a subscription are two separate things at Razorpay, so a plan whose payment was given back in
   full is cancelled here, at once, and closes. Works the same however often it runs. The ₹5 account check that Razorpay
   returns by itself is not a refund of a plan. */
async function tidyRefunds(env) {
  const list = await rzp(env, 'GET', '/refunds?count=100&from=' + (secs() - 3 * 86400)), done = [];
  for (const x of (list && list.items) || []) {
    try {
      const p = await rzp(env, 'GET', '/payments/' + x.payment_id); if (!p.invoice_id || !isRefunded(p)) continue;
      const inv = await rzp(env, 'GET', '/invoices/' + p.invoice_id); if (!inv.subscription_id) continue;
      const s = await rzp(env, 'GET', '/subscriptions/' + inv.subscription_id), plan = s.notes && s.notes.product === 'dietai' && s.notes.plan;
      if (!plan || !Object.hasOwn(PLANS, plan) || p.amount !== PLANS[plan].paise) continue;
      if (/^(authenticated|active|pending|halted)$/.test(s.status)) await rzp(env, 'POST', '/subscriptions/' + s.id + '/cancel', { cancel_at_cycle_end: false });
      if (await payDb(env, 'SELECT v FROM pay_meta WHERE k = ?1', 'refunded:' + s.id)) continue;
      await env.EVENTS.prepare('INSERT OR REPLACE INTO pay_meta (k, v) VALUES (?1, ?2)').bind('refunded:' + s.id, String(secs())).run();
      await logServer(env, 'renewal_refunded', { sub: s.id, plan }); done.push(s.id);
    } catch (e) { /* one that fails is tried again in an hour, for three days */ }
  }
  return done;
}

/* A gift starts when it is opened, not when it is bought. The same link opens again on the same person's new phone,
   five times at most, and always ends on the same day. */
async function payGift(request, env) {
  const b = await readBody(request);
  const m = GIFT_RE.exec(String(b.code || ''));
  if (!m || !Object.hasOwn(PLANS, m[2]) || !safeEqual(await hmacHex(env.RAZORPAY_KEY_SECRET, 'dietai-gift|' + m[1] + '|' + m[2]), m[3])) return json({ error: 'not_found' }, 404);
  const p = await rzp(env, 'GET', '/payments/' + m[1]); if (isRefunded(p)) return json({ error: 'refunded' }, 410);
  let row = await payDb(env, 'SELECT start, opened FROM pay_gift WHERE id = ?1', m[1]);
  if (row && row.opened >= 5) return json({ error: 'already_opened' }, 409);
  if (!row) { row = { start: secs() }; await env.EVENTS.prepare('INSERT INTO pay_gift (id, plan, start, opened) VALUES (?1, ?2, ?3, 1)').bind(m[1], m[2], row.start).run(); }
  else await env.EVENTS.prepare('UPDATE pay_gift SET opened = opened + 1 WHERE id = ?1').bind(m[1]).run();
  const until = row.start + PLANS[m[2]].days * 86400;
  if (until < secs()) return json({ error: 'ended', until }, 410);
  return json({ ok: true, token: await issueToken(env, m[1], m[2], until), plan: m[2], until });
}

const PAY_ROUTES = { '/pay/order': payOrder, '/pay/verify': payVerify, '/pay/status': payStatus, '/pay/restore': payRestore, '/pay/check': payCheck, '/pay/cancel': payCancel, '/pay/reset': payReset, '/pay/gift': payGift };
const PAY_LIMITS = { '/pay/order': 20, '/pay/verify': 30, '/pay/status': 120, '/pay/restore': 15, '/pay/check': 60, '/pay/cancel': 10, '/pay/reset': 10, '/pay/gift': 15 };

// ---------------------------------------------------------------- /acct/*
// Optional accounts without a password, name, email or phone number. A person's phone makes a passkey
// (Face ID, fingerprint or screen lock) and locks their plan into a "box" with a key that travels inside
// the passkey itself. This server stores the passkey's public half and the locked box. It never receives
// the key, so neither the server nor anyone reading the database can see a plan or a food rule.
//   /acct/start   a one-time challenge
//   /acct/new     first time: store the public key and the box, answer with a session
//   /acct/in      another phone: check the passkey's signature, answer with the box and a session
//   /acct/load, /acct/save, /acct/delete   with a session
const ACCT_SQL = [
  'CREATE TABLE IF NOT EXISTS acct (id TEXT PRIMARY KEY, pk TEXT NOT NULL, alg INTEGER NOT NULL, box TEXT NOT NULL, rev INTEGER NOT NULL, made INTEGER NOT NULL, used INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS acct_once (c TEXT PRIMARY KEY, exp INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS acct_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
];
const BOX_RE = /^[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}$/, BOX_MAX = 16000, B64 = /^[A-Za-z0-9_-]+$/;
const SESSION_DAYS = 120;
const secs = () => Math.floor(Date.now() / 1000);
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function unb64u(s) {
  if (typeof s !== 'string' || !B64.test(s) || s.length > 4000) throw new BadInput('bad_request');
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
}
class BadInput extends Error {}
const sameBytes = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const sha256 = async (b) => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const secretFor = new WeakMap(); // per database, so a test or a preview never shares one
async function acctSecret(env) {
  if (secretFor.has(env.EVENTS)) return secretFor.get(env.EVENTS);
  for (const s of ACCT_SQL) await env.EVENTS.prepare(s).run();
  await env.EVENTS.prepare("INSERT OR IGNORE INTO acct_meta (k, v) VALUES ('secret', ?1)").bind(b64u(crypto.getRandomValues(new Uint8Array(32)))).run();
  const row = await env.EVENTS.prepare("SELECT v FROM acct_meta WHERE k = 'secret'").first();
  secretFor.set(env.EVENTS, row.v);
  return row.v;
}
async function makeSession(secret, id) {
  const exp = secs() + SESSION_DAYS * 86400;
  return 's1.' + id + '.' + exp + '.' + (await hmacHex(secret, 'dietai-acct|' + id + '|' + exp));
}
async function readSession(secret, t) {
  const m = /^s1\.([A-Za-z0-9_-]{8,700})\.(\d{9,11})\.([a-f0-9]{64})$/.exec(String(t || ''));
  if (!m || Number(m[2]) < secs()) return null;
  return safeEqual(await hmacHex(secret, 'dietai-acct|' + m[1] + '|' + m[2]), m[3]) ? m[1] : null;
}
// What the phone signed must be: the right ceremony, our own unused challenge, this very site, a verified person.
async function checkCeremony(env, b, type, origin) {
  const cdj = unb64u(b.cdj), ad = unb64u(b.ad);
  let c; try { c = JSON.parse(new TextDecoder().decode(cdj)); } catch (e) { throw new BadInput('bad_request'); }
  if (c.type !== type || c.origin !== origin || c.crossOrigin === true) throw new BadInput('wrong_site');
  const rp = await sha256(enc.encode(new URL(origin).hostname.replace(/^www\./, '')));
  if (ad.length < 37 || !sameBytes(ad.slice(0, 32), rp)) throw new BadInput('wrong_site');
  if ((ad[32] & 1) === 0 || (ad[32] & 4) === 0) throw new BadInput('not_verified');
  const used = await env.EVENTS.prepare('DELETE FROM acct_once WHERE c = ?1 AND exp > ?2 RETURNING c').bind(String(c.challenge || ''), secs()).first();
  if (!used) throw new BadInput('challenge_expired');
  return { cdj, ad };
}
const importPk = (pk, alg) => crypto.subtle.importKey('spki', pk, alg === -7 ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
// ECDSA signatures arrive as DER; WebCrypto wants the two numbers side by side, 32 bytes each.
function derToRaw(d) {
  const out = new Uint8Array(64); let i = d[1] & 0x80 ? 2 + (d[1] & 0x7f) : 2;
  for (let k = 0; k < 2; k++) {
    if (d[i] !== 2) throw new BadInput('bad_signature');
    let n = d[i + 1], from = i + 2; i = from + n;
    while (n > 32 && d[from] === 0) { from++; n--; }
    if (n > 32 || i > d.length) throw new BadInput('bad_signature');
    out.set(d.slice(from, from + n), 32 * k + 32 - n);
  }
  return out;
}
async function goodSignature(row, ad, cdj, sig) {
  const msg = new Uint8Array(ad.length + 32); msg.set(ad); msg.set(await sha256(cdj), ad.length);
  const key = await importPk(unb64u(row.pk), row.alg);
  return row.alg === -7 ? crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(sig), msg) : crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, msg);
}
const goodBox = (x) => typeof x === 'string' && x.length <= BOX_MAX && BOX_RE.test(x);
const ACCT = {
  async start(b, env) {
    const c = b64u(crypto.getRandomValues(new Uint8Array(32))), now = secs();
    await env.EVENTS.prepare('DELETE FROM acct_once WHERE exp < ?1').bind(now).run();
    await env.EVENTS.prepare('INSERT INTO acct_once (c, exp) VALUES (?1, ?2)').bind(c, now + 900).run();
    return json({ ok: true, challenge: c });
  },
  async new(b, env, secret, origin) {
    const alg = Number(b.alg), id = String(b.id || '');
    if (![-7, -257].includes(alg) || !B64.test(id) || id.length > 700 || !goodBox(b.box)) return json({ error: 'bad_request' }, 400);
    const { ad } = await checkCeremony(env, b, 'webauthn.create', origin);
    const len = ad[53] * 256 + ad[54]; // the new key's id, as the phone wrote it into what it signed off
    if ((ad[32] & 0x40) === 0 || !sameBytes(ad.slice(55, 55 + len), unb64u(id))) return json({ error: 'bad_request' }, 400);
    try { await importPk(unb64u(b.pk), alg); } catch (e) { return json({ error: 'bad_request' }, 400); }
    const row = await env.EVENTS.prepare('INSERT INTO acct (id, pk, alg, box, rev, made, used) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?5) ON CONFLICT (id) DO NOTHING RETURNING rev').bind(id, b.pk, alg, b.box, secs()).first();
    if (!row) return json({ error: 'exists' }, 409);
    return json({ ok: true, session: await makeSession(secret, id), rev: 1 });
  },
  async in(b, env, secret, origin) {
    const { cdj, ad } = await checkCeremony(env, b, 'webauthn.get', origin);
    const id = String(b.id || ''), row = B64.test(id) ? await env.EVENTS.prepare('SELECT pk, alg, box, rev FROM acct WHERE id = ?1').bind(id).first() : null;
    if (!row) return json({ error: 'no_account' }, 404);
    if (!(await goodSignature(row, ad, cdj, unb64u(b.sig)))) return json({ error: 'bad_signature' }, 400);
    await env.EVENTS.prepare('UPDATE acct SET used = ?1 WHERE id = ?2').bind(secs(), id).run();
    return json({ ok: true, session: await makeSession(secret, id), box: row.box, rev: row.rev });
  },
  async load(b, env, secret) {
    const id = await readSession(secret, b.session); if (!id) return json({ error: 'signed_out' }, 401);
    const row = await env.EVENTS.prepare('SELECT box, rev FROM acct WHERE id = ?1').bind(id).first();
    return row ? json({ ok: true, box: row.box, rev: row.rev, session: await makeSession(secret, id) }) : json({ error: 'no_account' }, 404);
  },
  // rev stops an old phone from writing over a newer one: it gets the newer box back, merges and tries again
  async save(b, env, secret) {
    const id = await readSession(secret, b.session); if (!id) return json({ error: 'signed_out' }, 401);
    if (!goodBox(b.box)) return json({ error: 'bad_request' }, 400);
    const done = await env.EVENTS.prepare('UPDATE acct SET box = ?1, rev = rev + 1, used = ?2 WHERE id = ?3 AND rev = ?4 RETURNING rev').bind(b.box, secs(), id, Number(b.rev) || 0).first();
    if (done) return json({ ok: true, rev: done.rev });
    const row = await env.EVENTS.prepare('SELECT box, rev FROM acct WHERE id = ?1').bind(id).first();
    return row ? json({ error: 'newer', box: row.box, rev: row.rev }, 409) : json({ error: 'no_account' }, 404);
  },
  async delete(b, env, secret) {
    const id = await readSession(secret, b.session); if (!id) return json({ error: 'signed_out' }, 401);
    await env.EVENTS.prepare('DELETE FROM acct WHERE id = ?1').bind(id).run();
    return json({ ok: true });
  },
};
const ACCT_LIMITS = { start: 40, new: 8, in: 30, load: 120, save: 200, delete: 10 };
async function acctRoute(name, request, env, origin) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!allowedOrigin(origin, env)) return json({ error: 'origin_not_allowed' }, 403);
  if (limited(request.headers.get('CF-Connecting-IP') || 'unknown', 'acct-' + name, ACCT_LIMITS[name])) return json({ error: 'too_many_requests' }, 429);
  try {
    return await ACCT[name](await readBody(request), env, await acctSecret(env), origin);
  } catch (e) {
    return e instanceof BadInput ? json({ error: e.message }, 400) : json({ error: 'server_error' }, 500);
  }
}

// ---------------------------------------------------------------- router
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const cors = corsFor(origin, env);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname === '/api/health') {
      let db = false;
      try { await env.EVENTS.prepare('SELECT 1').first(); db = true; } catch (e) {}
      return json({ status: db ? 'ok' : 'DEGRADED', d1Configured: db, payments: { configured: paymentsReady(env), open: plansOpen(env), mode: keyMode(env), renewals: paymentsReady(env) && env.RENEWALS === 'on', seller: sellerOf(env) }, accounts: db }, 200, cors);
    }

    if (url.pathname === '/e' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400, cors); }
      const product = String(body.product || '').slice(0, 40);
      const event = String(body.event || '').slice(0, 40);
      const source = String(body.source || '').slice(0, 120) || null;
      const meta = body.meta ? JSON.stringify(body.meta).slice(0, 500) : null;
      if (!product || !ALLOWED_EVENTS.includes(event)) return json({ error: 'bad event' }, 400, cors);
      try {
        await env.EVENTS.prepare('INSERT INTO events (product, event, source, meta) VALUES (?1, ?2, ?3, ?4)')
          .bind(product, event, source, meta).run();
      } catch (e) {
        return json({ error: 'db write failed: ' + e.message }, 500, cors);
      }
      return json({ ok: true }, 200, cors);
    }

    const acct = /^\/acct\/([a-z]+)$/.exec(url.pathname);
    if (acct && Object.hasOwn(ACCT, acct[1])) {
      const res = await acctRoute(acct[1], request, env, origin);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    }

    const route = PAY_ROUTES[url.pathname];
    if (route) {
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);
      if (!paymentsReady(env)) return json({ error: 'payments_not_configured' }, 503, cors);
      if (!allowedOrigin(origin, env)) return json({ error: 'origin_not_allowed' }, 403, cors);
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      if (limited(ip, url.pathname, PAY_LIMITS[url.pathname])) return json({ error: 'too_many_requests' }, 429, cors);
      try {
        const res = await route(request, env);
        for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
        return res;
      } catch (e) {
        const status = e instanceof RzpError ? 502 : 500;
        return json({ error: e instanceof RzpError ? 'razorpay_error' : 'server_error', detail: String(e.message || '').slice(0, 160) }, status, cors);
      }
    }

    if (url.pathname === '/funnel') {
      const key = url.searchParams.get('key');
      if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return json({ error: 'unauthorized (set ADMIN_KEY secret)' }, 401);
      const days = Math.min(parseInt(url.searchParams.get('days') || '7', 10) || 7, 90);
      const { results } = await env.EVENTS.prepare(
        "SELECT product, event, COUNT(*) AS n, COUNT(DISTINCT source) AS sources FROM events WHERE ts >= datetime('now', ?1) GROUP BY product, event ORDER BY product, n DESC"
      ).bind('-' + days + ' days').all();
      return json({ days, funnel: results });
    }

    return json({ error: 'not found' }, 404);
  },
  /* Cloudflare → Triggers → Cron, once an hour */
  async scheduled(event, env, ctx) { if (paymentsReady(env)) ctx.waitUntil(tidyRefunds(env)); },
};
