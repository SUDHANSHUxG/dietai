#!/usr/bin/env node
/* Diet AI — end-to-end checks. Not part of the site; nothing here is loaded by it.

   Run from the repo root against a local static server:
       npx http-server -p 8099 -s .   &
       node tools/check.js
   Needs Playwright with Chromium (preinstalled in Claude Code cloud sessions).

   What runs for real: the site, and the Worker's own code (worker/index.js), called in
   this process for every request the page makes to dietai-events. What is faked:
   Razorpay's servers and its checkout window (tools/fake-razorpay.js), which sign
   payments exactly as Razorpay documents: HMAC-SHA256 of "order_id|payment_id" (for a
   subscription "payment_id|subscription_id") with a key secret generated fresh for this run. Nothing can reach the live Worker, the live
   funnel data or a real payment. Exits non-zero if any check fails. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const { createFakeRazorpay, createFakeD1, CHECKOUT_JS, rid } = require('./fake-razorpay');

const BASE = process.env.BASE || 'http://localhost:8099';
const WORKER = 'https://dietai-events.sudhanshuxg.workers.dev';
const ROOT = path.join(__dirname, '..');
const LISTED = JSON.parse(fs.readFileSync(path.join(__dirname, 'guides.json'), 'utf8')), GUIDES = LISTED.map((g) => g.slug), HINDI = LISTED.map((g) => g.hs).filter(Boolean);
/* pages that were already in Google before v3: their addresses must never disappear */
const OLD_PAGES = ['indian-diet-plan-for-weight-loss', 'north-indian-diet-plan', 'south-indian-diet-plan', 'east-indian-diet-plan', 'west-indian-diet-plan', 'central-indian-diet-plan',
  'north-east-indian-diet-plan', '1200-calorie-indian-diet-plan', '1500-calorie-indian-diet-plan', '1800-calorie-indian-diet-plan', '2000-calorie-indian-diet-plan', 'vegetarian-indian-diet-plan', 'indian-diet-plan-for-weight-gain'];
const TOKEN_RE = /^v1\.pay_[A-Za-z0-9]{6,40}\.\d{9,11}\.[a-f0-9]{64}$/;       // the ₹99 pack sold until December 2026
const PLUS_RE = /^v2\.(pay|sub)_[A-Za-z0-9]{6,40}\.[a-z0-9_]{2,14}\.\d{1,11}\.\d{9,11}\.[a-f0-9]{64}$/;
const PLANS = require('./src/plans.js'), DAYS = 86400;

let failed = 0;
const ok = (cond, label, detail) => {
  console.log((cond ? '  PASS ' : '  FAIL ') + label + (detail !== undefined ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* A crash inside one section is reported as a failure and the run carries on. */
async function section(title, fn) {
    if (process.env.ONLY && !new RegExp(process.env.ONLY, 'i').test(title)) return; // ONLY='family|plate' runs those sections alone
  console.log('\n' + title);
  try { await fn(); } catch (e) { ok(false, 'section crashed', String(e && e.message || e).split('\n')[0].slice(0, 160)); }
}

(async () => {
  const worker = (await import(pathToFileURL(path.join(__dirname, '..', 'worker', 'index.js')).href)).default;
  const KEY_ID = 'rzp_test_' + crypto.randomBytes(7).toString('hex');
  const KEY_SECRET = crypto.randomBytes(24).toString('base64url');
  const rz = createFakeRazorpay({ keyId: KEY_ID, keySecret: KEY_SECRET });
  rz.install();
  const db = createFakeD1();
  const ENV = { EVENTS: db, ADMIN_KEY: 'local-admin', RAZORPAY_KEY_ID: KEY_ID, RAZORPAY_KEY_SECRET: KEY_SECRET, SELLER_NAME: 'Test Seller Pvt Ltd', SELLER_CONTACT: 'help@example.com', PLANS_OPEN: 'test' };
  const WHO = '98765 43210'; // the number the pretend buyer typed at Razorpay
  const ENV_OFF = { EVENTS: db, ADMIN_KEY: 'local-admin' };
  let workerEnv = ENV;
  const call = async (pathname, body, o = {}) => {
    const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': o.ip || '10.9.9.9' };
    if (o.origin !== null) headers.Origin = o.origin || 'http://localhost:8099';
    const method = o.method || 'POST';
    const res = await worker.fetch(new Request(WORKER + pathname, { method, headers, body: method === 'POST' ? JSON.stringify(body || {}) : undefined }), o.env || ENV);
    const text = await res.text();
    let data = null; try { data = JSON.parse(text); } catch (e) {}
    return { status: res.status, data, text, headers: res.headers };
  };
  // This suite runs on test keys, so its sales are logged as payment_verified_test.
  const paidRows = (pid, ev = 'payment_verified_test') => db.rows.filter((r) => r.event === ev && String(r.meta).includes(pid));

  // ================================================================ Worker
  console.log('\nWorker: health and switches');
  let r = await call('/api/health', null, { method: 'GET' });
  ok(r.status === 200 && r.data.payments.configured === true && r.data.payments.mode === 'test', 'health reports payments on, test mode', JSON.stringify(r.data.payments));
  ok(!r.text.includes(KEY_SECRET), 'health never contains the key secret');
  r = await call('/api/health', null, { method: 'GET', env: ENV_OFF });
  ok(r.data.payments.configured === false && r.data.payments.mode === 'off', 'health reports payments off when keys are missing');
  r = await call('/pay/order', { plan: 'me_y' }, { env: ENV_OFF });
  ok(r.status === 503 && r.data.error === 'payments_not_configured', 'pay endpoints answer 503 until the keys are set');
  const part = []; for (const miss of ['PLANS_OPEN', 'SELLER_NAME', 'SELLER_CONTACT']) { const e = Object.assign({}, ENV); delete e[miss]; const h = (await call('/api/health', null, { method: 'GET', env: e })).data.payments, o = await call('/pay/order', { plan: 'me_y' }, { env: e, ip: '10.8.8.' + part.length }); part.push(h.open === false && o.status === 503); }
  r = await call('/api/health', null, { method: 'GET' });
  ok(part.every(Boolean) && r.data.payments.open === 'test' && r.data.payments.seller.name === 'Test Seller Pvt Ltd', 'keys alone do not open the plans: the switch, the seller\'s name and a contact are needed too, and no order is made before');
  const sw = []; for (const [id, open] of [[KEY_ID, 'yes'], ['rzp_live_x', 'test'], ['rzp_live_x', 'yes']]) sw.push((await call('/api/health', null, { method: 'GET', env: Object.assign({}, ENV, { RAZORPAY_KEY_ID: id, PLANS_OPEN: open }) })).data.payments.open);
  ok(sw.join() === 'false,false,true', 'for the public the plans open on live keys only; test keys open them only for the rehearsal', sw.join());
  r = await call('/pay/order', null, { method: 'GET' });
  ok(r.status === 405, 'GET on a pay endpoint is refused');

  console.log('\nWorker: prices are set by the server, never the page');
  const ENV_ON = Object.assign({}, ENV, { RENEWALS: 'on' }), nowS = () => Math.floor(Date.now() / 1000);
  let ipP = 0; const buyer = () => '10.7.' + (ipP >> 8) + '.' + (++ipP & 255);
  /* order, pay as a customer would, confirm: what the page does */
  const buy = async (plan, o = {}) => { const ip = buyer(), q = (await call('/pay/order', { plan }, Object.assign({ ip }, o))).data, id = q.subscription_id || q.order_id, pd = rz.pay(id, 'success'); return { id, q, pd, r: await call('/pay/verify', { order_id: q.order_id, subscription_id: q.subscription_id, payment_id: pd.payment_id, signature: pd.signature }, Object.assign({ ip }, o)) }; };
  const wrong = [];
  for (const k of Object.keys(PLANS)) { const x = await call('/pay/order', { plan: k, amount: 1 }, { ip: buyer() }), c = rz.calls.filter((y) => y.path === '/orders').pop().body; if (x.status !== 200 || x.data.amount !== PLANS[k].r * 100 || c.amount !== PLANS[k].r * 100 || c.currency !== 'INR' || c.notes.plan !== k || c.notes.product !== 'dietai' || Object.keys(c.notes).length !== 2 || c.receipt.length > 40) wrong.push(k); }
  ok(wrong.length === 0 && Object.keys(PLANS).length === 10, 'all ten plans: Razorpay is asked for exactly the price in the page\'s own table, even though the page sent amount=1', wrong.join() || Object.keys(PLANS).map((k) => k + ' ' + PLANS[k].r).join(', '));
  const noPlan = []; for (const pl of [undefined, '', 'me_x', 'constructor', '__proto__', 'old']) if ((await call('/pay/order', { plan: pl }, { ip: buyer() })).status !== 400) noPlan.push(pl);
  ok(noPlan.length === 0, 'an unknown plan is refused');
  r = await call('/pay/order', { plan: 'me_y' });
  ok(r.data.key_id === KEY_ID && !r.text.includes(KEY_SECRET), 'response carries the public key id, never the secret');

  console.log('\nWorker: verifying a payment');
  const order1 = r.data.order_id;
  const p1 = rz.pay(order1, 'success');
  r = await call('/pay/verify', { order_id: order1, payment_id: p1.payment_id, signature: p1.signature });
  ok(r.status === 200 && PLUS_RE.test(r.data.token || '') && r.data.plan === 'me_y' && Math.abs(r.data.until - nowS() - 365 * DAYS) < 60, 'genuine Razorpay signature → an unlock that runs a year', (r.data.token || '').slice(0, 40) + '…');
  const token1 = r.data.token;
  ok(paidRows(p1.payment_id).length === 1 && JSON.parse(paidRows(p1.payment_id)[0].meta).plan === 'me_y', 'server records the sale with its plan (test keys → payment_verified_test, never a real sale)');
  r = await call('/pay/verify', { order_id: order1, payment_id: p1.payment_id, signature: p1.signature });
  ok(r.status === 200 && paidRows(p1.payment_id).length === 1, 'repeat confirmation does not double-count the sale');
  const bad = (p1.signature[0] === 'a' ? 'b' : 'a') + p1.signature.slice(1);
  r = await call('/pay/verify', { order_id: order1, payment_id: p1.payment_id, signature: bad });
  ok(r.status === 400 && r.data.error === 'bad_signature' && !r.data.token, 'one altered character in the signature → rejected, no token');
  const forged = crypto.createHmac('sha256', 'not-the-secret').update(order1 + '|' + p1.payment_id).digest('hex');
  r = await call('/pay/verify', { order_id: order1, payment_id: p1.payment_id, signature: forged });
  ok(r.status === 400 && !r.data.token, 'signature made with a guessed secret → rejected');
  const orderX = (await call('/pay/order', { plan: 'home_ever' })).data.order_id;
  r = await call('/pay/verify', { order_id: orderX, payment_id: p1.payment_id, signature: rz.sign(orderX, p1.payment_id) });
  ok(r.status === 400 && r.data.error === 'order_mismatch', 'a real payment cannot be replayed against another order', r.data.error);
  r = await call('/pay/verify', { order_id: 'order_x', payment_id: 'pay_<x>', signature: 'zz' });
  ok(r.status === 400 && r.data.error === 'bad_request', 'malformed IDs rejected before any work');
  const orderA = (await call('/pay/order', { plan: 'me_m' })).data.order_id;
  const pA = rz.pay(orderA, 'authorized');
  r = await call('/pay/verify', { order_id: orderA, payment_id: pA.payment_id, signature: pA.signature });
  ok(r.status === 200 && r.data.plan === 'me_m' && Math.abs(r.data.until - nowS() - 30 * DAYS) < 60 && rz.payments.get(pA.payment_id).status === 'captured' && rz.calls.some((c) => c.path === '/payments/' + pA.payment_id + '/capture'),
    'authorized (held) payment is captured so Razorpay does not auto-refund it; a month buys a month');
  r = (await buy('home_ever')).r;
  ok(r.data.plan === 'home_ever' && r.data.until === 0, '"for good" has no end date');

  console.log('\nWorker: order status — for when the UPI app took over the phone');
  const orderP = (await call('/pay/order', { plan: 'home_y' })).data.order_id;
  r = await call('/pay/status', { order_id: orderP });
  ok(r.data.paid === false && r.data.state === 'no_attempt', 'unpaid order: no_attempt');
  const pP = rz.pay(orderP, 'pending');
  r = await call('/pay/status', { order_id: orderP });
  ok(r.data.paid === false && r.data.state === 'created', 'UPI request out, not approved: created (keep waiting)');
  rz.payments.get(pP.payment_id).status = 'captured';
  r = await call('/pay/status', { order_id: orderP });
  ok(r.data.paid === true && r.data.plan === 'home_y' && PLUS_RE.test(r.data.token || '') && paidRows(pP.payment_id).length === 1, 'approved → paid, token issued, sale recorded once');
  const orderF = (await call('/pay/order', { plan: 'me_y' }, { ip: buyer() })).data.order_id;
  rz.pay(orderF, 'fail');
  r = await call('/pay/status', { order_id: orderF });
  ok(r.data.paid === false && r.data.state === 'failed' && r.data.reason === 'payment_timed_out', 'failed UPI payment reported with its reason', r.data.reason);

  console.log('\nWorker: restore from a payment ID');
  const pagePay = rz.addPayment({ notes: { email: 'buyer@example.com', phone: '+910000000000' } }); // old payment page: no product note
  r = await call('/pay/restore', { who: WHO, payment_id: pagePay.id });
  ok(r.status === 200 && TOKEN_RE.test(r.data.token || '') && r.data.plan === 'old' && r.data.until === 0, 'a ₹99 payment from the old Razorpay payment page restores, for good');
  const tokenOld = r.data.token;
  r = await call('/pay/restore', { who: WHO, payment_id: p1.payment_id });
  ok(r.status === 200 && r.data.plan === 'me_y' && r.data.until === rz.payments.get(p1.payment_id).created_at + 365 * DAYS, 'a plan restores with its own end date, not a new one');
  const lastMonth = rz.addPayment({ amount: 14900, order_id: orderA, created_at: nowS() - 31 * DAYS });
  r = await call('/pay/restore', { who: WHO, payment_id: lastMonth.id });
  ok(r.status === 410 && r.data.error === 'ended' && !r.data.token, 'a month bought 31 days ago is over, and says so');
  const cf = rz.addPayment({ amount: 49900, notes: { product: 'claimfight' } });
  r = await call('/pay/restore', { who: WHO, payment_id: cf.id });
  ok(r.status === 404, 'a ClaimFight (₹499) payment does not unlock Diet AI');
  const otherProduct = rz.addPayment({ notes: { product: 'claimfight' } }); // ₹99, but tagged for another product
  r = await call('/pay/restore', { who: WHO, payment_id: otherProduct.id });
  ok(r.status === 404, 'a ₹99 payment tagged for another product does not unlock Diet AI');
  const cheap = rz.addPayment({ amount: 100, notes: { product: 'dietai' } }); // checkout opened with the public key and a made-up ₹1
  r = await call('/pay/restore', { who: WHO, payment_id: cheap.id });
  ok(r.status === 404, 'a ₹1 payment that claims to be Diet AI does not unlock');
  const claims = [rz.addPayment({ amount: 14900, notes: { product: 'dietai', plan: 'home_ever' } }), rz.addPayment({ amount: 249900, notes: { product: 'dietai', plan: 'home_ever' } })], cl = []; for (const x of claims) cl.push((await call('/pay/restore', { who: WHO, payment_id: x.id })).status);
  const oM = (await call('/pay/order', { plan: 'me_m' }, { ip: buyer() })).data.order_id, half = rz.addPayment({ order_id: oM, amount: 100 }); cl.push((await call('/pay/restore', { who: WHO, payment_id: half.id })).status);
  ok(cl.every((x) => x === 404), 'the plan is read from the order the server made, never from what the browser wrote on the payment', cl.join());
  const refunded = rz.addPayment({ amount_refunded: 9900, refund_status: 'full' });
  r = await call('/pay/restore', { who: WHO, payment_id: refunded.id });
  ok(r.status === 410 && r.data.error === 'refunded', 'refunded payment does not unlock');
  const failedPay = rz.addPayment({ status: 'failed', captured: false });
  r = await call('/pay/restore', { who: WHO, payment_id: failedPay.id });
  ok(r.status === 402 && r.data.error === 'not_paid', 'failed payment does not unlock');
  r = await call('/pay/restore', { who: WHO, payment_id: rid('pay') });
  ok(r.status === 404, 'unknown payment ID → not found');

  const shared = await buy('me_ever'), famly = await buy('home_ever'); let one = 0, six = 0;
  for (let i = 0; i < 40; i++) { const x = await call('/pay/check', { token: shared.r.data.token, new_phone: true }, { ip: buyer() }); if (x.data.ok) one++; const y = await call('/pay/restore', { who: WHO, payment_id: famly.pd.payment_id }, { ip: buyer() }); if (y.status === 200) six++; }
  ok(one === 10 && six === 30 && (await call('/pay/check', { token: shared.r.data.token })).data.ok, 'a link or payment ID posted for the whole world opens 10 phones (30 for a family) and then no more; phones already open stay open', one + ' and ' + six);

  console.log('\nWorker: plans that renew (Razorpay Subscriptions), once they are switched on');
  r = await call('/api/health', null, { method: 'GET', env: ENV_ON });
  ok(r.data.payments.renewals === true && (await call('/api/health', null, { method: 'GET' })).data.payments.renewals === false, 'health tells the page whether renewals are on');
  const nPlans = rz.plans.size, yr = await buy('me_y', { env: ENV_ON }), sub1 = rz.subs.get(yr.id);
  ok(/^sub_/.test(yr.id) && !yr.q.order_id && Math.abs(sub1.start_at - nowS() - 7 * DAYS) < 60 && sub1.customer_notify === true && rz.plans.get(sub1.plan_id).period === 'yearly' && rz.plans.get(sub1.plan_id).item.amount === 79900, 'a yearly plan becomes a subscription with seven free days, and Razorpay tells the customer before each charge');
  ok(yr.r.data.ok && yr.r.data.renews === true && yr.r.data.next === sub1.start_at && Math.abs(yr.r.data.until - sub1.start_at) <= 2 * DAYS && rz.payments.get(yr.pd.payment_id).amount === 500, 'open at once; only the ₹5 check was taken, and the first real payment is dated', new Date(yr.r.data.next * 1000).toISOString().slice(0, 10));
  await buy('me_y', { env: ENV_ON }); ok(rz.plans.size === nPlans + 1, 'the price is set up at Razorpay once, then reused');
  r = await call('/pay/verify', { subscription_id: yr.id, payment_id: yr.pd.payment_id, signature: rz.sign(yr.id, yr.pd.payment_id) }); ok(r.status === 400 && r.data.error === 'bad_signature', 'a subscription signed the wrong way round is refused');
  const subPay = rz.charge(yr.id, nowS()); r = await call('/pay/check', { token: yr.r.data.token }, { env: ENV_ON });
  ok(r.data.ok && r.data.until > nowS() + 364 * DAYS && PLUS_RE.test(r.data.token) && r.data.renews === true, 'after the first charge the same unlock comes back a year longer');
  r = await call('/pay/restore', { who: WHO, payment_id: subPay.id }); ok(r.status === 200 && r.data.plan === 'me_y' && r.data.token.includes(yr.id), 'the payment ID on a renewal receipt restores the plan on a new phone');
  r = await call('/pay/cancel', { token: yr.r.data.token }, { env: ENV_ON });
  ok(r.data.ok && r.data.renews === false && sub1.cancelAtEnd === true && r.data.until === sub1.current_end, 'stopping: no further charge, and the paid year stays open to its last day');
  r = await call('/pay/check', { token: yr.r.data.token }, { env: ENV_ON }); ok(r.data.ok && r.data.renews === false && r.data.next === null, 'every phone then sees that it no longer renews');
  sub1.status = 'cancelled'; sub1.current_end = nowS() - 60; r = await call('/pay/check', { token: yr.r.data.token }, { env: ENV_ON }); ok(!r.data.ok && r.data.error === 'ended', 'and when the year is over it closes');
  const tr = await buy('home_y', { env: ENV_ON }); r = await call('/pay/cancel', { token: tr.r.data.token }, { env: ENV_ON });
  ok(r.data.ok && rz.subs.get(tr.id).status === 'cancelled' && r.data.until === rz.subs.get(tr.id).start_at && r.data.renews === false, 'stopped during the free days: nothing is ever charged, and the free days are kept');
  const mo = await buy('me_m', { env: ENV_ON }), sm = rz.subs.get(mo.id); ok(mo.q.first_charge === 0 && !sm.start_at && rz.payments.get(mo.pd.payment_id).amount === 14900 && mo.r.data.until === sm.current_end + 2 * DAYS, 'monthly is charged today, and a renewal that comes two days late locks nobody out');
  sm.status = 'halted'; r = await call('/pay/check', { token: mo.r.data.token }, { env: ENV_ON }); ok(r.data.ok && r.data.renews === false, 'a month whose renewal failed for good still runs to its end');
  const once = await buy('me_30', { env: ENV_ON }); ok(/^order_/.test(once.id) && Math.abs(once.r.data.until - nowS() - 30 * DAYS) < 60, 'somebody who wants to pay just once still can');
  r = await call('/pay/cancel', { token: token1 }); ok(r.status === 400, 'a plan paid once has nothing to stop');

  const fresh2 = await buy('me_m', { env: ENV_ON }), fp = rz.payments.get(fresh2.pd.payment_id); rz.refund(fp.id);
  ok(rz.subs.get(fresh2.id).status === 'active', 'at Razorpay a refund alone leaves the renewal running');
  const wait = []; await worker.scheduled({}, ENV_ON, { waitUntil: (p) => wait.push(p) }); await Promise.all(wait); const cancels = () => rz.calls.filter((c) => c.path === '/subscriptions/' + fresh2.id + '/cancel').length, n1 = cancels();
  ok(rz.subs.get(fresh2.id).status === 'cancelled' && (await call('/pay/check', { token: fresh2.r.data.token }, { env: ENV_ON, ip: buyer() })).data.error === 'refunded', 'the hourly run cancels it at once, so nothing renews after a refund, and Plus closes');
  const again = []; await worker.scheduled({}, ENV_ON, { waitUntil: (p) => again.push(p) }); await worker.scheduled({}, ENV_ON, { waitUntil: (p) => again.push(p) }); await Promise.all(again);
  ok(cancels() === n1 && db.rows.filter((x) => x.event === 'renewal_refunded' && String(x.meta).includes(fresh2.id)).length === 1, 'running it again and again changes nothing more');
  const trial2 = await buy('me_y', { env: ENV_ON }), w3 = []; await worker.scheduled({}, ENV_ON, { waitUntil: (p) => w3.push(p) }); await Promise.all(w3);
  ok(rz.subs.get(trial2.id).status === 'authenticated', 'the small account check that Razorpay gives back by itself does not cancel anybody');
  const one1 = await buy('me_y'), ck = async () => (await call('/pay/check', { token: one1.r.data.token }, { ip: buyer() })).data; const before1 = await ck(); rz.refund(one1.pd.payment_id); const after1 = await ck();
  ok(before1.ok === true && after1.ok === false && after1.error === 'refunded', 'a plan paid once closes at the next weekly check after a refund');

  console.log('\nWorker: whose payment is it');
  const mine1 = await buy('me_ever'), ask = async (who, ip) => { const x = await call('/pay/restore', { payment_id: mine1.pd.payment_id, who }, { ip: ip || buyer() }); return x.status + ' ' + (x.data.error || 'open'); };
  ok(await ask(undefined) === '403 not_yours' && await ask('9999999999') === '403 not_yours' && await ask('someone@else.in') === '403 not_yours', 'a payment ID without the phone number or email that paid opens nothing');
  ok(await ask('+91 98765-43210') === '200 open' && await ask('BUYER@example.com') === '200 open', 'with either of them it opens, however it is typed');
  const tries = []; for (let i = 0; i < 9; i++) tries.push(await ask('90000000' + (10 + i))); ok(tries.filter((x) => x === '429 too_many_requests').length >= 1 && await ask('+919876543210') === '429 too_many_requests', 'after eight wrong tries on one payment, from any number of addresses, it is shut for the day', tries.slice(-2).join(', '));
  const bare = rz.addPayment({ email: null, contact: null }); r = await call('/pay/restore', { payment_id: bare.id, who: '9876543210' }, { ip: buyer() }); ok(r.status === 403 && r.data.error === 'write_us', 'a payment without a phone number or email is not opened by guesswork');
  ok(!db.sqlite.prepare("SELECT group_concat(id || ' ' || n) AS a FROM pay_use").get().a.includes('98765') && !JSON.stringify(db.rows).includes('98765'), 'the number that was typed is stored nowhere');
  const keep1 = await buy('home_ever'), link1 = keep1.r.data.token, chk = async (t, o) => (await call('/pay/check', Object.assign({ token: t }, o), { ip: buyer() })).data; await chk(link1, { new_phone: true });
  r = await call('/pay/reset', { token: link1 }, { ip: buyer() }); const nw = r.data.token;
  ok(r.data.ok && nw !== link1 && (await chk(link1)).error === 'closed' && (await chk(link1, { new_phone: true })).error === 'closed' && (await chk(nw)).ok, '"close it on every other phone": the old code and every link sent before stop working, this phone stays open');
  ok((await call('/pay/reset', { token: link1 }, { ip: buyer() })).status === 409, 'and the old code cannot be used to do it back');
  const two1 = (await call('/pay/order', { plan: 'me_y' }, { ip: buyer() })).data.order_id, held = rz.pay(two1, 'authorized'); r = await call('/pay/status', { order_id: two1, look: true }, { ip: buyer() });
  ok(r.data.paid && !r.data.captured && rz.payments.get(held.payment_id).status === 'authorized' && !r.data.token, 'looking at an earlier try does not take a payment that is only held, so Razorpay gives it back');

  console.log('\nWorker: gifts');
  const gf = await buy('gift_home'), code = gf.r.data.gift;
  ok(/^g1\.pay_/.test(code || '') && !gf.r.data.token, 'buying a gift gives a code to pass on, and does not open Plus for the buyer');
  r = await call('/pay/gift', { code: code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a') }); ok(r.status === 404, 'an edited code opens nothing');
  r = await call('/pay/gift', { code: code.replace('gift_home', 'gift_me') }); ok(r.status === 404, 'nor does a code changed to another gift');
  r = await call('/pay/gift', { code }); const gUntil = r.data.until;
  ok(r.data.ok && r.data.plan === 'gift_home' && Math.abs(gUntil - nowS() - 365 * DAYS) < 60 && PLUS_RE.test(r.data.token), 'the year starts on the day it is opened');
  let opens = 1; for (let i = 0; i < 8; i++) { const x = await call('/pay/gift', { code }, { ip: buyer() }); if (x.data.ok && x.data.until === gUntil) opens++; else break; }
  ok(opens === 5, 'the link opens again on the same person\'s other phones, five times in all, always to the same day', opens + ' times');
  r = await call('/pay/restore', { who: WHO, payment_id: gf.pd.payment_id }); ok(r.data.gift === code, 'a buyer who lost the link gets it back from the payment ID');
  Object.assign(rz.payments.get(gf.pd.payment_id), { amount_refunded: 129900, refund_status: 'full' }); r = await call('/pay/gift', { code }, { ip: buyer() }); ok(r.status === 410, 'a refunded gift no longer opens');

  console.log('\nWorker: unlock tokens');
  r = await call('/pay/check', { token: token1 });
  ok(r.data.ok === true && r.data.payment_id === p1.payment_id && r.data.plan === 'me_y', 'issued token checks out');
  ok((await call('/pay/check', { token: tokenOld })).data.plan === 'old', 'so does one from the ₹99 pack');
  const parts = token1.split('.'), edits = [[3, String(Number(parts[3]) + 9e6)], [2, 'home_y'], [1, rid('pay')], [4, String(Number(parts[4]) + 1)]], through = [];
  for (const [n, v] of edits) { const t = parts.slice(); t[n] = v; if ((await call('/pay/check', { token: t.join('.') })).data.ok !== false) through.push(n); }
  ok(through.length === 0, 'a token with a later end date, a bigger plan, another payment or another issue time fails');
  const oldParts = tokenOld.split('.'); r = await call('/pay/check', { token: [oldParts[0], rid('pay'), oldParts[2], oldParts[3]].join('.') });
  ok(r.data.ok === false, 'an old token moved to another payment ID fails');
  r = await call('/pay/check', { token: token1 }, { env: Object.assign({}, ENV, { RAZORPAY_KEY_SECRET: 'rotated' }) });
  ok(r.data.ok === false, 'tokens die with a rotated Razorpay secret');
  r = await call('/pay/check', { token: token1 }, { env: Object.assign({}, ENV, { RAZORPAY_KEY_SECRET: 'rotated', RAZORPAY_OLD_SECRET: KEY_SECRET }) });
  ok(r.data.ok === true && r.data.token !== token1 && PLUS_RE.test(r.data.token), 'unless the old secret is kept for a while: then each phone gets a new code by itself');

  console.log('\nWorker: who may call it');
  const LIVE = Object.assign({}, ENV, { RAZORPAY_KEY_ID: 'rzp_live_' + KEY_ID.slice(9), PLANS_OPEN: 'yes' }); rz.alsoKey(LIVE.RAZORPAY_KEY_ID);
  r = await call('/pay/check', { token: token1 }, { env: LIVE, origin: 'http://localhost:8099' });
  ok(r.status === 403 && r.data.error === 'origin_not_allowed', 'live keys: a page that is not dietai.in is refused');
  r = await call('/pay/check', { token: token1 }, { env: LIVE, origin: null });
  ok(r.status === 403, 'live keys: a request with no Origin (script, bot) is refused');
  r = await call('/pay/check', { token: token1 }, { env: LIVE, origin: 'https://dietai.in' });
  ok(r.status === 200 && r.headers.get('Access-Control-Allow-Origin') === 'https://dietai.in', 'live keys: dietai.in allowed, CORS header set');
  ok(!db.rows.some((x) => x.event === 'payment_verified'), 'no test-key payment was ever logged as a real sale');
  const oL = (await call('/pay/order', { plan: 'me_y' }, { ip: buyer() })).data.order_id;
  const pL = rz.pay(oL, 'success');
  r = await call('/pay/verify', { order_id: oL, payment_id: pL.payment_id, signature: pL.signature }, { env: LIVE, origin: 'https://dietai.in' });
  ok(r.status === 200 && paidRows(pL.payment_id, 'payment_verified').length === 1 && paidRows(pL.payment_id).length === 0, 'live keys: the same flow is logged as payment_verified, the real sale count');
  r = await call('/pay/check', { token: token1 }, { origin: 'https://dietai-git-preview.vercel.app' });
  ok(r.status === 200 && r.headers.get('Access-Control-Allow-Origin') === 'https://dietai-git-preview.vercel.app', 'test keys: previews may run a full test payment');
  let limitedAt = 0;
  for (let i = 1; i <= 20 && !limitedAt; i++) { const x = await call('/pay/restore', { who: WHO, payment_id: rid('pay') }, { ip: '10.1.2.3' }); if (x.status === 429) limitedAt = i; }
  ok(limitedAt === 16, 'restore guesses rate-limited per visitor (16th try in 10 min refused)', 'refused at try ' + limitedAt);
  rz.setDown(true);
  r = await call('/pay/order', { plan: 'me_y' }, { ip: '10.4.4.4' });
  rz.setDown(false);
  ok(r.status === 502 && r.data.error === 'razorpay_error', 'Razorpay outage → clean 502 the page can explain');

  console.log('\nWorker: every event the site sends is on the allow-list');
  const fs = require('fs');
  const src = ['index.html', 'events.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  const names = [...new Set([...src.matchAll(/(?:logEv|dietaiLog|dietaiLogOnce|logOnce|log)\('([a-z_]+)'/g)].map((m) => m[1]))].sort();
  const rejected = [];
  for (const ev of names) { const x = await call('/e', { product: 'dietai', event: ev }); if (x.status !== 200) rejected.push(ev); }
  ok(names.length >= 14 && rejected.length === 0, `all ${names.length} event names in the code are accepted`, rejected.join(',') || names.join(' '));

  // ================================================================ Browser
  /* the same source with everything switched on (tools/src/flags.js): the account and, one day, the plans are tested on it */
  const ALL = path.join(require('os').tmpdir(), 'dietai-all-on'); fs.rmSync(ALL, { recursive: true, force: true });
  const allOn = require('child_process').spawnSync('bash', [path.join(__dirname, 'build.sh')], { env: Object.assign({}, process.env, { OUT: ALL, OPEN: 'plans,account,plugin,vrat' }), encoding: 'utf8' });
  const browser = await chromium.launch();
  const sent = [];           // every beacon the page sent to /e
  const eventStatus = [];    // what the Worker answered for each
  let workerDown = false;
  let ipN = 0;
  async function newCtx(o_ = {}) {
    const ip = '10.20.' + (++ipN) + '.1';
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36' });
    if (!o_.pub) await ctx.addInitScript(() => { try { sessionStorage.setItem('dietai_plans', 'test'); } catch (e) {} });
    await ctx.route(WORKER + '/**', async (route) => {
      const req = route.request();
      if (workerDown) return route.abort('connectionrefused');
      try {
        const body = ['GET', 'HEAD', 'OPTIONS'].includes(req.method()) ? undefined : req.postData();
        const headers = Object.assign({}, req.headers(), { 'cf-connecting-ip': ip });
        const res = await worker.fetch(new Request(req.url(), { method: req.method(), headers, body }), workerEnv);
        const text = await res.text();
        if (new URL(req.url()).pathname === '/e') {
          try { const ev = JSON.parse(body); sent.push(ev); eventStatus.push({ ev: ev.event, status: res.status }); } catch (e) {}
        }
        const h = {}; res.headers.forEach((v, k) => { h[k] = v; });
        await route.fulfill({ status: res.status, headers: h, body: text });
      } catch (e) { console.log('    (route error)', e.message); await route.abort(); }
    });
    if (o_.all) await ctx.route(BASE + '/**', (r) => { const u = new URL(r.request().url()).pathname, f = path.join(ALL, u.endsWith('/') ? u + 'index.html' : u); return /\.(html|js|json)$/.test(f) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.continue(); });
    await ctx.route('https://checkout.razorpay.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: CHECKOUT_JS }));
    await ctx.route('https://fake-razorpay.test/**', async (r) => {
      const b = JSON.parse(r.request().postData() || '{}');
      await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(rz.pay(b.order_id, b.scenario)) });
    });
    await ctx.route('**://pages.razorpay.com/**', (r) => r.abort());
    await ctx.route('**://cdnjs.cloudflare.com/**', (r) => r.abort()); // decorative Three.js
    ctx.setDefaultTimeout(6000);
    return ctx;
  }
  const errs = [], missing = new Set();
  async function newPage(ctx) {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(e.message)); page.on('response', (r) => { if (r.status() === 404 && r.url().startsWith(BASE + '/food/')) missing.add(r.url().replace(BASE, '')); });
    return page;
  }
  /* a plan without walking the questions; the questions themselves have their own section */
  const fill = (page, a, h, w, o = {}) => page.evaluate(([a, h, w, o]) => {
    form.home = o.home || 'south'; form.diet = o.diet || 'veg'; form.rule = o.rule || 'none'; form.vd = o.vd || []; form.no = o.no || []; form.goal = o.goal || (/^(jain|vegan)$/.test(o.rule || '') ? 'maintain' : 'lose'); form.sex = o.sex || 'male'; $('okTick').checked = o.tick !== false;
    setHUnit('cm', true); $('age').value = a; $('height').value = h; $('weight').value = w; $('activity').value = o.act || '1.375';
    const r = generatePlan(true); if (r && o.tab !== 'today') openTab('week'); return r; }, [a, h, w, o]);
  const status = (page) => page.evaluate(() => ['payStatus', 'topNote'].map((id) => document.getElementById(id)).filter((e) => !e.hidden).map((e) => e.textContent).join(' '));
  const unlockOf = (page) => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('dietai_unlock') || 'null'); } catch (e) { return null; } });
  const waitUnlocked = (page, ms = 8000) => page.waitForSelector('#premUnlocked', { state: 'visible', timeout: ms }).then(() => true, () => false);

  let ctx, page, paidToken = '';
  await section('Checkout on a phone: the happy path', async () => {
    ctx = await newCtx();
    page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    ok(await page.evaluate(() => typeof window.dietaiLog === 'function'), 'logger defined before the app runs');
    ok(!(await page.evaluate(() => !!document.querySelector('script[src*="premium.js"]'))), 'retired premium.js not loaded');
    await fill(page, 32, 175, 90, { tab: 'today' });
    await sleep(250);
    ok(sent.some((e) => e.event === 'plan_generated'), 'plan_generated sent');
    const pk = await page.evaluate(() => { openTab('week'); const o = { days: document.querySelectorAll('#strip button').length, locked: $('previewOut').querySelectorAll('.locked').length, menu: $('previewOut').querySelectorAll('.menu li').length, num: /\d+ kcal|katori|\d+ g\b/.test($('previewOut').innerText) }; $('strip').children[3].click(); o.other = $('previewOut').querySelector('h3').textContent; $('strip').children[0].click(); o.lines = $('previewOut').querySelectorAll('.ln').length; o.free = /kcal/.test($('previewOut').innerText) && !$('previewOut').querySelector('.locked'); openTab('today'); return o; });
    ok(pk.days === 7 && pk.locked === 1 && pk.menu === 4 && !pk.num, 'all seven days show what is on their plates; the amounts of the coming days are not given away', JSON.stringify(pk));
    ok(pk.lines === 4 && pk.free, 'today is shown in full, free');
    ok(await page.evaluate(() => document.getElementById('payBtn').tagName === 'BUTTON' && !document.querySelector('a[href*="pages.razorpay.com"]')), 'pay button opens checkout on the page; no payment-page link left');
    ok(await page.isVisible('#weekCta'), 'a "see all seven days" link sits under the free day');
    await page.tap('#weekCta');
    await page.waitForTimeout(900);
    ok(sent.some((e) => e.event === 'week_cta_click') && sent.some((e) => e.event === 'premium_seen'), 'tapping it opens the offer; week_cta_click and premium_seen logged');
    await page.tap('#payBtn');
    const unlocked1 = await waitUnlocked(page);
    ok(unlocked1, 'tap → Razorpay checkout → payment → unlocked on the same page');
    const opened = await page.evaluate(() => window.__rzpOpened[window.__rzpOpened.length - 1]);
    ok(opened && opened.amount === 79900 && opened.currency === 'INR' && /^order_/.test(opened.order_id) && !opened.subscription_id && opened.key === KEY_ID, 'checkout opened for the year, ₹799, with a server-made order', opened ? opened.order_id : 'not opened');
    ok(opened && opened.config.display.sequence[0] === 'block.upi' && opened.config.display.blocks.upi.instruments[0].method === 'upi' && opened.config.display.preferences.show_default_blocks === true, 'UPI shown first; cards and netbanking still offered');
    ok(opened && opened.modal.confirm_close === true && opened.modal.backdropclose === false && opened.retry.enabled === true, 'checkout asks before closing and allows retries');
    const u1 = await unlockOf(page);
    ok(u1 && PLUS_RE.test(u1.t), 'browser holds a server-signed unlock token', u1 ? u1.t.slice(0, 28) + '…' : 'none');
    const pay1 = u1 ? u1.t.split('.')[1] : '';
    ok(paidRows(pay1).length === 1 && JSON.parse(paidRows(pay1)[0].meta).via === 'checkout', 'server recorded the sale');
    await sleep(300);
    ok(sent.some((e) => e.event === 'premium_click') && sent.some((e) => e.event === 'checkout_opened') && sent.some((e) => e.event === 'premium_unlocked' && e.meta && e.meta.via === 'checkout'), 'premium_click → checkout_opened → premium_unlocked logged');
    ok(await page.evaluate(() => document.querySelectorAll('#weekOut details').length === 7), '7-day week built straight away');
    const card = await page.evaluate(() => { openTab('me'); const t = $('mePlus').innerText; openTab('week'); return t; });
    ok(card.includes(pay1) && /Open until .*202\d\. It ends by itself\./.test(card), 'You shows the plan, the day it ends and the payment ID', card.split('\n').slice(0, 2).join(': '));
    ok(await page.evaluate(() => localStorage.getItem('dietai_pending_order') === null), 'pending order cleared');
    await page.evaluate(() => { lastWeek = null; openTab('today'); openTab('week'); });
    await sleep(300);
    ok(sent.some((e) => e.event === 'pack_opened'), 'pack_opened sent when the week is built');
    paidToken = u1.t;
    await ctx.close();
  });
  await section('UPI timed out, then paid on the second try', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 28, 160, 60);
    await page.evaluate(() => { window.__rzpScenario = 'fail'; });
    await page.tap('#payBtn');
    await page.waitForFunction(() => /do not pay again/.test(document.getElementById('payStatus').textContent), null, { timeout: 6000 }).catch(() => {});
    const failMsg = await status(page);
    ok(/did not get a yes from your UPI app in time/.test(failMsg) && /do not pay again: check my payment/.test(failMsg) && !/no money|nothing was charged/i.test(failMsg), 'a failed try: the page says what Razorpay shows, offers a check, and never claims that no money moved', failMsg.slice(0, 120));
    await page.tap('#payStatus [data-check]'); await sleep(500); ok(/did not get a yes/.test(await status(page)) && !!(await page.evaluate(() => readPending())), 'the check asks Razorpay again, and the order is kept, because a bank can say yes up to three days later');
    ok(await page.isVisible('#offer') && !(await unlockOf(page)), 'still locked after a failed payment');
    ok(await page.evaluate(() => !document.getElementById('payBtn').disabled), 'pay button usable again');
    await sleep(250);
    ok(sent.some((e) => e.event === 'payment_failed' && e.meta && e.meta.reason === 'payment_timed_out'), 'payment_failed logged with Razorpay\'s reason');
    await page.evaluate(() => { window.__rzpScenario = 'success'; });
    await page.tap('#payBtn');
    ok(await waitUnlocked(page), 'second attempt pays and unlocks');
    ok(await page.evaluate(() => load('dietai_pay_two', []).length === 1), 'the first try is still watched for three days');
    const firstTry = await page.evaluate(() => load('dietai_pay_two', [])[0].id); for (const p of rz.payments.values()) if (p.order_id === firstTry) { p.status = 'captured'; p.captured = true; p.refund_status = null; }
    await page.reload({ waitUntil: 'networkidle' }); await page.evaluate(() => openTab('week')); await sleep(300); ok(/so there are two/.test(await status(page)) || await page.evaluate(() => /so there are two/.test($('payStatus').innerHTML)), 'if the first one comes through after all, the buyer is told that there are two, with the ID to send');
    await ctx.close();
  });
  await section('Checkout closed without paying', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 30, 170, 80);
    await page.evaluate(() => { window.__rzpScenario = 'dismiss'; });
    await page.tap('#payBtn');
    await page.waitForFunction(() => /Razorpay shows no payment on it/.test(document.getElementById('payStatus').textContent), null, { timeout: 6000 }).catch(() => {});
    ok(/Razorpay shows no payment on it/.test(await status(page)) && /do not pay again/.test(await status(page)) && await page.isVisible('#offer'), 'closing checkout: the page asks Razorpay first, then says that it shows no payment');
    /* the UPI request of the closed checkout is still out: paying again is stopped until it is answered */
    const wait = await page.evaluate(() => readPending().id), out = rz.pay(wait, 'pending'); await page.evaluate(() => { window.__rzpScenario = 'success'; window.__rzpOpened = []; }); await page.tap('#payBtn'); await sleep(600);
    ok(/still waiting for a yes in your UPI app/.test(await status(page)) && await page.evaluate(() => window.__rzpOpened.length === 0), 'a second tap looks the first payment up and does not open another checkout while it is waiting');
    Object.assign(rz.payments.get(out.payment_id), { status: 'captured', captured: true }); await page.tap('#payBtn');
    ok(await waitUnlocked(page) && await page.evaluate(() => window.__rzpOpened.length === 0), 'and if it has come through, Plus opens and nobody pays twice');
    await ctx.close();
  });
  await section('Paid in the UPI app, but the phone dropped the browser tab', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 40, 165, 80);
    await page.evaluate(() => { window.__rzpScenario = 'killed'; });
    await page.tap('#payBtn');
    await page.waitForEvent('load', { timeout: 6000 }).catch(() => {});
    ok(await waitUnlocked(page), 'coming back to the page finds the payment and unlocks');
    const uK = await unlockOf(page);
    ok(uK && paidRows(uK.t.split('.')[1]).some((x) => JSON.parse(x.meta).via === 'recovery'), 'sale recorded via recovery');
    await ctx.close();
  });
  await section('UPI request sent, approved a little later', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 30, 170, 80);
    await page.evaluate(() => { window.__rzpScenario = 'pending'; });
    await page.tap('#payBtn');
    await page.waitForEvent('load', { timeout: 6000 }).catch(() => {});
    await page.waitForFunction(() => /Waiting for your UPI app/.test(document.getElementById('payStatus').textContent), null, { timeout: 6000 }).catch(() => {});
    ok(/Waiting for your UPI app/.test(await status(page)), 'page says it is waiting for the UPI app');
    const pendingOrder = await page.evaluate(() => JSON.parse(localStorage.getItem('dietai_pending_order')).id);
    for (const p of rz.payments.values()) if (p.order_id === pendingOrder) p.status = 'captured';
    ok(await waitUnlocked(page, 12000), 'unlocks by itself once the UPI app approves');
    await ctx.close();
  });
  await section('Restore on a new phone', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 30, 170, 80);
    await page.click('#restoreBox summary');
    await page.fill('#restoreId', 'abc123');
    await page.click('#restoreBtn');
    ok(await page.evaluate(() => document.getElementById('restoreId').getAttribute('aria-invalid') === 'true'), 'a non-ID is flagged on the field');
    await page.fill('#restoreId', rid('pay')); await page.click('#restoreBtn');
    ok(await page.evaluate(() => document.getElementById('restoreWho').getAttribute('aria-invalid') === 'true'), 'a payment ID alone is not enough: it asks for the phone number or email that paid');
    await page.fill('#restoreWho', WHO); await page.click('#restoreBtn');
    await page.waitForFunction(() => /couldn't find/.test(document.getElementById('payStatus').textContent), null, { timeout: 5000 }).catch(() => {});
    ok(/couldn't find/.test(await status(page)) && await page.isVisible('#offer'), 'unknown payment ID: explained, stays locked');
    await page.fill('#restoreId', refunded.id);
    await page.click('#restoreBtn');
    await page.waitForFunction(() => /refunded/.test(document.getElementById('payStatus').textContent), null, { timeout: 5000 }).catch(() => {});
    ok(/refunded/.test(await status(page)), 'refunded payment: explained, stays locked');
    await page.fill('#restoreId', '  ' + pagePay.id + ' '); await page.fill('#restoreWho', 'someone@else.in'); await page.click('#restoreBtn');
    await page.waitForFunction(() => /not the one Razorpay has/.test(document.getElementById('payStatus').textContent), null, { timeout: 5000 }).catch(() => {});
    ok(/not the one Razorpay has/.test(await status(page)) && !(await page.evaluate(() => isPremium())), 'the right ID with somebody else\'s email opens nothing');
    await page.fill('#restoreWho', 'Buyer@Example.com');
    await page.click('#restoreBtn');
    ok(await waitUnlocked(page), 'real payment ID (from the old payment page) restores the pack');
    await ctx.close();

    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/?restore=' + encodeURIComponent(paidToken) + '&utm_source=whatsapp', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => isPremium() && !document.getElementById('planner').hidden, null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => isPremium() && !document.getElementById('planner').hidden), 'restore link on a phone without a plan: unlocked, and the questions open');
    await fill(page, 30, 170, 80, { tab: 'today' });
    ok(await waitUnlocked(page), 'after the questions the paid week opens by itself');
    ok(!page.url().includes('restore=') && page.url().includes('utm_source=whatsapp'), 'token removed from the address bar, other params kept', page.url().replace(BASE, ''));
    await ctx.close();

    ctx = await newCtx(); page = await newPage(ctx);
    const tp = paidToken.split('.');
    tp[1] = rid('pay'); await page.goto(BASE + '/?restore=' + tp.join('.'), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => /didn't check out/.test(document.getElementById('topNote').textContent), null, { timeout: 5000 }).catch(() => {});
    ok(await page.isVisible('#topNote') && /didn't check out/.test(await status(page)) && !(await page.evaluate(() => isPremium())), 'edited restore link refused, and the visitor is told on the first page');
    await ctx.close();
  });
  await section('The old free unlock is gone', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/?premium=unlocked', { waitUntil: 'networkidle' });
    await sleep(500);
    ok(!(await page.evaluate(() => isPremium())), '/?premium=unlocked no longer unlocks');
    ok(!page.url().includes('premium='), 'old param removed from the address bar');
    ok(await page.evaluate(() => document.getElementById('restoreBox').open) && /no longer works/.test(await status(page)), 'paying customers from the old link are pointed to restore');
    ok(!sent.some((e) => e.event === 'premium_unlocked' && e.meta && e.meta.first !== undefined), 'no fake "sale" logged for the old link');
    await ctx.close();

    ctx = await newCtx();
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('dietai_premium', '1'); } });
    page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await sleep(400);
    ok(await page.evaluate(() => !isPremium() && localStorage.getItem('dietai_premium') === null), 'old "dietai_premium" flag no longer counts (and is cleared)');
    await ctx.close();

    ctx = await newCtx();
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
      localStorage.setItem('dietai_unlock', JSON.stringify({ t: 'v1.pay_Forged00000000x1.' + Math.floor(Date.now() / 1000) + '.' + 'ab'.repeat(32), v: 0 })); } });
    page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !isPremium(), null, { timeout: 6000 }).catch(() => {});
    ok(!(await unlockOf(page)) && !(await page.evaluate(() => isPremium())), 'a hand-made token is caught at the server re-check and removed');
    await ctx.close();
  });
  await section('The plans on the page', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const land = await page.evaluate(() => $('priceCols').innerText);
    ok(/₹0/.test(land) && /₹67/.test(land) && /₹799 for the year/.test(land) && /₹1,299 for the year/.test(land), 'the first page says what is free and what Plus costs');
    await fill(page, 30, 170, 80);
    const see = () => page.evaluate(() => ({ list: [...$('planList').children].map((b) => b.innerText.replace(/\n+/g, ' ')), on: ($('planList').querySelector('[aria-checked="true"]') || {}).dataset && $('planList').querySelector('[aria-checked="true"]').dataset.k, btn: $('payBtn').textContent, note: $('payNote').textContent, sub: $('offerSub').textContent }));
    let v = await see();
    ok(v.list.length === 3 && v.on === 'me_y' && /₹799/.test(v.btn) && /Today₹799, once/.test(v.note) && /One year, to /.test(v.note) && /RenewsNever/.test(v.note) && /within 7 days of a payment/.test(v.note) && /Sold byTest Seller Pvt Ltd, help@example.com/.test(v.note), 'renewals off: a year, 30 days or for good, each paid once; what is paid, how long it runs, the refund and the seller stand above nothing hidden', v.btn + ' | ' + v.list.join(' | '));
    await page.tap('#planList [data-k="me_m"]'); v = await see(); ok(/₹149/.test(v.btn), 'choosing another plan changes the button', v.btn);
    await page.tap('#whoSeg [data-who="home"]'); v = await see(); ok(v.on === 'home_m' && /₹249/.test(v.btn) && /Up to six/.test(v.sub), 'the family price is one tap away', v.btn);
    await page.tap('#giftBtn'); v = await see(); ok(v.on === 'gift_home' && /₹1,299/.test(v.btn) && /Their yearStarts on the day they open your link/.test(v.note), 'and so is the gift', v.btn);
    await ctx.close();
    workerEnv = ENV_ON; ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForFunction(() => PAY.renew, null, { timeout: 5000 });
    await fill(page, 30, 170, 80); v = await see();
    const due = await page.evaluate(() => day(Date.now() / 1000 + 7 * 86400));
    ok(v.list.length === 2 && v.on === 'me_y' && /7 free days/.test(v.btn) && v.note.includes(due + '₹799, the first payment') && /₹799 every year on the same date, until you stop/.test(v.note) && /Two taps under You/.test(v.note) && /The payment screen shows it before you approve/.test(v.note) && !/₹5|returned|nothing/i.test(v.note), 'renewals on: the button says free, and under it stand the first payment with its date, what follows, how to stop and the refund; no promise about the bank\'s own check', v.note.slice(0, 120));
    await page.tap('#onceBtn'); v = await see(); ok(v.list.length === 2 && v.on === 'me_30' && /30 days, to /.test(v.note) && /RenewsNever/.test(v.note), 'whoever does not want a renewal finds the plans paid once');
    ok(await page.evaluate(() => { pick = 'ever'; renderOffer(); const t = $('payNote').textContent; pick = 'm'; once = false; renderOffer(); const m = $('payNote').textContent; pick = 'y'; renderOffer(); return /For as long as Diet AI runs/.test(t) && /₹149 every month on the same date/.test(m) && !/30 days/.test(m); }), '"for good" is explained as the life of the service, and a month as the same date every month, not 30 days');
    const all = await page.evaluate(() => { const o = []; for (const w of ['me', 'home']) for (const x of [false, true]) { once = x; setWho(w); o.push($('offer').innerText); } once = false; setWho('me'); gifting = true; renderOffer(); o.push($('offer').innerText); gifting = false; renderOffer(); return o.join('\n'); });
    ok(!/only today|hurry|last chance|limited time|left at this price|don't miss|expires in|people are (buying|viewing)|\d+:\d\d/i.test(all), 'no countdown, no rush, no shaming anywhere in the offer');
    // the free days, the first payment, stopping
    await page.tap('#payBtn'); ok(await waitUnlocked(page), 'agreeing to the plan opens the week at once');
    const so = await page.evaluate(() => window.__rzpOpened.pop()); ok(/^sub_/.test(so.subscription_id || '') && !so.order_id && !so.amount, 'checkout is opened for the subscription, not for an amount');
    await page.evaluate(() => openTab('me')); let me = await page.innerText('#mePlus'); ok(me.includes('₹799 a year, next on ' + due) && await page.isVisible('#stopBtn'), 'You shows the amount and date of the next payment, with the way to stop', me.split('\n')[1]);
    await page.evaluate(() => { window.confirm = () => true; }); await page.tap('#stopBtn'); await page.waitForFunction(() => /renewal is stopped/.test($('toast').textContent), null, { timeout: 5000 }).catch(() => {});
    me = await page.innerText('#mePlus'); ok(/Open until/.test(me) && !(await page.$('#stopBtn')) && rz.subs.get(so.subscription_id).status === 'cancelled' && await page.evaluate(() => isPremium()), 'two taps stop it, once Razorpay has taken the stop; the days already given stay', me.split('\n')[1]);
    ok(sent.some((e) => e.event === 'plan_chosen'), 'which plan was looked at is counted');
    await ctx.close(); workerEnv = ENV;
  });
  await section('A plan that has ended, and moving up to the family', async () => {
    const mine = await buy('me_m', { env: ENV_ON }); const seed = async (tok, extra) => { const c = await newCtx(); await c.addInitScript(([t, e]) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('dietai_unlock', JSON.stringify(Object.assign({ t, v: Date.now() }, e || {}))); } }, [tok, extra]); const pg = await newPage(c); await pg.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(pg, 30, 170, 80); return [c, pg]; };
    const ended = 'v2.pay_EndedPlan0001.me_m.' + (nowS() - 3 * DAYS) + '.' + (nowS() - 33 * DAYS) + '.' + 'a'.repeat(64);
    [ctx, page] = await seed(ended); await page.evaluate(() => openTab('me'));
    ok(!(await page.evaluate(() => isPremium())) && /Your plan ended on/.test(await page.innerText('#mePlus')) && /Today's plate stays free/.test(await page.innerText('#mePlus')), 'when the time is over the week closes, today stays, and You says when it ended');
    await ctx.close();
    workerEnv = ENV_ON; [ctx, page] = await seed(mine.r.data.token, { r: true, n: mine.r.data.next }); await page.waitForFunction(() => PAY.renew, null, { timeout: 5000 });
    ok(await page.isVisible('#premUnlocked') && !(await page.isVisible('#offer')), 'somebody with Plus is not shown the offer');
    await page.evaluate(() => { openTab('me'); $('mePlus').querySelector('[data-fam="buy"]').click(); }); await sleep(200);
    ok(await page.isVisible('#offer') && await page.evaluate(() => planKey() === 'home_y'), 'but the family plan is one tap away when they ask for it');
    await page.tap('#payBtn'); await page.waitForFunction(() => plusPeople() === 6, null, { timeout: 8000 }).catch(() => {}); await sleep(500);
    ok(await page.evaluate(() => plusPeople() === 6) && rz.subs.get(mine.id).cancelAtEnd === true, 'after moving up, the earlier plan is told not to renew, so nobody pays twice');
    await ctx.close(); workerEnv = ENV;
  });
  await section('One pot, everybody\'s own plate', async () => {
    ctx = await newCtx(); page = await newPage(ctx); const reqs = []; page.on('request', (q) => reqs.push(q.url() + ' ' + (q.postData() || '')));
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { home: 'PB', diet: 'nonveg', sex: 'female', tab: 'today' });
    ok(await page.evaluate(() => $('famToday').querySelectorAll('.trio svg').length === 3), 'Today shows a small, a usual and a big plate of the same food');
    await page.tap('#famToday [data-fam="edit"]'); await sleep(300);
    await page.fill('#famBox .ppl > div:nth-child(1) input[type=text]', 'NAMEPAPA'); await page.tap('#famBox .ppl > div:nth-child(1) [data-z="3"]'); await page.tap('#famBox [data-add]'); await page.fill('#famBox .ppl > div:nth-child(2) input[type=text]', 'NAMEDADI'); await page.tap('#famBox .ppl > div:nth-child(2) [data-z="1"]'); await page.tap('#famBox .ppl > div:nth-child(2) .tick'); await page.tap('#famBox [data-add]'); await page.tap('#famBox .ppl > div:nth-child(3) [data-z="2"]'); ok(await page.evaluate(() => { const t = $('famBox').innerText; return !$('famBox').querySelector('[data-z="0"]') && $('famBox').querySelectorAll('.ppl > div:first-child [data-z]').length === 3 && /Children and teenagers have different needs, so their plates are not sized here/.test(t) && /six adults/.test(t) && /nickname/.test(t); }), 'only adults get a size; for children and teenagers it says why there is none');
    const f = await page.evaluate(() => { openTab('today'); let bad = [], veg = 0, two = 0; const grains = (e, s) => all(e.d.meals[s]).filter((x) => x.c.P.grain).reduce((a, x) => a + x.c.k * x.q, 0);
      for (let i = TODAY; i < TODAY + 21; i++) { const l = everyone(i); for (let s = 0; s < 4; s++) { const mine = l[0].d.meals[s], pot = potOf(l, s), need = {}; l.forEach((e) => all(e.d.meals[s]).forEach((x) => { need[x.c.id] = (need[x.c.id] || 0) + x.q; }));
          if (!pot.every((x) => x.q >= need[x.c.id] - 1e-6 && x.q <= need[x.c.id] + (x.c.P.u === 'g' ? 50 : 1)) || pot.length !== Object.keys(need).length) bad.push('pot ' + i + s);
          if (l[2].d.meals[s].g !== 'v') bad.push('dadi ' + i + s); if (mine.g !== 'v') { veg++; if (l[2].d.meals[s].id !== mine.id) two++; } else if (l[2].d.meals[s].id !== mine.id) bad.push('other dish ' + i + s); if (l[1].d.meals[s].id !== mine.id || l[3].d.meals[s].id !== mine.id) bad.push('dish ' + i + s); }
        const k = l.map((e) => e.d.totK); if (Math.abs(k[1] - 2710) > 2710 * .06 || Math.abs(k[2] - 1660) > 1660 * .07 || Math.abs(k[3] - 2110) > 2110 * .06) bad.push('size ' + i + ' ' + k.join()); }
      return { bad: bad.slice(0, 4), veg, two, rows: $('famToday').querySelectorAll('.fam li').length, txt: $('famToday').innerText, msg: planText('en'), on: famOn(), prem: isPremium() }; });
    ok(f.on && !f.prem && f.rows === 4 && /Cook in all, for 4/.test(f.txt) && /Free today/.test(f.txt), 'the first day is free: four plates and the pot, before anybody pays');
    ok(f.bad.length === 0 && f.veg > 8 && f.two === f.veg, 'three weeks: everybody eats the same dish in their own size, the pot covers all of it, and the one who eats veg gets a veg dish on every egg, fish or meat meal', f.bad.join(' | ') || f.two + ' veg plates beside meat');
    ok(/for 4 people/.test(f.msg) && /Cook in all: /.test(f.msg) && /• NAMEPAPA: /.test(f.msg) && /• NAMEDADI: /.test(f.msg) && !/kcal|protein|weight/i.test(f.msg), 'the kitchen gets the total and each plate by name, still without calories');
    ok(!/\d+ kcal/.test(f.txt), 'nobody else\'s calories are shown');
    const nx = await page.evaluate(() => { fam.on = TODAY - 1; save('dietai_fam', fam); renderAll(); return { on: famOn(), txt: $('famToday').innerText, msg: planText('en') }; });
    ok(!nx.on && /part of Plus for families/.test(nx.txt) && /for one person/.test(nx.msg), 'from the second day it asks for the family plan, and the message is for one again');
    await page.tap('#famToday [data-fam="buy"]'); await sleep(300); ok(await page.evaluate(() => planKey() === 'home_y'), 'its button opens the family price');
    await page.tap('#payBtn'); ok(await waitUnlocked(page), 'and paying opens the week for four');
    const w = await page.evaluate(() => { const A = weekBag(lastWeek); $('weekWho').querySelector('[data-f="me"]').click(); const B = weekBag(lastWeek), g = groceryText('en'); $('weekWho').querySelector('[data-f="all"]').click(); const G = groceryText('en'); return { ratio: Object.keys(B).reduce((n, k) => n + (A[k] >= B[k] - 1e-6 ? 0 : 1), 0), atta: [Math.round(A.atta), Math.round(B.atta)], one: /one person/.test(g), four: /4 people/.test(G), txt: $('weekOut').innerText }; });
    ok(w.ratio === 0 && w.atta[0] > w.atta[1] * 3 && w.one && w.four && /For 4: /.test(w.txt), 'the week and the grocery list are for four, or for one at a tap', w.atta.join(' g and ') + ' g of atta');
    await sleep(300); ok(!/NAMEPAPA|NAMEDADI/.test(reqs.join('\n')), 'the names are in no request');
    await ctx.close();
  });
  await section('A gift, from buying to the other person\'s first plate', async () => {
    ctx = await newCtx(); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 30, 170, 80);
    await page.tap('#giftBtn'); await page.tap('#payBtn'); await page.waitForFunction(() => gifts.length === 1, null, { timeout: 8000 }).catch(() => {});
    ok(await page.evaluate(() => gifts.length === 1 && !isPremium()) && /Your gift is ready/.test(await status(page)), 'the buyer gets a link, and pays for nobody else\'s week by mistake');
    const text = await page.evaluate(() => { let t = ''; navigator.share = (o) => { t = o.text; return Promise.resolve(); }; $('giftSend').click(); openTab('me'); const again = !!$('mePlus').querySelector('[data-gift]'); return { t, again }; });
    const link = (text.t.match(/https:\/\/dietai\.in\/\?gift=\S+/) || [''])[0]; ok(!!link && text.again && sent.some((e) => e.event === 'gift_sent'), 'one tap sends it, and it stays under You', text.t.slice(0, 60));
    await ctx.close(); ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + link.replace('https://dietai.in', ''), { waitUntil: 'networkidle' }); await page.waitForFunction(() => isPremium() && !$('planner').hidden, null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => isPremium() && !$('planner').hidden && !/gift=/.test(location.href)) && /Your gift is open/.test(await page.textContent('#toast')), 'the other phone: the gift opens, the questions start, and the code leaves the address bar');
    await fill(page, 58, 158, 66, { tab: 'today' }); ok(await waitUnlocked(page), 'then their week is ready');
    await page.goto(BASE + '/?gift=g1.pay_Nobody000001.gift_me.' + 'b'.repeat(64), { waitUntil: 'networkidle' }); await sleep(300); ok(/isn't complete/.test(await status(page)) || await page.evaluate(() => isPremium()), 'a wrong link is explained');
    await ctx.close();
  });
  await section('When payments cannot run', async () => {
    workerEnv = ENV_OFF;
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx);
    let old = ''; await ctx.route('**://pages.razorpay.com/**', (r) => { old = r.request().url(); r.abort(); });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => PAY.on === false, null, { timeout: 5000 }); await fill(page, 30, 170, 80);
    const om = await page.evaluate(() => ({ plans: $('planList').children.length, text: $('offer').innerText + $('priceCols').textContent, faq: /₹799|₹149|renews? by itself|gift/i.test($('faq').textContent), seg: $('whoSeg').hidden, gift: $('giftBtn').hidden }));
    ok(om.plans === 1 && /₹99/.test(om.text) && !/₹799|₹149|₹1,299/.test(om.text) && !om.faq && om.seg && om.gift, 'until then only what can really be bought is offered, at its real price, everywhere on the page');
    const free = await page.evaluate(() => { fam = { on: TODAY - 5, at: 1, p: [{ n: 'Riya', z: 1, v: 0 }] }; renderAll(); const o = [famOn(), $('famToday').innerText, $('mePlus').innerText]; fam = { on: 0, at: 1, p: [] }; renderAll(); return o; });
    ok(free[0] && !/Free today|part of Plus/.test(free[1]) && !/See the family plan|part of Plus for families\.\s*See/.test(free[1]) && /See the week pack/.test(free[2]) && !/everybody/.test(free[2]), 'and the family plates are free until a family plan can be bought: nobody is sent to a door that is shut');
    await page.tap('#payBtn');
    await page.waitForFunction(() => /Razorpay's secure payment page/.test(document.getElementById('payStatus').textContent), null, { timeout: 6000 }).catch(() => {});
    ok(/Razorpay's secure payment page/.test(await status(page)), 'until the keys are on the Worker: the buyer is told and sent to the old Razorpay page');
    await sleep(500);
    ok(old === 'https://pages.razorpay.com/dietai-premium', 'and that is where the browser goes', old);
    await ctx.close();
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx);
    await page.goto(BASE + '/?premium=unlocked', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.getElementById('planner').hidden, null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => isPremium() && !document.getElementById('planner').hidden), 'a buyer coming back from the old page without a plan: open, and the questions start');
    await ctx.close();
    workerEnv = ENV; ctx = await newCtx(); await ctx.route('**/api/health', (r) => r.abort()); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 30, 170, 80);
    const was = await page.evaluate(() => $('payBtn').innerText); await page.tap('#payBtn'); await page.waitForFunction(() => /new plans have just opened/.test($('payStatus').textContent), null, { timeout: 6000 }).catch(() => {});
    const nowOpen = await page.evaluate(() => [checkoutOpen, $('planList').children.length, $('payStatus').innerText, $('payBtn').innerText]);
    ok(/₹99/.test(was) && !nowOpen[0] && nowOpen[1] > 1 && /no payment was asked for/.test(nowOpen[2]) && !/₹99/.test(nowOpen[3]), 'a page that still says ₹99 on the day the plans open never charges another price: it shows the plans first', was + ' -> ' + nowOpen[3]);
    await ctx.close();
    workerEnv = ENV;
    workerDown = true;
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 30, 170, 80);
    await page.tap('#payBtn');
    await page.waitForFunction(() => !document.getElementById('payStatus').hidden, null, { timeout: 20000 }).catch(() => {});
    ok(/couldn't open the secure checkout, so no payment was asked for/.test(await status(page)), 'no connection: says so, and that no payment was asked for');
    await ctx.close();
    workerDown = false;
  });
  await section('Two tabs: unlocking in one unlocks the other', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/?run=a', { waitUntil: 'networkidle' });
    await fill(page, 30, 170, 70);
    ok(await page.isVisible('#offer'), 'offer shown in the first tab');
    const tabB = await newPage(ctx);
    await tabB.goto(BASE + '/?restore=' + encodeURIComponent(paidToken), { waitUntil: 'networkidle' });
    await waitUnlocked(tabB);
    await page.bringToFront(); await sleep(700);
    ok(await page.isVisible('#premUnlocked') && !(await page.isVisible('#payBtn')), 'first tab unlocks, pay button gone');
    ok(await page.evaluate(() => document.querySelectorAll('#weekOut details').length === 7), 'first tab builds the week');
    await ctx.close();

    // ---------------------------------------------------------------- app checks
  });

  // ================================================================ The planner
  const DAY = 864e5;
  await section('A Jain Gujarati customer answers the questions with her thumb', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx);
    const out = []; page.on('request', (r) => { if (!r.url().startsWith(BASE)) out.push(new URL(r.url()).host); });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    ok(out.every((h) => h === new URL(WORKER).host), 'the first page loads nothing from any other company', [...new Set(out)].join(', ') || 'none');
    await page.evaluate(() => $('kitchens').scrollIntoView()); await page.waitForSelector('#landTiles [data-st="GJ"]');
    ok(await page.evaluate(() => document.querySelectorAll('#landTiles button').length === 31 && !!document.querySelector('#heroPlate svg') && document.querySelectorAll('#landState .dishlist li').length > 2), 'the plate and 31 kitchens are drawn, one of them already open');
    await page.tap('#landTiles [data-st="GJ"]');
    ok(await page.evaluate(() => /Gujarat/.test(document.getElementById('landState').textContent) && document.querySelectorAll('#landState .dishlist li').length >= 5), 'tapping a state shows its dishes with amounts');
    await page.tap('#landState [data-home="GJ"]');
    ok(await page.isVisible('.step[data-step="diet"]'), 'starting from a state skips the two place questions');
    await page.tap('#dietSeg [data-diet="veg"]');
    const rules = await page.evaluate(() => [...document.querySelectorAll('#ruleSeg button')].map((b) => b.dataset.rule));
    ok(rules.join() === 'none,jain,satvik,vegan' && !(await page.isVisible('#dayBlock')), 'veg homes see the veg rules and no "days without non-veg"', rules.join(', '));
    await page.tap('#stepBack'); ok(await page.isVisible('.step[data-step="diet"]'), 'Back goes one question back');
    await page.tap('#dietSeg [data-diet="veg"]'); await page.tap('#ruleSeg [data-rule="jain"]'); await page.tap('#ruleNext');
    const off = await page.evaluate(() => { const b = document.querySelector('[data-goal=lose]'), t = b.innerText; b.click(); return { dis: b.getAttribute('aria-disabled'), t, step: stepNow, goal: form.goal }; });
    ok(off.dis === 'true' && /A Jain plate leaves some foods out\. A dietitian has to read such a plan before it also cuts calories/.test(off.t) && off.step === 'goal' && !off.goal, 'a Jain kitchen is not offered a calorie cut; the reason stands on the button, and tapping it does nothing', off.t.replace(/\s+/g, ' '));
    await page.tap('#goalSeg [data-goal="maintain"]');
    await page.tap('#makeBtn'); await sleep(100);
    ok(/female or male/.test(await page.textContent('#toast')), 'nothing is guessed: it asks for what is missing');
    await page.tap('#sexSeg [data-sex="female"]'); await page.fill('#age', '34'); await page.fill('#weight', '68'); await page.fill('#hFt', '5'); await page.fill('#hIn', '3');
    await page.tap('#makeBtn'); await sleep(200);
    const ask = await page.evaluate(() => ({ why: $('stopBox').dataset.why, open: !$('stopBox').hidden, t: $('stopBox').innerText, plan: lastPlan, saved: localStorage.getItem('dietai_me') }));
    ok(ask.open && ask.why === 'ask' && /pregnant or breastfeeding/.test(ask.t) && /your doctor or a dietitian/.test(ask.t) && !ask.plan && ask.saved === null, 'without the tick under "None of these is true for me" no amounts are worked out and nothing is saved', ask.t.replace(/\s+/g, ' ').slice(0, 90));
    await page.tap('.okline'); await page.tap('#makeBtn');
    await page.waitForFunction(() => document.body.classList.contains('home') && document.getElementById('planner').hidden, null, { timeout: 6000 });
    const t = await page.evaluate(() => ({ plan: lastPlan, txt: document.getElementById('now').innerText, st: dayOf(TODAY).meals[selSlot].st, l: dayOf(TODAY).meals[1].st, btn: document.getElementById('ateBtn').getBoundingClientRect().bottom, bar: document.querySelector('.tabbar').getBoundingClientRect().top }));
    ok(t.plan.home === 'GJ' && t.plan.rule === 'jain' && t.plan.diet === 'veg' && t.plan.goal === 'maintain' && t.plan.target === 1850, 'the plan holds exactly her answers', JSON.stringify({ target: t.plan.target, protein: t.plan.protein, pmin: t.plan.pmin }));
    ok(t.st.includes('GJ') && t.l.includes('GJ'), 'the first plate she sees, and lunch, are Gujarati');
    ok(t.btn <= t.bar + 1, '"I ate this" is on the first screen, above the tabs', Math.round(t.btn) + ' of ' + Math.round(t.bar));
    ok(sent.filter((e) => e.event === 'plan_generated').every((e) => Object.keys(e.meta).sort().join() === 'diet,goal,region,target'), 'the event about a plan carries region, diet, goal and calories only');
    // eating
    await page.tap('#ateBtn'); await sleep(200);
    ok(/New kitchen: Gujarat/.test(await page.textContent('#toast')), 'the first dish from a state opens that kitchen');
    await sleep(1400);
    ok(await page.evaluate(() => count(TODAY) === 1 && Object.keys(kit).join() === 'GJ' && document.querySelectorAll('#kitTiles .got').length === 1), 'the plate is marked eaten, and the map has one coloured square');
    ok(await page.evaluate(() => { quickFoods(); const o = [...document.querySelectorAll('#foodDB option')].map((x) => x.value).join('|'); return /Samosa/.test(o) && !/chicken|mutton|fish|boiled egg|-egg/i.test(o); }), 'while she types what else she ate, a veg home is offered no chicken, fish or egg');
    ok(await page.evaluate(() => { const was = PAY.on; PAY.on = true; setWho('home'); const veg = $('plusTicks').innerText; lastPlan.diet = 'nonveg'; renderOffer(); const non = $('plusTicks').innerText; lastPlan.diet = 'veg'; PAY.on = was; setWho('me'); return !/chicken/i.test(veg) && /usual or big plate/.test(veg) && /chicken day/.test(non); }), 'the family offer speaks about this home\'s own food');
    ok(await page.evaluate(() => { const w = [...document.querySelectorAll('#kitTiles .wait')], bad = /^(fish|ch(coco|curry|stew|thukpa)$|mutton|egg|prawn|jadoh|keema|haleem|kebab|omelette)/; return w.length === 30 && w.every((b) => /url\(/.test(b.style.backgroundImage)) && !Object.values(homeFaces()).some((f) => bad.test(f)); }), 'the other thirty kitchens wait in pale, with food this veg home eats');
    await page.reload({ waitUntil: 'networkidle' });
    ok(await page.evaluate(() => document.body.classList.contains('home') && count(TODAY) === 1 && lastPlan.target === 1850), 'everything is still there after a reload');
    // swap, more protein
    const sw = await page.evaluate(() => { const a = dayOf(TODAY).meals.map((m) => m.id); const s = [0, 1, 2, 3].find((k) => !ate(TODAY, k)); selSlot = s; swapMeal(s); const b = dayOf(TODAY).meals; return { changed: a[s] !== b[s].id, rest: a.every((x, i) => i === s || x === b[i].id), off: Math.abs(dayOf(TODAY).totK - lastPlan.target) / lastPlan.target }; });
    ok(sw.changed && sw.rest && sw.off < 0.06, 'Swap changes that meal only, and the day still adds up');
    const mp = await page.evaluate(() => { openTab('me'); const a = weekDays(0).reduce((s, d) => s + d.totP, 0) / 7; $('moreBtn').click(); const b = weekDays(0).reduce((s, d) => s + d.totP, 0) / 7, k = weekDays(0).map((d) => d.totK); const r = { a, b, k: Math.max(...k), t: lastPlan.target }; $('moreBtn').click(); return Object.assign(r, { back: weekDays(0).reduce((s, d) => s + d.totP, 0) / 7 }); });
    ok(mp.b > mp.a + 6 && mp.k <= mp.t * 1.06 && Math.abs(mp.back - mp.a) < 0.01, '"Give me more protein" adds protein inside the same calories, and can be undone', `${mp.a.toFixed(0)} g to ${mp.b.toFixed(0)} g`);
    ok(out.every((h) => h === new URL(WORKER).host), 'and to the end nothing came from any other company', [...new Set(out)].join(', '));
    await ctx.close();
  });
  await section('A non-veg home in UP that keeps Tuesdays, and fasting days that are not planned yet', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.tap('.hero [data-start]'); await page.tap('#regionSeg [data-region="north"]'); await page.tap('#stateSeg [data-state="UP"]'); await page.tap('#dietSeg [data-diet="nonveg"]');
    const rules = await page.evaluate(() => [...document.querySelectorAll('#ruleSeg button')].map((b) => b.dataset.rule).join());
    ok(rules === 'none,satvik,halal,sikh' && await page.isVisible('#dayBlock'), 'non-veg homes see their own rules and the weekday buttons', rules);
    await page.tap('#daySeg [data-d="1"]'); await page.tap('#ruleNext'); await page.tap('#goalSeg [data-goal="maintain"]'); await page.tap('#sexSeg [data-sex="male"]');
    await page.fill('#age', '41'); await page.fill('#weight', '74'); await page.fill('#hFt', '5'); await page.fill('#hIn', '8'); await page.tap('.okline'); await page.tap('#makeBtn');
    await page.waitForFunction(() => document.body.classList.contains('home') && document.getElementById('planner').hidden, null, { timeout: 6000 });
    const r = await page.evaluate(() => { let meat = 0, bad = []; for (let i = TODAY; i < TODAY + 56; i++) { const d = dayOf(i), m = d.meals.some((x) => x.g !== 'v'); if (i % 7 === 1 && m) bad.push(i); if (m) meat++; } return { meat, bad, vd: lastPlan.vd }; });
    ok(r.vd.join() === '1' && r.bad.length === 0 && r.meat >= 30, 'eight weeks: no egg, fish or meat on any Tuesday, plenty on other days', `${r.meat} of 56 days`);
    ok(!(await page.$('#vratBtn')) && await page.evaluate(() => VRAT === false && !/vrat|fasting|navratri/i.test(document.body.innerText)), 'no fasting plate is offered anywhere');
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('dietai_plan')); p.vr = {}; p.vr[TODAY] = 1; p.vr[TODAY + 1] = 1; localStorage.setItem('dietai_plan', JSON.stringify(p)); }); await page.reload({ waitUntil: 'networkidle' });
    ok(await page.evaluate(() => !!lastPlan && !dayOf(TODAY).vrat && !dayOf(TODAY + 1).vrat && !Object.keys(lastPlan.vr).length), 'and one saved by an earlier test version is an ordinary day again');
    await ctx.close(); ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.goto(BASE + '/?rule=vrat#planner', { waitUntil: 'networkidle' });
    ok(await page.evaluate(() => form.rule !== 'vrat' && !given.rule && foodOf({ home: 'UP', diet: 'veg', rule: 'vrat' }).rule === 'none'), 'nor can a link or a saved answer switch it on'); await ctx.close();
  });
  await section('Foods somebody never eats', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); const reqs = []; page.on('request', (q) => reqs.push(q.url() + ' ' + (q.postData() || '')));
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.tap('.hero [data-start]'); await page.tap('#regionSeg [data-region="west"]'); await page.tap('#stateSeg [data-state="MH"]'); await page.tap('#dietSeg [data-diet="veg"]');
    const chips = await page.evaluate(() => { const a = [...$('noSeg').children].map((b) => b.dataset.no); $('ruleSeg').querySelector('[data-rule="jain"]').click(); const b = [...$('noSeg').children].map((x) => x.dataset.no); $('ruleSeg').querySelector('[data-rule="none"]').click(); return { a, b }; });
    ok(!chips.a.includes('chicken') && chips.a.includes('soya') && !chips.b.includes('potato') && !chips.b.includes('brinjal'), 'only foods the diet and the rule could still bring are offered', chips.a.join(', '));
    await page.tap('#noSeg [data-no="milk"]'); await page.tap('#ruleNext'); await page.tap('#goalSeg [data-goal="lose"]'); await page.tap('#sexSeg [data-sex="female"]');
    ok(/healthy adults only/.test(await page.innerText('.step[data-step="body"]')) && /pregnancy, breastfeeding, an illness or a medicine/.test(await page.innerText('.step[data-step="body"]')), 'before any plan is made the page says who it is not for');
    await page.fill('#age', '39'); await page.fill('#weight', '70'); await page.fill('#hFt', '5'); await page.fill('#hIn', '4'); await page.tap('.okline'); await page.tap('#makeBtn'); await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 });
    const z = await page.evaluate(() => { const bad = [], o = {}, look = (no) => { const b = {}; no.forEach((k) => F.NEVER[k][2].forEach((r) => { b[r] = 1; })); for (let i = TODAY; i < TODAY + 28; i++) dayOf(i).meals.forEach((m) => all(m).forEach((x) => { for (const r in x.c.raw) if (b[r]) bad.push(m.t); })); dishRows('MH', true).concat(dishRows('GJ', true)).forEach((x) => { if (F.hasRefused(x, no)) bad.push('list ' + x.t); }); }, tap = (k) => $('noBox').querySelector('[data-no="' + k + '"]').click();
      look(['milk']); o.g1 = lastPlan.goal; o.msg = planText('en'); o.hi = planText('hi'); openTab('me'); tap('nuts'); look(['milk', 'nuts']); o.g2 = lastPlan.goal; o.say = $('toast').textContent; o.on = [...$('noBox').querySelectorAll('.on')].map((b) => b.dataset.no); tap('wheat'); look(['milk', 'nuts', 'wheat']); o.packed = packPlan().n; tap('milk'); o.now = lastPlan.no; o.g3 = lastPlan.goal; o.bad = bad.slice(0, 4); return o; });
    ok(z.bad.length === 0, 'twelve weeks without milk, then nuts, then wheat: in no meal, no addition and no list', z.bad.join(' | ')); ok(/Never in this home: milk, dahi, paneer/.test(z.msg) && /इस घर में कभी नहीं/.test(z.hi), 'the kitchen is told');
    ok(z.g1 === 'lose' && z.g2 === 'maintain' && z.g3 === 'maintain' && /^Left out\./.test(z.say) && /your plates now keep you steady/.test(z.say), 'a second protein food left out is left out at once, and it is the calorie cut that goes, not the choice', z.say);
    ok(z.on.join() === 'nuts,milk' && z.packed.join() === 'milk,nuts,wheat' && z.now.join() === 'nuts,wheat', 'You shows the choice, one tap changes it, and it travels to the other phone', z.now.join(', '));
    await sleep(200); ok(!/"no"|NEVER|dahi, paneer|"nuts"/.test(reqs.join('\n')), 'and it is in no request');
    await ctx.close();
  });
  await section('How much is cut, and a weight log that does something', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); const reqs = []; page.on('request', (q) => reqs.push(q.url() + ' ' + (q.postData() || ''))); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const cut = await page.evaluate(() => { let most = 0, share = 0, floor = 0, n = 0; for (const sex of ['female', 'male']) for (const age of [18, 30, 45, 64]) for (const h of [145, 155, 165, 175, 185]) for (let w = 40; w < 140; w += 3) for (const act of ACTS) { const b = { age, h, w, bmi: w / Math.pow(h / 100, 2), act, sex }; if (b.bmi < 23 || b.bmi >= 40) continue; const r = work(b, 'lose', 0), use = r.tdee; n++; if (r.target < (sex === 'male' ? 1500 : 1200)) floor++; most = Math.max(most, use - r.target); share = Math.max(share, (use - r.target) / use); } return { n, most: Math.round(most), share: Math.round(share * 1000) / 10, floor }; });
    const old = await page.evaluate(() => [64, 65, 80].map((age) => work({ age, h: 160, w: 60, bmi: 60 / 2.56, act: 1.375, sex: 'female' }, 'maintain', 0).pmin).join()); ok(old === '50,60,60', 'from 65 on the least protein is 1 g per kg instead of 0.83', old);
    ok(cut.most <= 506 && cut.share <= 25.4 && cut.floor === 0, 'a cut is never more than 500 kcal or a quarter of what the person uses, and never under 1,200 or 1,500', JSON.stringify(cut));
    await fill(page, 30, 160, 75, { tab: 'today' }); const t0 = await page.evaluate(() => lastPlan.target); await page.evaluate(() => { openTab('me'); $('wIn').value = '74'; $('wBtn').click(); }); const quiet = await page.evaluate(() => $('wAsk').hidden);
    await page.evaluate(() => { $('wIn').value = '71'; $('wBtn').click(); }); const asked = await page.innerText('#wAsk'); await page.tap('#wFit'); const t1 = await page.evaluate(() => [lastPlan.target, me.weight, lastPlan.goal, $('wAsk').hidden]);
    ok(quiet && /made for 75 kg/.test(asked) && t1[0] < t0 && t1[1] === 71 && t1[2] === 'lose' && t1[3], 'a kilo changes nothing; past two kilos one tap fits the plates to the new weight', t0 + ' to ' + t1[0] + ' kcal');
    const log = (w) => page.evaluate((x) => { $('wIn').value = x; $('wBtn').click(); return [lastPlan.plain ? 'plain' : lastPlan.goal, lastPlan.target, me.weight, $('wAsk').hidden ? '' : $('wAsk').innerText.replace(/\s+/g, ' '), JSON.stringify(lastPlan), /\d+ ?(kcal|g)\b/.test($('now').innerText)]; }, w);
    const fine = await log('58'); ok(fine[0] === 'maintain' && /in the healthy range for your height, so the fat-loss plan stops here/.test(fine[3]) && !/kcal/.test(fine[3]), 'once the weight is in the healthy range the cut stops by itself', fine[3]);
    const low = await log('45'); ok(low[0] === 'plain' && !low[5] && /below the usual healthy range/.test(low[3]) && /doctor or a registered dietitian/.test(low[3]) && !/\bkcal|45/.test(low[3]) && !/"held"|"w":/.test(low[4]), 'below it no amounts are worked out any more: ordinary home plates without numbers, and who can help', low[3]);
    await page.reload({ waitUntil: 'networkidle' }); ok(await page.evaluate(() => lastPlan.plain === 1 && !lastPlan.goal), 'and it stays so after a reload'); await page.evaluate(() => openTab('me'));
    const back2 = await log('70.6'); ok(back2[0] === 'plain' && !back2[5] && /answer the questions again/.test(back2[3]), 'the right weight typed afterwards does not bring a plan back by itself: it asks for the answers again', back2[3]);
    /* not a weight: refused, said next to the box, nothing saved and nothing changed */
    const was = await page.evaluate(() => localStorage.getItem('dietai_weightlog') + localStorage.getItem('dietai_plan') + localStorage.getItem('dietai_me')), no = []; for (const x of ['15', '450', '', '-60', '0']) no.push(await page.evaluate((v) => { $('wIn').value = v; $('wBtn').click(); return !$('wErr').hidden && /^Not saved\. Write your weight in kilograms/.test($('wErr').innerText) && $('wIn').getAttribute('aria-invalid') === 'true'; }, x));
    ok(no.every(Boolean) && was === await page.evaluate(() => localStorage.getItem('dietai_weightlog') + localStorage.getItem('dietai_plan') + localStorage.getItem('dietai_me')), 'a number that is no weight (15, 450, empty, minus) is refused in words next to the box, and nothing is saved or changed'); await page.tap('#wIn'); await page.keyboard.type('7'); ok(await page.evaluate(() => $('wErr').hidden && !$('wIn').hasAttribute('aria-invalid')), 'the words go as soon as somebody types again');
    await sleep(200); ok(!/\b(70\.6|45|58|71)\b.*kg|"weight"|weightlog/.test(reqs.join('\n')), 'no weight is in any request'); await ctx.close();
  });
  await section('A body that is wrong or not confirmed takes the earlier plan away', async () => {
    const NUM = /\d[\d,]* ?(kcal|g protein|कैलोरी|ग्राम प्रोटीन)/;
    /* what is on the screen and on the phone: no plan for a body, no numbers from one, and the clinician line */
    const state = () => page.evaluate(() => { const t = []; $('planner').hidden = true; for (const x of ['today', 'week', 'me']) { openTab(x); t.push(document.getElementById('app').innerText); } const p = JSON.parse(localStorage.getItem('dietai_plan') || 'null'), m = JSON.parse(localStorage.getItem('dietai_me') || '{}'); return { plain: !!lastPlan && lastPlan.plain === 1 && !lastPlan.goal && !lastPlan.tdee, saved: !!p && p.plain === 1 && !p.goal, body: !!bodyOf(me), ok: m.ok, w: m.weight, target: localStorage.getItem('dietai_target'), t: t.join('\n'), ask: $('wAsk').hidden ? '' : $('wAsk').innerText.replace(/\s+/g, ' ') }; });
    const gone = (r) => r.plain && r.saved && !r.body && r.target === null && !NUM.test(r.t.replace(/Add food[\s\S]*$/, '')) && /ask a doctor or a registered dietitian/.test(r.t);
    const again = async () => { await page.reload({ waitUntil: 'networkidle' }); return state(); };
    const fresh = async () => { if (ctx) await ctx.close(); ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 65, { tab: 'today' }); return page.evaluate(() => [lastPlan.goal, lastPlan.target]); };
    const log = (w) => page.evaluate((x) => { openTab('me'); $('wIn').value = x; $('wBtn').click(); }, w);
    ctx = null; const had = await fresh(); await log('28'); let r = await state();
    ok(had[0] === 'lose' && gone(r) && /below the usual healthy range/.test(r.ask) && /doctor or a registered dietitian/.test(r.ask), '65 kg at 160 cm, then 28 in the weight log: the cut goes at once, ordinary plates without numbers stand there, and it says who can help', r.ask);
    r = await again(); ok(gone(r) && /below the usual healthy range/.test(r.ask), 'and it stays gone after a reload');
    await log('65'); r = await state(); ok(gone(r) && /answer the questions again/.test(r.ask) && gone(await again()), 'the right weight in the log does not bring it back by itself', r.ask);
    await page.evaluate(() => { openTab('me'); $('wIn').value = '28'; $('wBtn').click(); }); await page.tap('#wAgain'); await sleep(200); ok(await page.evaluate(() => stepNow === 'goal' && !$('okTick').checked && $('weight').value === '28'), 'a tap opens the questions again, with the health line open and the odd weight to be put right by hand'); 
    await page.evaluate(() => { $('weight').value = 66; form.goal = 'lose'; showStep('body'); }); await page.tap('.okline'); await page.tap('#makeBtn'); await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 }); ok(await page.evaluate(() => { openTab('me'); const l = JSON.parse(localStorage.getItem('dietai_weightlog')); return lastPlan.goal === 'lose' && me.weight === 66 && l.length === 1 && l[0].w === 66 && $('wAsk').hidden; }), 'answered and confirmed, there is a plan for the new weight, and the slip is out of the log');
    await page.evaluate(() => { weights = [{ d: '2026-01-01', w: 28 }]; renderWeight(); }); ok(await page.evaluate(() => $('wAsk').hidden), 'an odd weight from another day is never offered as one to fit the plates to');
    /* ChatGPT's case of 26 December: 59.2 kg at 160 cm is just above the line for a cut (BMI 23.1), 58 kg just below it (22.7) */
    { const now = () => page.evaluate(() => [lastPlan.plain ? 'plain' : lastPlan.goal, me.ok, me.weight, lastPlan.target, $('wAsk').hidden ? '' : $('wAsk').innerText.replace(/\s+/g, ' ')]); const start = async (w) => { await ctx.close(); ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, w, { tab: 'me' }); return now(); };
      const answer = async (w, goal) => { await page.evaluate(([w, goal]) => { openTab('me'); if ($('wAgain')) $('wAgain').click(); else openSetup({ keep: 1 }); form.goal = goal; showStep('body'); setHUnit('cm', true); $('age').value = 34; $('height').value = 160; $('weight').value = w; }, [w, goal]); if (!await page.evaluate(() => $('okTick').checked)) await page.tap('.okline'); await page.tap('#makeBtn'); await sleep(300); await page.evaluate(() => { if (document.body.classList.contains('home') && $('stopBox').hidden) { $('making').hidden = true; } }); };
      let a = await start('59.2'); ok(a[0] === 'lose', '59.2 kg at 160 cm: a cut is allowed', a.slice(0, 4).join()); const steps = []; for (const w of ['45', '58', '59.2', '60']) { await log(w); const x = await now(); steps.push(w + ' ' + x[0] + ' ' + x[1]); } await page.reload({ waitUntil: 'networkidle' }); a = await now();
      ok(steps.join() === '45 plain 0,58 plain 0,59.2 plain 0,60 plain 0' && a[0] === 'plain' && a[1] === 0, 'after 45 in the log neither 58, nor the old 59.2, nor 60 brings the cut back, also not after a reload', steps.join(', '));
      await answer('58', 'lose'); ok(await page.evaluate(() => $('stopBox').dataset.why === 'fine' && !$('stopBox').hidden && lastPlan.plain === 1 && me.ok === 0), 'the questions answered with 58 kg: no cut either, and it says why'); await answer('60', 'lose'); await page.waitForFunction(() => $('planner').hidden, null, { timeout: 6000 }); await page.evaluate(() => openTab('me')); a = await now();
      ok(a[0] === 'lose' && a[1] === 1 && a[2] === 60 && a[4] === '', 'answered and confirmed with 60 kg: a cut for 60 kg, not for the earlier 59.2', a.slice(0, 4).join());
      a = await start('59.2'); await log('58'); const at58 = await now(); await log('59.2'); const at592 = await now(); await log('62'); const at62 = await now(); ok(at58[0] === 'maintain' && at58[2] === 58 && /healthy range/.test(at58[4]) && at592[0] === 'maintain' && !/healthy range/.test(at592[4]) && at62[0] === 'maintain' && /made for 58 kg/.test(at62[4]) && /Answer again/.test(at62[4]), '58 alone ends the cut, worked out for 58 kg itself; 59.2 or 62 a minute later keep the steady plan and offer the questions', [at58, at592, at62].map((x) => x[0] + ' ' + x[2]).join(', '));
      await page.tap('#wFit'); a = await now(); ok(a[0] === 'maintain' && a[2] === 62 && a[4] === '', 'fitting the plates to 62 kg keeps the goal that stands, never the one that ended', a.slice(0, 4).join());
      a = await start('60'); await page.evaluate(() => { weights = [{ d: todayStr, w: 75 }]; save('dietai_weightlog', weights); }); await answer('62', 'maintain'); await page.waitForFunction(() => $('planner').hidden, null, { timeout: 6000 }); a = await page.evaluate(() => { openTab('me'); return [$('wAsk').hidden, weights[0].w]; }); ok(a[0] && a[1] === 62, 'a weight confirmed in the questions takes the place of another one typed today', a.join()); }
    await fresh(); await log('350'); r = await state(); ok(gone(r) && /At this weight a doctor or a registered dietitian should plan with you/.test(r.ask), 'the same for 350 kg, with its own words', r.ask); ok(gone(await again()), 'after a reload too');
    /* the questions: a number out of range, a box left empty, the health line not ticked */
    const ask = async (what) => { await page.evaluate((w) => { openSetup({ keep: 1 }); form.home = 'KL'; showStep('body'); setHUnit('cm', true); $('age').value = w.age === undefined ? 34 : w.age; $('height').value = w.h || 160; $('weight').value = w.w || 65; }, what); if (what.tick !== false) await page.tap('.okline'); await page.tap('#makeBtn'); await sleep(250); return page.evaluate(() => [form.home, !$('planner').hidden, $('stopBox').hidden ? '' : $('stopBox').dataset.why].join()); };
    for (const [what, name, end] of [[{ w: 28 }, '28 kg', 'KL,true,'], [{ w: 31, h: 170 }, 'a height and weight that do not fit together', 'KL,true,'], [{ age: '' }, 'an empty age', 'KL,true,'], [{ tick: false }, 'the health line left open', 'KL,true,ask']]) {
      await fresh(); const at = await ask(what); r = await state(); const r2 = await again();
      ok(gone(r) && r.ok === 0 && gone(r2) && r2.ok === 0, `asked again and answered with ${name}: the earlier cut is gone at once and after a reload`); ok(at === end, 'while the answers being typed stay as they were', at);
    }
    await page.evaluate(() => { openSetup({ keep: 1 }); showStep('body'); form.goal = 'lose'; setHUnit('cm', true); $('age').value = 34; $('height').value = 160; $('weight').value = 65; }); await page.tap('.okline'); await page.tap('#makeBtn'); await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 });
    ok(await page.evaluate(() => lastPlan.goal === 'lose' && me.ok === 1 && !!bodyOf(me)), 'a whole new set of answers, confirmed, makes a plan again');
    /* the English and the Hindi page, or two tabs, share one phone */
    { const other = await newPage(ctx); await other.goto(BASE + '/hi/', { waitUntil: 'networkidle' }); const see = async () => { await sleep(250); return other.evaluate(() => [lastPlan ? lastPlan.plain ? 'plain' : lastPlan.goal : 'none', lastPlan ? lastPlan.rule : '', !!bodyOf(me), document.getElementById('app').innerText].join('|')); }; const was = await see();
      await log('58'); const mild = await see(); await page.evaluate(() => { me.weight = 66; delete me.why; save('dietai_me', me); change(settle(foodOf(lastPlan), 'lose', 0, bodyOf(me))); }); const back = await see(); await page.evaluate(() => { useFood(Object.assign(foodOf(lastPlan), { rule: 'jain' })); change(settle(foodOf(form), 'maintain', 0, bodyOf(me))); }); const jain = await see(); await log('28'); const now = await see();
      ok(/^lose\|none\|true/.test(was) && /^maintain/.test(mild) && /^lose/.test(back) && /^maintain\|jain\|true/.test(jain), 'what is changed on the English page holds at once on the Hindi page in another tab', [was, mild, back, jain].map((x) => x.split('|').slice(0, 2).join(' ')).join(', '));
      ok(/^plain\|jain\|false/.test(now) && !NUM.test(now) && await other.evaluate(() => { openTab('me'); return /सामान्य सीमा से कम/.test($('wAsk').innerText); }), 'and what is withdrawn there is gone here at once, with the same advice');
      await other.evaluate(() => { me = { ok: 1, sex: 'female', age: 34, height: 160, weight: 65, act: '1.375' }; lastPlan = settle(foodOf(lastPlan), 'maintain', 0, bodyOf(me)); mine.dietai_me = JSON.stringify(me); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); ok(await other.evaluate(() => lastPlan.plain === 1), 'also when the Back button brings the page out of memory');
      await page.evaluate(() => { openSetup({ keep: 1 }); showStep('body'); form.goal = 'maintain'; form.rule = 'none'; setHUnit('cm', true); $('age').value = 34; $('height').value = 160; $('weight').value = 45; $('okTick').checked = true; me.ok = 1; generatePlan(true); closeSetup(); }); await page.evaluate(() => { dropPlan(); }); await other.waitForFunction(() => typeof lastPlan !== 'undefined' && lastPlan === null, null, { timeout: 6000 }); ok(true, 'a plan taken off the phone is gone from the other tab too'); await other.close(); }
    /* a link from another phone never brings a body or a plan for one back */
    await fresh(); const pack = await page.evaluate(() => '#plan=' + b64(JSON.stringify(packPlan()))); await log('28'); page.once('dialog', (d) => d.accept()); await page.goto(BASE + '/?l=1' + pack, { waitUntil: 'networkidle' }); r = await state(); ok(gone(r), 'a kitchen link opened on such a phone changes the kitchen and leaves the plates ordinary');
    await page.evaluate(() => { localStorage.removeItem('dietai_plan'); }); await page.goto(BASE + '/?l=2' + pack, { waitUntil: 'networkidle' }); ok(await page.evaluate(() => lastPlan === null && !$('planner').hidden && stepNow === 'goal'), 'and with no plan on the phone it asks for the goal and the body'); await ctx.close();
  });
  await section('Hindi amounts, the way they are said at home', async () => {
    const G = require(path.join(ROOT, 'foods.js')), part = (id) => ({ c: G.part(id, 'none') }), say = (id, q) => G.say(Object.assign(part(id), { q }), 'hi');
    const got = [say('chaas', 1), say('alooparatha', 3), say('alooparatha', 1.5), say('papad', 2), say('eggb', 2), say('roti', 2), say('kelaparatha', 2)], want = ['1 गिलास छाछ', '3 आलू पराठे', '1½ आलू पराठा', '2 भुने पापड़', '2 उबले अंडे', '2 रोटी', '2 कच्चे केले के पराठे'];
    ok(got.join() === want.join(), 'the glass goes with the number, and a पराठा becomes पराठे from two on', got.join(', '));
  });
  await section('The phone\'s Back button', async () => {
    ctx = await newCtx(); page = await newPage(ctx); await page.goto(BASE + '/policies/'); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const at = () => page.evaluate(() => [$('planner').hidden ? 'closed' : stepNow, curTab, location.pathname].join(' ')), back = async () => { await page.goBack().catch(() => {}); await sleep(250); return at(); }, start = async () => { await page.tap('.hero [data-start]'); await page.tap('#regionSeg [data-region="north"]'); await page.tap('#stateSeg [data-state="PB"]'); await page.tap('#dietSeg [data-diet="veg"]'); await sleep(200); };
    await start(); const a = [await at(), await back(), await back()]; await page.tap('#stepBack'); await sleep(200); a.push(await at(), await back());
    ok(a.join() === 'rule today /,diet today /,state today /,home today /,closed today /', 'in the questions Back goes one question back, then closes them, and never leaves the site', a.join(' | '));
    await start(); await page.tap('#stepClose'); await sleep(250); ok(await at() === 'closed today /', 'Close closes them at once');
    await start(); await page.tap('#ruleNext'); await page.tap('#goalSeg [data-goal="lose"]'); await page.tap('#sexSeg [data-sex="female"]'); await page.fill('#age', '31'); await page.fill('#weight', '66'); await page.fill('#hFt', '5'); await page.fill('#hIn', '3'); await page.tap('.okline'); await page.tap('#makeBtn'); await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 }); await sleep(300);
    await page.tap('.tabbar button:nth-child(2)'); await page.tap('.tabbar button:nth-child(3)'); const b = [await at(), await back()]; ok(b.join() === 'closed kitchens /,closed today /', 'from any tab Back returns to Today', b.join(' | '));
    await page.tap('.tabbar button:nth-child(4)'); await page.evaluate(() => { document.querySelector('#tabMe [data-start], #editBtn, #tabMe .btn').click(); }); await sleep(250); const c = [await at(), await back()]; ok(c.join() === 'home me /,closed me /', 'changing the answers and going back leaves the plan as it was', c.join(' | '));
    await page.tap('.tabbar button:nth-child(1)'); await sleep(250); await page.goBack().catch(() => {}); await sleep(400); ok(/policies/.test(page.url()), 'from Today, Back leaves, with no extra presses', page.url());
    await ctx.close();
  });
  await section('On the home screen, and at a wrong address', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    for (const [at, file] of [['/', '/manifest.json'], ['/hi/', '/hi/manifest.json']]) {
      await page.goto(BASE + at, { waitUntil: 'networkidle' }); const link = await page.getAttribute('link[rel=manifest]', 'href'), m = JSON.parse(await (await page.request.get(BASE + link)).text());
      const sizes = await page.evaluate(async (l) => { const o = []; for (const x of l) { const i = new Image(); i.src = x.src; try { await i.decode(); o.push(i.naturalWidth + 'x' + i.naturalHeight === x.sizes); } catch (e) { o.push(false); } } return o; }, m.icons.concat(m.screenshots));
      ok(link === file && m.start_url === at + '?source=pwa' && m.id === m.start_url && m.screenshots.length === 6 && sizes.every(Boolean) && m.shortcuts.length === 2, at + ' installs in its own language, with real screens and two shortcuts', m.name);
    }
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 30, 160, 60, { tab: 'today' }); await page.goto(BASE + '/?tab=week&source=pwa', { waitUntil: 'networkidle' }); const tab = await page.evaluate(() => curTab);
    await page.evaluate(() => $('langLink').click()); await page.waitForURL('**/hi/'); await page.goto(BASE + '/?source=pwa', { waitUntil: 'networkidle' }); const hi = page.url(); await page.evaluate(() => $('langLink').click()); await sleep(500); await page.goto(BASE + '/hi/?source=pwa', { waitUntil: 'networkidle' });
    ok(tab === 'week' && /\/hi\/\?source=pwa$/.test(hi) && !/\/hi\//.test(page.url()), 'a shortcut opens its tab, and the app opens in the language chosen last', tab + ', ' + hi.replace(BASE, '') + ', ' + page.url().replace(BASE, ''));
    const lost = await (await page.request.get(BASE + '/404.html')).text(), hrefs = [...new Set((lost.match(/href="(\/[^"#]*)"/g) || []).map((x) => x.slice(6, -1)))]; let open = 0; for (const u of hrefs) if ((await page.request.get(BASE + u)).status() === 200) open++;
    ok(/This plate is empty/.test(lost) && /इस पते पर कोई पेज नहीं है/.test(lost) && /noindex/.test(lost) && !/canonical|events\.js/.test(lost) && open === hrefs.length && open > 15, 'a wrong address gets a page of our own with working links', open + ' of ' + hrefs.length + ' links open');
    await ctx.close();
  });
  await section('Bad input is refused, never guessed', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const bad = await page.evaluate(() => {
      const out = {}; const go_ = (a, w, f, i) => { localStorage.removeItem('dietai_plan'); lastPlan = null; form.home = 'pan'; form.diet = 'veg'; form.rule = 'none'; form.goal = 'maintain'; form.sex = 'female'; setHUnit('ft', true); $('age').value = a; $('weight').value = w; $('hFt').value = f; $('hIn').value = i; $('okTick').checked = true; const r = generatePlan(true); return { r, msg: $('toast').textContent, inv: ['age', 'weight', 'hFt', 'hIn'].filter((x) => $(x).getAttribute('aria-invalid') === 'true').join() }; };
      out.kid = go_('16', '50', '5', '3'); out.blank = go_('', '60', '5', '3'); out.old = go_('130', '60', '5', '3'); out.w = go_('30', '700', '5', '3'); out.dec = go_('30', '60', '5.7', ''); out.inch = go_('30', '60', '5', '14'); out.odd = go_('30', '300', '3', '1'); out.good = go_('30', '60', '5', '3');
      return out;
    });
    ok(!bad.kid.r && /for adults/.test(bad.kid.msg) && /doctor/.test(bad.kid.msg), 'under 18: no plan, and why');
    ok(['blank', 'old', 'w', 'dec', 'inch', 'odd'].every((k) => !bad[k].r && bad[k].inv), 'missing, impossible or "5.7" values are marked on the field', ['blank', 'old', 'w', 'dec', 'inch', 'odd'].map((k) => k + ':' + bad[k].inv).join(' '));
    ok(bad.good.r === true, 'and good values pass');
    await ctx.close();
  });
  await section('Who gets amounts for their own body, and who does not (free and paid visitors)', async () => {
    for (const paid of [false, true]) {
      const who = paid ? 'paid' : 'free';
      ctx = await newCtx();
      if (paid) await ctx.addInitScript((t) => { localStorage.setItem('dietai_unlock', JSON.stringify({ t, v: Date.now() })); }, paidToken);
      page = await newPage(ctx);
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await fill(page, 24, 165, 60, { sex: 'female', goal: 'maintain', tab: 'today' });
      const before = sent.length;
      await page.evaluate(() => { openSetup({ keep: 1 }); showStep('body'); form.goal = 'lose'; setHUnit('cm', true); $('height').value = 165; $('weight').value = 47; });
      await page.tap('.okline'); await page.tap('#makeBtn'); await sleep(300);
      const r = await page.evaluate(() => ({ stop: !$('stopBox').hidden, why: $('stopBox').dataset.why, home: document.body.classList.contains('home'), saved: localStorage.getItem('dietai_plan'), target: localStorage.getItem('dietai_target'), txt: $('stopBox').innerText, to: [...$('stopDo').children].map((b) => b.dataset.to).join() }));
      ok(r.stop && r.why === 'light' && !r.home && r.saved === null && r.target === null, `[${who}] below the healthy range: stopped before any sum; the old plan is gone from the screen and the phone`);
      ok(!/\d/.test(r.txt) && /doctor or a registered dietitian/.test(r.txt) && r.to === 'plain', `[${who}] no number is shown, it says who can help, and offers ordinary home plates only`);
      ok(!sent.slice(before).some((e) => e.event === 'plan_generated'), `[${who}] no plan event is sent`);
      await page.tap('#stopDo [data-to="plain"]'); await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 }); await sleep(200);
      ok(await page.evaluate(() => lastPlan.plain === 1 && !/\d+ ?(kcal|g protein)/.test($('now').innerText)) && sent.slice(before).some((e) => e.event === 'plan_generated' && e.meta.goal === 'plain' && !e.meta.target), `[${who}] those plates carry no calories, and are counted as plain ones`);
      /* every height, weight, goal and a few ages against the lines, worked out here a second time */
      const edge = await page.evaluate(() => { const out = []; let n = 0; form.home = 'PB'; form.diet = 'veg'; form.rule = 'none'; form.no = []; form.sex = 'female'; setHUnit('cm', true); $('activity').value = '1.375';
        for (const h of [150, 165, 185]) for (const age of [18, 40, 64, 65, 80]) for (const goal of ['lose', 'maintain', 'gain']) for (let w = 30; w <= 145; w += 2.5) { const bmi = w / Math.pow(h / 100, 2); if (bmi < 12.2 || bmi > 48) continue;
          const want = bmi < 18.5 ? 'light' : bmi >= 40 ? 'high' : goal === 'lose' && bmi < 23 ? 'fine' : goal === 'lose' && age >= 65 ? 'older' : goal === 'gain' && bmi >= 30 ? 'heavy' : goal === 'gain' && bmi < 20 ? 'near' : '';
          form.goal = goal; $('age').value = age; $('height').value = h; $('weight').value = w; $('okTick').checked = true; const made = generatePlan(true), got = made ? '' : $('stopBox').dataset.why; n++;
          if (got !== want || made && (lastPlan.goal !== goal || goal !== 'lose' && lastPlan.target < lastPlan.tdee - 6) || !made && lastPlan && !lastPlan.plain && !fit(foodOf(lastPlan), lastPlan.goal, 0, bodyOf({ ok: 1, sex: 'female', age, height: h, weight: w, act: '1.375' })).p) out.push([h, w, age, goal, got, want].join(' ')); }
        return { n, out: out.slice(0, 4) }; });
      ok(edge.out.length === 0, `[${who}] ${edge.n} bodies and goals: a cut only from BMI 23 to under 40 and up to 64 years, building only from BMI 20 to under 30, nothing worked out under 18.5 or from 40; a plan on the phone stays only if it would also be made for the new body`, edge.out.join(' | '));
      const nar = await page.evaluate(() => { const o = []; for (const [rule, no] of [['jain', []], ['vegan', []], ['none', ['milk', 'soya']], ['none', ['wheat', 'nuts']], ['none', ['milk']], ['satvik', ['soya']]]) { form.rule = rule; form.no = no; form.goal = 'lose'; $('age').value = 34; $('height').value = 160; $('weight').value = 70; $('okTick').checked = true; const made = generatePlan(true), t = $('stopBox').innerText; o.push(made ? 'cut' : $('stopBox').dataset.why + (/bring|back in|give up|allow/i.test(t) || [...$('stopDo').children].some((b) => !/^(maintain|gain|plain)$/.test(b.dataset.to)) ? ' NUDGE' : '')); }
        form.rule = 'jain'; form.no = []; form.goal = 'maintain'; $('age').value = 78; $('height').value = 150; $('weight').value = 48; $('activity').value = '1.2'; $('okTick').checked = true; const s = generatePlan(true) ? 'made' : $('stopBox').dataset.why; return [o.join(), s]; });
      ok(nar[0] === 'narrow,narrow,narrow,narrow,cut,cut' && nar[1] === 'small', `[${who}] no cut for Jain, vegan or two protein foods left out, no small days there either, and nobody is asked to give up a rule or a food`, nar.join(' / '));
      await ctx.close();
    }
  });
  await section('Ordinary home plates, for whoever would rather not say', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); const reqs = []; page.on('request', (q) => reqs.push(q.url() + ' ' + (q.postData() || ''))); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.tap('.hero [data-start]'); await page.tap('#regionSeg [data-region="south"]'); await page.tap('#stateSeg [data-state="KL"]'); await page.tap('#dietSeg [data-diet="nonveg"]'); await page.tap('#ruleNext'); await page.tap('#goalSeg [data-goal="lose"]'); await page.tap('#plainBtn');
    await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 });
    const v = await page.evaluate(() => { const o = { plan: lastPlan, me: localStorage.getItem('dietai_me'), target: localStorage.getItem('dietai_target'), num: [], say: $('now').innerText }; for (const t of ['today', 'week', 'me']) { openTab(t); (document.getElementById('app').innerText.match(/[^\n]*\d[^\n]*(kcal|protein)[^\n]*/gi) || []).forEach((x) => o.num.push(x)); } let low = 0, same = 0; for (const z of [1, 2, 3]) { $('sizeSeg').querySelector('[data-z="' + z + '"]').click(); for (let i = TODAY; i < TODAY + 14; i++) { const d = dayOf(i); if (d.low || d.totP < SIZE_P[z]) low++; if (Math.abs(d.totK - SIZES[z]) > SIZES[z] * .07) same++; } } o.low = low; o.off = same; o.z = lastPlan.z; o.moreHidden = $('moreBox').hidden; return o; });
    ok(v.plan.plain === 1 && !v.plan.goal && v.me === null && v.target === null, 'no body, no goal: nothing about either is saved');
    ok(v.num.length === 0 && /An ordinary home plate for a healthy adult, estimated\. It is not worked out for your body, and it is not a diet\./.test(v.say), 'no calories or protein stand on any page, and it says what the plate is', v.num.join(' | '));
    ok(v.low === 0 && v.off === 0 && v.z === 3 && v.moreHidden, 'small, usual and big plates, two weeks each: none short of protein, each at its size');
    await page.evaluate(() => openTab('today')); await page.tap('#fitBtn'); await sleep(200); ok(await page.evaluate(() => stepNow === 'goal' && form.home === 'KL' && form.diet === 'nonveg'), '"Work it out for me" asks only for the goal and the body');
    ok(!/"plain":|"age"|"z":/.test(reqs.join('\n')), 'the size and the answers stay on the phone'); await ctx.close();
  });
  await section('Vitamin B12, for a plate without milk, eggs, fish or meat', async () => {
    ctx = await newCtx(); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const v = await page.evaluate(() => { const out = {}; for (const [k, d, r, n] of [['vegan', 'veg', 'vegan', []], ['veg', 'veg', 'none', []], ['jain', 'veg', 'jain', []], ['vegNoMilk', 'veg', 'none', ['milk']], ['eggNoMilk', 'egg', 'none', ['milk']], ['eggNone', 'egg', 'none', ['milk', 'egg']], ['fishOnly', 'nonveg', 'none', ['milk', 'egg', 'chicken', 'mutton']], ['allOut', 'nonveg', 'none', ['milk', 'egg', 'chicken', 'mutton', 'fish']]]) { form.diet = d; form.rule = r; form.no = n; drawRules(); out[k] = !$('b12Note').hidden && /B12/.test($('b12Note').textContent) && /doctor/.test($('b12Note').textContent); } return out; });
    ok(JSON.stringify(v) === JSON.stringify({ vegan: true, veg: false, jain: false, vegNoMilk: true, eggNoMilk: false, eggNone: true, fishOnly: false, allOut: true }), 'whoever chooses a plate without any of them is told that it holds almost no B12, and whom to ask', JSON.stringify(v));
    await fill(page, 34, 160, 68, { diet: 'veg', rule: 'vegan', tab: 'me' }); ok(/B12/.test(await page.innerText('#meNums')), 'and it stays under You'); await ctx.close();
  });
  await section('What can be bought today: the ₹99 pack, from the button to a second phone', async () => {
    workerEnv = ENV_OFF; ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); let old = 0; await ctx.route('**://pages.razorpay.com/dietai-premium', (r) => { old++; r.fulfill({ status: 200, contentType: 'text/html', body: '<title>pay</title>' }); });
    const calls = []; page.on('request', (q) => { if (/\/pay\//.test(q.url()) || /checkout\.razorpay/.test(q.url())) calls.push(q.url()); });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { tab: 'week' }); await sleep(200);
    const v = await page.evaluate(() => ({ t: $('offerTitle').innerText, btn: $('payBtn').innerText, note: $('payNote').textContent, plans: $('planList').children.length, gift: $('giftBtn').hidden, form: $('restoreForm').hidden, all: document.body.innerText + document.querySelector('script[type="application/ld+json"]').textContent, restore: $('restoreOld').textContent }));
    ok(v.t === 'The ₹99 week pack' && /₹99/.test(v.btn) && v.plans === 1 && v.gift && !/₹799|₹149|₹249|₹1,299|a year of Plus|subscri|Autopay|passkey|free days/i.test(v.all), 'the page, its questions and its search markup speak of the ₹99 pack and of nothing that cannot be bought', (v.all.match(/.{30}(₹(799|149|249|1,299)|subscri|Autopay|passkey|free days).{20}/i) || [''])[0]);
    ok(/Today₹99, once/.test(v.note) && /RenewsNever/.test(v.note) && /within 7 days of paying/.test(v.note) && /DIETAI Pvt Ltd/.test(v.note) && /Contact Us/.test(v.note), 'under the button: what is paid, that it never renews, the refund, the seller and where to write', v.note);
    ok(v.form && /stays open in the browser you paid with/.test(v.restore) && /payment ID, which starts with pay_/.test(v.restore), '"Already paid?" says what really works, instead of a form that cannot', v.restore);
    await page.tap('#payBtn'); await page.waitForURL('**/dietai-premium', { timeout: 5000 }).catch(() => {}); ok(old === 1 && calls.length === 0, 'the button goes to Razorpay\'s page, as on the live site, and nothing else is loaded or ordered', calls.join());
    await sleep(100); ok(sent.some((e) => e.event === 'checkout_opened' && e.meta && e.meta.via === 'payment_page'), 'it is counted the same way');
    await page.goto(BASE + '/?premium=unlocked&razorpay_payment_id=pay_Test0000000001', { waitUntil: 'networkidle' }); await sleep(300);
    const back = await page.evaluate(() => ({ prem: isPremium(), tab: curTab, days: document.querySelectorAll('#weekOut details').length, url: location.search, flag: localStorage.getItem('dietai_premium') }));
    ok(back.prem && back.tab === 'week' && back.days === 7 && !/premium=/.test(back.url) && back.flag === '1', 'coming back from it opens the whole week', JSON.stringify(back)); ok(sent.some((e) => e.event === 'premium_unlocked' && e.meta.via === 'payment_page'), 'and is counted once');
    await page.reload({ waitUntil: 'networkidle' }); const card = await page.evaluate(() => { openTab('me'); let s = ''; navigator.share = (o) => { s = o.text; return Promise.resolve(); }; $('copyRestoreBtn').click(); return { t: $('mePlus').innerText, s, p: isPremium() }; });
    ok(card.p && /The ₹99 week pack/.test(card.t) && /Nothing renews/.test(card.t) && !/family plan|Give Plus/.test(card.t) && /https:\/\/dietai\.in\/\?premium=unlocked/.test(card.s), 'it is still open after a reload, and You gives the link for the other phone', card.t.replace(/\s+/g, ' '));
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.evaluate(() => { window.confirm = () => true; setTimeout(() => $('wipeBtn').click(), 0); })]); ok(await page.evaluate(() => isPremium() && !lastPlan), 'erasing the plan does not erase what was paid for');
    await ctx.close();
    // somebody who bought it on the site as it is today, with the plan of that version still on the phone
    ctx = await newCtx({ pub: 1 }); await ctx.addInitScript(() => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('dietai_premium', '1'); localStorage.setItem('dietai_plan', JSON.stringify({ target: 1640, protein: 96, water: 2.75, region: 'west', diet: 'veg', w: 70, goal: 'lose' })); } }); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const o1 = await page.evaluate(() => ({ prem: isPremium(), step: $('planner').hidden ? '' : stepNow, note: $('goalNote').textContent, home: form.home, plan: lastPlan })); ok(o1.prem && o1.step === 'goal' && !o1.plan && o1.home === 'west' && /older plan is not shown any more/.test(o1.note), 'a buyer from the live version keeps the pack; the food answers are there, and only the last two questions are asked', o1.note);
    await page.tap('#goalSeg [data-goal="lose"]'); await page.tap('#sexSeg [data-sex="female"]'); await page.fill('#age', '38'); await page.fill('#weight', '70'); await page.fill('#hFt', '5'); await page.fill('#hIn', '3'); await page.tap('.okline'); await page.tap('#makeBtn'); await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 });
    ok(await page.evaluate(() => { openTab('week'); return isPremium() && lastPlan.home === 'west' && document.querySelectorAll('#weekOut details').length === 7; }), 'and the paid week is there again'); await ctx.close();
    // the server learns to sell plans one day, but this build does not speak of them: nothing changes for the visitor
    workerEnv = Object.assign({}, ENV, { RAZORPAY_KEY_ID: 'rzp_live_x', PLANS_OPEN: 'yes' }); ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); let old2 = 0; await ctx.route('**://pages.razorpay.com/dietai-premium', (r) => { old2++; r.fulfill({ status: 200, contentType: 'text/html', body: 'pay' }); }); await ctx.addInitScript(() => { if (!sessionStorage.getItem('s') && location.host.indexOf('razorpay') < 0) { sessionStorage.setItem('s', '1'); localStorage.setItem('dietai_premium', '0'); } });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { tab: 'week' }); await sleep(300); const o2 = await page.evaluate(() => [PAY.on, $('payBtn').innerText, $('planList').children.length].join('|')); await page.tap('#payBtn'); await page.waitForURL('**/dietai-premium', { timeout: 5000 }).catch(() => {});
    ok(o2 === 'false|Get the week for ₹99|1' && old2 === 1, 'even if the server opened the plans tomorrow, this build keeps to the ₹99 pack until it is built with them', o2); await ctx.close();
    workerEnv = ENV; ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { tab: 'week' }); await sleep(300); ok(await page.evaluate(() => PAY.on === false && $('planList').children.length === 1), 'a rehearsal on test keys is invisible to visitors');
    await page.goto(BASE + '/?plans=test', { waitUntil: 'networkidle' }); await page.evaluate(() => openTab('week')); await page.waitForFunction(() => PAY.on === true, null, { timeout: 6000 }).catch(() => {}); await sleep(200);
    ok(await page.evaluate(() => PAY.on === true && $('planList').children.length > 1), 'and the owner sees the plans at ?plans=test'); await ctx.close();
  });
  await section('No plan, and no change to one, that cannot hold enough protein', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    /* with these lines the engine always finds a way, so its answer is turned to "no" here to see what the page does then */
    const t = await page.evaluate(() => { const o = shortDays; shortDays = (p) => p.plain ? 0 : 14; form.home = 'PB'; form.diet = 'veg'; form.rule = 'satvik'; form.no = ['soya', 'brinjal']; form.goal = 'lose'; form.sex = 'female'; openSetup({ keep: 1 }); showStep('body'); setHUnit('cm', true); $('age').value = 45; $('height').value = 165; $('weight').value = 80; $('okTick').checked = true; const r = generatePlan(true), out = { r, plan: lastPlan, why: $('stopBox').dataset.why, txt: $('stopBox').innerText, to: [...$('stopDo').children].map((b) => b.dataset.to).join() }; shortDays = o; return out; });
    ok(!t.r && !t.plan && t.why === 'short' && /We can't make a plan within these limits\./.test(t.txt) && /Keep your food rules and the foods you leave out as they are, and ask a registered dietitian/.test(t.txt) && t.to === 'plain', 'if a day could not hold enough protein no plan is made: the rules stay as they are, a dietitian is named, and no food is offered back', t.txt.replace(/\s+/g, ' '));
    await page.tap('#stopDo [data-to="plain"]'); await page.waitForFunction(() => document.body.classList.contains('home') && $('planner').hidden, null, { timeout: 6000 }); ok(await page.evaluate(() => lastPlan.plain === 1 && lastPlan.no.join() === 'soya,brinjal' && lastPlan.rule === 'satvik'), 'the ordinary plates keep the same rule and the same foods left out');
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') + fs.readFileSync(path.join(ROOT, 'hi/index.html'), 'utf8') + fs.readFileSync(path.join(ROOT, 'worker/chatgpt.js'), 'utf8'); ok(!/back in is enough|Letting one of them|has to come back|let .{0,30} back in|may stay for the fast/i.test(html), 'no sentence anywhere asks somebody to bring a food back');
    /* swaps and picks: whatever is tapped, no day on the screen falls under the minimum */
    const n = await page.evaluate(() => { let z = 7, taps = 0, low = 0, kept = 0, days = 0; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, keys = Object.keys(F.NEVER), body = [['female', 34, 160, 68, 'lose'], ['female', 82, 158, 66, 'maintain'], ['male', 45, 170, 82, 'lose'], ['male', 70, 172, 92, 'maintain']];
      for (let q = 0; q < 48; q++) { const b = body[q % 4], diet = ['veg', 'egg', 'nonveg'][q % 3], rule = diet === 'veg' ? ['none', 'jain', 'satvik', 'vegan'][(q >> 2) % 4] : 'none', f = foodOf({ home: Object.keys(F.STATES)[q % 31], diet, rule, vd: [], no: keys.filter(() => rnd() < .18) });
        me = { ok: 1, sex: b[0], age: b[1], height: b[2], weight: b[3], act: '1.2' }; lastPlan = settle(f, b[4], 0, bodyOf(me));
        for (let k = 0; k < 14; k++) { const i = TODAY + (k % 7), s = k % 4; taps++; const was = dayOf(i).meals[s].id; if (k % 3 === 2 && i === TODAY) { const l = dishRows(Object.keys(F.STATES)[(q * 7 + k) % 31], true); if (l.length) putToday(l[k % l.length].id); } else swapMeal(s, i); if (dayOf(i).meals[s].id === was) kept++; }
        for (let i = TODAY; i < TODAY + 7; i++) { days++; const d = dayOf(i); if (d.low || d.totP < lastPlan.pmin) low++; if (d.meals.some((m) => F.hasRefused(F.dish(dishById(m.id), lastPlan.rule) || m, f.no))) low++; } }
      return { taps, days, low, kept }; });
    ok(n.low === 0 && n.taps > 600, 'swapped by hand again and again: no day under the protein minimum, and no refused food comes in', n.taps + ' taps, ' + n.days + ' days, ' + n.kept + ' taps left the dish as it was');
    await ctx.close();
  });
  await section('Plans saved by earlier versions, or changed by hand', async () => {
    const seed = async (plan, body, more) => { const c = await newCtx({ pub: 1 }); await c.addInitScript(([p, b, m]) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('dietai_plan', JSON.stringify(p)); if (b) localStorage.setItem('dietai_me', JSON.stringify(b)); for (const k in m || {}) localStorage.setItem(k, JSON.stringify(m[k])); } }, [plan, body, more]); const pg = await newPage(c); await pg.goto(BASE + '/', { waitUntil: 'networkidle' }); return [c, pg]; };
    [ctx, page] = await seed({ ck: 1, target: 1640, protein: 96, water: 2.75, region: 'south', diet: 'egg', w: 70 }, null, { dietai_weightlog: [{ d: '1/12/2026', w: 71 }, { d: '8/12/2026', w: 70.2 }] });
    ok(await page.evaluate(() => !document.body.classList.contains('home') && lastPlan === null && form.home === 'south' && form.diet === 'egg' && weights.length === 2 && stepNow === 'goal' && !$('planner').hidden && /older plan is not shown any more/.test($('goalNote').textContent)), 'a plan from the live version is not shown; its region and diet are kept as answers, the goal and the body are asked, and the weight log stays');
    await page.tap('#stepClose'); await page.reload({ waitUntil: 'networkidle' }); ok(await page.evaluate(() => !lastPlan && form.home === 'south' && stepNow === 'goal'), 'and they are still there the next time, until the questions are answered'); await ctx.close();
    const P3 = { v: 3, ck: 1, home: 'PB', diet: 'veg', rule: 'jain', vd: [], no: ['soya'], goal: 'lose', target: 1330, protein: 60, pmin: 43, pmore: 80, more: 0, water: 2, tdee: 1830, sw: {}, put: {}, vr: {} }, HER = { sex: 'female', age: 28, height: 165, weight: 72, act: '1.375' };
    [ctx, page] = await seed(P3, HER); ok(await page.evaluate(() => lastPlan === null && form.rule === 'jain' && form.no.join() === 'soya' && !$('okTick').checked && stepNow === 'goal' && document.querySelector('[data-goal=lose]').getAttribute('aria-disabled') === 'true'), 'an earlier plan with a body, but without the health line ticked, is asked again too; a Jain cut from then is not offered now'); await ctx.close();
    const P4 = { v: 4, home: 'PB', diet: 'veg', rule: 'none', vd: [], no: [], goal: 'lose', target: 900, protein: 20, pmin: 5, pmore: 5, more: 0, water: 2, tdee: 1000, floored: true, sw: {}, put: {}, from: {}, vr: {}, at: 5 }, OK = Object.assign({ ok: 1 }, HER);
    const seen = async (p, m) => { const [c, pg] = await seed(p, m), v = await pg.evaluate(() => lastPlan && [lastPlan.plain ? 'plain' + lastPlan.z : lastPlan.goal, lastPlan.target, lastPlan.pmin].join()); await c.close(); return String(v); };
    const got = [await seen(P4, OK), await seen(P4, Object.assign({}, OK, { weight: 58 })), await seen(P4, Object.assign({}, OK, { weight: 46 })), await seen(P4, Object.assign({}, OK, { age: 70 })), await seen(P4, Object.assign({}, OK, { age: 15 })), await seen(Object.assign({}, P4, { rule: 'vegan' }), OK), await seen(Object.assign({}, P4, { plain: 1, z: 9 }), null), await seen(Object.assign({}, P4, { home: 'XX' }), OK), await seen(P4, null), await seen(Object.assign({}, P4, { goal: 'gain' }), Object.assign({}, OK, { weight: 52 }))];
    ok(got.join(' ') === 'lose,1500,58 maintain,1800,48 plain1,1660,46 maintain,1710,70 null maintain,1990,58 plain2,2110,54 null null maintain,1720,43', 'the numbers in a saved plan are never believed: they are worked out again from the body on this phone, and a goal that is not allowed for it becomes steady or ordinary plates', got.join(' | '));
    [ctx, page] = await seed(P4, OK); ok(await page.evaluate(() => { const b = {}; [...document.querySelectorAll('#meNums b')].forEach((x) => { b[x.textContent] = 1; }); openTab('me'); return /1,500/.test($('meNums').innerText) && !/900/.test($('meNums').innerText); }), 'what You shows is the new number'); await ctx.close();
  });
  await section('What is on the screen adds up', async () => {
    ctx = await newCtx();
    await ctx.addInitScript((t) => { localStorage.setItem('dietai_unlock', JSON.stringify({ t, v: Date.now() })); }, paidToken);
    page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    for (const c of [['GJ', 'veg', 'jain', 'female', 34, 160, 68, 'maintain'], ['WB', 'nonveg', 'none', 'male', 45, 170, 82, 'lose'], ['TN', 'veg', 'vegan', 'female', 28, 158, 55, 'maintain'], ['TS', 'nonveg', 'halal', 'male', 30, 176, 70, 'gain'], ['NL', 'egg', 'satvik', 'male', 52, 165, 78, 'lose'], ['pan', 'veg', 'none', 'female', 40, 155, 72, 'lose']]) {
      await fill(page, c[4], c[5], c[6], { home: c[0], diet: c[1], rule: c[2], sex: c[3], goal: c[7] });
      const r = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('#weekOut details.daycard')], num = (s) => Number(String(s).replace(/,/g, ''));
        const days = cards.map((d) => { const ln = [...d.querySelectorAll('.ln')], k = ln.slice(0, 4).map((x) => num((x.querySelector('small').textContent.match(/([\d,]+) kcal/) || [])[1])), tot = num((d.querySelector('.sum').textContent.match(/([\d,]+) kcal/) || [])[1]); return { sum: k.reduce((a, b) => a + b, 0), tot }; });
        const bag = F.groceries(lastWeek), shown = document.querySelectorAll('#weekOut .gro-row').length;
        return { days, target: lastPlan.target, bag: Object.keys(bag).length, shown, junk: /NaN|undefined|\[object/.test(document.getElementById('weekOut').innerText) };
      });
      ok(r.days.length === 7 && r.days.every((d) => d.sum === d.tot && Math.abs(d.tot - r.target) <= r.target * 0.08) && r.bag === r.shown && !r.junk, c.join(' '), `target ${r.target}, days ${Math.min(...r.days.map((d) => d.tot))} to ${Math.max(...r.days.map((d) => d.tot))}, ${r.shown} groceries`);
    }
    await ctx.close();
  });
  await section('The engine: every home, diet, rule and body (tools/audit-foods.js)', async () => {
    const o = require('child_process').execFileSync('node', [path.join(__dirname, 'audit-foods.js')], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1e7 });
    const m = o.match(/days (\d+) errors (\d+) .*violations (\d+)/), dist = JSON.parse(o.match(/close to target (\{.*?\})/)[1]), n = Object.values(dist).reduce((a, b) => a + b, 0);
    ok(m && m[2] === '0' && m[3] === '0', 'no broken day, and no onion, root, egg, meat, grain, dal or curd-with-dal where the rule says no', m && m[1] + ' days');
    ok((dist['3%'] + (dist['5%'] || 0)) / n > 0.985, 'calories land within 5% of the target on more than 98 of 100 days', JSON.stringify(dist));
    const low = [...o.matchAll(/under RDA (\d+)%/g)].map((x) => +x[1]); ok(Math.max(...low) === 0, 'no day under the protein minimum of 0.83 g per kg, in any group', 'worst group ' + Math.max(...low) + '%');
  });
  await section('Food rules hold on every surface a person reads', async () => {
    ctx = await newCtx();
    await ctx.addInitScript((t) => { localStorage.setItem('dietai_unlock', JSON.stringify({ t, v: Date.now() })); }, paidToken);
    page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const BAN = { jain: /onion|garlic|potato|\baloo\b|carrot|arbi|colocasia|lotus|\begg|omelette|chicken|mutton|fish|prawn|brinjal|baingan|mushroom|sprout|\bpav\b|bread|toast/i, satvik: /onion|garlic/i, vegan: /\bmilk\b(?!less)|curd|paneer|ghee|\bdahi\b|lassi|chaas|raita|\begg|chicken|mutton|fish/i };
    /* every dish a rule allows, in every state, so that nothing waits for its day in the plan */
    { const G = require(path.join(ROOT, 'foods.js')), clean = (s) => s.replace(/soy (milk|or peanut (curd|dahi))|soya or peanut dahi|soy dahi|coconut milk|glass(es)? of soy milk|peanut curd|butter ?milk|rice bread|rice and chana dal bread/gi, ''); for (const rule of ['jain', 'satvik', 'vegan']) { const bad = []; let n = 0; G.DISHES.forEach((q) => { const y = G.dish(q, rule); if (!y || rule !== 'satvik' && y.g !== 'v') return; n++; const s = y.t + ': ' + G.sayAll(y.ps); if (BAN[rule].test(clean(s))) bad.push(s.slice(0, 80)); }); ok(n > 100 && bad.length === 0, `${rule}: none of the ${n} dishes it allows, in any state, names a food it leaves out`, bad.slice(0, 5).join(' | ')); } }
    for (const [rule, homes] of [['jain', ['GJ', 'RJ', 'MH', 'pan', 'TN']], ['satvik', ['UP', 'WB', 'KL']], ['vegan', ['TN', 'PB', 'AS']]]) {
      const bad = [];
      for (const h of homes) {
        await fill(page, 33, 165, 74, { home: h, rule });
        const t = await page.evaluate(() => { const o = []; for (let i = TODAY; i < TODAY + 14; i++) o.push(planText('en', i).split('\n').filter((l) => !/^Please note/.test(l)).join('\n')); return o.join('\n') + '\n' + document.getElementById('weekOut').innerText + '\n' + groceryText('en') + '\n' + dishRows(F.STATES[lastPlan.home] ? lastPlan.home : 'GJ', true).map((x) => x.t + ' ' + F.sayAll(x.ps)).join('\n'); });
        t.split('\n').forEach((l) => { const s = l.replace(/soy (milk|or peanut (curd|dahi))|soya or peanut dahi|soy dahi|coconut milk|glass(es)? of soy milk|peanut curd|butter ?milk/gi, ''); if (BAN[rule].test(s)) bad.push(h + ': ' + l.trim().slice(0, 70)); });
      }
      ok(bad.length === 0, `${rule}: two weeks of messages, the paid week, the grocery list and the kitchens list`, bad.slice(0, 3).join(' | ') || homes.join(', '));
    }
    const hal = await (async () => { await fill(page, 33, 175, 80, { home: 'TS', diet: 'nonveg', rule: 'halal' }); return page.evaluate(() => ({ g: groceryText('en'), hi: groceryText('hi'), m: Array.from({ length: 14 }, (_, k) => planText('en', TODAY + k)) })); })();
    ok(/Chicken \(boneless\) \(halal\)|Chicken.*\(halal\)/.test(hal.g) && /हलाल/.test(hal.hi) && hal.m.some((x) => /Halal meat only/.test(x)), 'halal: the list and the kitchen message say so');
    await ctx.close();
  });
  await section('The message to the kitchen: food only, in Hindi or English', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const before = sent.length;
    await fill(page, 47, 171, 93, { home: 'MH', diet: 'nonveg', tab: 'today' });
    const r = await page.evaluate(() => {
      const bad = []; let n = 0;
      for (const h of ['pan'].concat(Object.keys(F.STATES))) for (const di of ['veg', 'nonveg']) { lastPlan.home = h; lastPlan.diet = di; for (let i = TODAY; i < TODAY + 5; i++) for (const l of ['en', 'hi']) { const t = planText(l, i); n++; if ((/kcal|calorie|कैलोरी|protein|प्रोटीन|\bkg\b|किलो|\bweight\b|वज़न|\bgoal\b|लक्ष्य/i.test(t) || /NaN|undefined/.test(t))) bad.push(h + l); const d = dayOf(i); if (!d.meals.every((m) => t.includes(F.sayAll(m.ps.concat(m.adds), l)))) bad.push('amounts ' + h); if (l === 'hi' && /[A-Za-z]{3,}/.test(t.replace(/https?:\S+/, ''))) bad.push('english in hindi ' + h + ': ' + t.match(/[A-Za-z]{3,}/)[0]); } }
      let url = ''; const o = window.open; window.open = (u) => { url = u; return null; }; msgLang = 'hi'; $('kitchenBtn').click(); window.open = o;
      renderMsg(); return { bad: bad.slice(0, 5), n, url: decodeURIComponent(url), preview: $('msg').textContent };
    });
    await sleep(200);
    ok(r.bad.length === 0, `${r.n} messages: every dish and amount, no calories, protein, weight or goal, and no English left in the Hindi ones`, r.bad.join('; '));
    ok(r.url.startsWith('https://wa.me/?text=') && r.url.includes('आज का खाना'), 'the button opens WhatsApp with the Hindi text');
    ok(r.preview.replace(/\u00a0/g, ' ').split('\n').filter(Boolean).every((l) => r.url.replace(/\*/g, '').includes(l)), 'what is previewed is what is sent');
    ok(sent.slice(before).some((e) => e.event === 'share_plan' && e.meta.as === 'kitchen'), 'the share is counted');
    await ctx.close();
  });
  await section('Privacy: nothing a person types leaves the phone', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    const reqs = []; page.on('request', (r) => reqs.push(r.url() + ' ' + (r.postData() || '') + ' ' + JSON.stringify(r.headers())));
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 37, 163, 71.3, { home: 'NL', rule: 'satvik', sex: 'female', tab: 'today' });
    await page.evaluate(() => { $('moreFood').open = true; $('fName').value = 'MARKERFOOD'; $('fCal').value = 217; $('fProt').value = 9; $('addFood').click(); openTab('me'); $('wIn').value = '71.7'; $('wBtn').click(); $('ateBtn').click(); });
    await sleep(1600);
    await page.evaluate(() => { swapMeal([0, 1, 2, 3].find((k) => !ate(TODAY, k))); openTab('week'); openTab('kitchens'); openTab('today'); });
    await sleep(400);
    const all = reqs.join('\n');
    /* 163 cm counts as found only where it stands alone: a clock time or a random number can hold the same three digits */
    const leak = ['71.3', '71.7', 'MARKERFOOD', 'satvik', '"NL"', 'Nagaland', '"age"', '"weight"', '"height"'].filter((x) => all.includes(x)).concat((all.match(/.{0,40}(?<![\w.-])163(?![\w.-]).{0,20}/g) || []).slice(0, 2));
    ok(leak.length === 0, 'state, food rule, age, height, weight and food log: found in no request', leak.join(', ') || reqs.length + ' requests read');
    await ctx.close();
  });
  await section('The day turns over, even in a tab left open', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 30, 170, 72, { tab: 'today' });
    const r = await page.evaluate(() => { const a = dayOf(TODAY).meals.map((m) => m.id).join(); tapGlass(); function tapGlass() { $('glasses').querySelector('button').click(); } eat(1); const t0 = TODAY, D = Date; const off = 864e5; window.Date = class extends D { constructor(...x) { if (x.length) super(...x); else super(D.now() + off); } static now() { return D.now() + off; } }; document.dispatchEvent(new Event('visibilitychange')); const b = dayOf(TODAY).meals.map((m) => m.id).join(); const o = { next: TODAY - t0, changed: a !== b, water: waterN, kept: count(t0), today: count(TODAY) }; window.Date = D; return o; });
    ok(r.next === 1 && r.changed && r.water === 0 && r.kept === 1 && r.today === 0, 'new plate, empty water row, and yesterday stays in the week', JSON.stringify(r));
    await ctx.close();
  });
  await section('Moving to another phone', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 39, 172, 88.6, { home: 'KL', diet: 'nonveg', rule: 'halal', no: ['mushroom'], tab: 'today' });
    const a = await page.evaluate(() => { kit.KL = { d: 'puttu-and-kadala', i: TODAY, c: 'b' }; let s = ''; navigator.share = (o) => { s = o.text; return Promise.resolve(); }; $('moveBtn').click(); return { s, plan: lastPlan }; });
    const link = a.s.match(/https:\/\/dietai\.in\/#plan=\S+/)[0], body = JSON.parse(Buffer.from(link.split('#plan=')[1], 'base64url').toString());
    ok(Object.keys(body).sort().join() === 'd,h,k,n,r,v' && !/88\.6|172|lose|"t"|"p"/.test(JSON.stringify(body)) && !JSON.stringify(body).includes(String(a.plan.target)), 'the link carries the kitchen and the food rules: no goal, calories, age, height or weight', JSON.stringify(body));
    const open = async (hash, before) => { const c = await newCtx({ pub: 1 }), p = await newPage(c); p.said = ''; p.on('dialog', async (d) => { p.said = d.message(); await d.accept(); }); if (before) await c.addInitScript(before); await p.goto(BASE + '/' + hash, { waitUntil: 'networkidle' }); return [c, p]; }, hashOf = (o) => '#plan=' + Buffer.from(JSON.stringify(o)).toString('base64url');
    let [c2, p2] = await open(link.slice(link.indexOf('#')));
    const b = await p2.evaluate(() => ({ plan: lastPlan, step: $('planner').hidden ? '' : stepNow, home: form.home, diet: form.diet, rule: form.rule, no: form.no.join(), goal: form.goal, kit: Object.keys(kit).join(), hash: location.hash, tick: $('okTick').checked, note: $('goalNote').textContent }));
    ok(!b.plan && b.step === 'goal' && b.home === 'KL' && b.diet === 'nonveg' && b.rule === 'halal' && b.no === 'mushroom' && !b.goal && b.kit === 'KL' && b.hash === '' && !b.tick && /Your goal and your body are not in the link/.test(b.note), 'the other phone takes the kitchen, asks for its own goal, body and health line, and shows no plan before', b.note);
    await p2.tap('#goalSeg [data-goal="lose"]'); await p2.tap('#sexSeg [data-sex="female"]'); await p2.fill('#age', '30'); await p2.fill('#weight', '47'); await p2.fill('#hFt', '5'); await p2.fill('#hIn', '5'); await p2.tap('.okline'); await p2.tap('#makeBtn'); await sleep(200);
    ok(await p2.evaluate(() => !lastPlan && $('stopBox').dataset.why === 'light'), 'so somebody too light for a cut does not get one from another person\'s link'); await c2.close();
    // links with numbers in them, as earlier versions made them or as somebody could write them
    const bad = []; for (const o of [{ h: 'PB', d: 'veg', r: 'none', g: 'lose', t: 900, p: 20, m: 5, v: [] }, { h: 'PB', d: 'veg', r: 'vegan', g: 'lose', t: 1200, p: 79, m: 62, n: ['soya', 'nuts', 'wheat'] }, { h: 'PB', d: 'veg', r: 'vrat', t: 4000, p: 1, vr: { 1: 1 }, plain: 0, body: { age: 30 } }, { h: 'PB', d: 'veg', r: 'none', ok: 1, age: 30, height: 160, weight: 80, sex: 'female', act: '1.2' }]) { const [c, p] = await open(hashOf(o)); const x = await p.evaluate(() => [!!lastPlan, localStorage.getItem('dietai_plan'), localStorage.getItem('dietai_me'), form.goal, form.rule, stepNow].join('|')); if (!/^false\|\|\|\|(none|vegan)\|goal$/.test(x)) bad.push(x); await c.close(); }
    ok(bad.length === 0, 'goal, calories, protein or a body written into a link by anybody: ignored, nothing is saved from them', bad.join(' // '));
    // a phone that already has a plan: its own body decides what the new kitchen means
    [c2, p2] = await open(hashOf({ h: 'GJ', d: 'veg', r: 'jain', t: 1200, g: 'lose' }), () => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('dietai_me', JSON.stringify({ ok: 1, sex: 'male', age: 40, height: 172, weight: 84, act: '1.375' })); localStorage.setItem('dietai_plan', JSON.stringify({ v: 4, home: 'PB', diet: 'nonveg', rule: 'none', vd: [], no: [], goal: 'lose', target: 1, sw: {}, put: {} })); } });
    ok(/state, food rules and kitchens from this link/.test(p2.said) && await p2.evaluate(() => lastPlan.home === 'GJ' && lastPlan.rule === 'jain' && lastPlan.goal === 'maintain' && lastPlan.target === lastPlan.tdee - lastPlan.tdee % 10 + (lastPlan.tdee % 10 >= 5 ? 10 : 0) && me.weight === 84), 'a phone with a plan is asked first; then the plan is worked out from its own body, and the cut ends with the Jain kitchen', p2.said); await c2.close();
    const cN = await newCtx({ pub: 1 }), pN = await newPage(cN); pN.on('dialog', (d) => d.dismiss()); await cN.addInitScript(() => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('dietai_plan', JSON.stringify({ v: 4, plain: 1, z: 2, home: 'PB', diet: 'veg', rule: 'none', vd: [], no: [], sw: {}, put: {} })); } }); await pN.goto(BASE + '/' + link.slice(link.indexOf('#')), { waitUntil: 'networkidle' }); ok(await pN.evaluate(() => lastPlan.home === 'PB' && lastPlan.diet === 'veg'), 'and whoever says no keeps what they have'); await cN.close();
    const [c3, p3] = await open(hashOf({ h: 'XX', d: 'veg', r: '<img>', t: 1500, p: 80 }));
    ok(await p3.evaluate(() => !lastPlan && /didn't open/.test($('toast').textContent)), 'a broken link is refused with a plain message'); await c3.close();
    await ctx.close();
  });
  await section('31 kitchens in 31 days', async () => {
    const F = require('../foods.js'), TOUR = require('./src/tour.js'), hits = [], combos = [['veg', 'none'], ['veg', 'jain'], ['veg', 'satvik'], ['veg', 'vegan'], ['egg', 'none'], ['egg', 'satvik'], ['egg', 'halal'], ['egg', 'sikh'], ['nonveg', 'none'], ['nonveg', 'satvik'], ['nonveg', 'halal'], ['nonveg', 'sikh']];
    ok(TOUR.length === 31 && new Set(TOUR.map((t) => t[0])).size === 31 && TOUR.every((t) => F.STATES[t[0]] && [t[1], t[2]].filter(Boolean).every((n) => F.DISHES.some((d) => d.t === n && d.st.includes(t[0])))), 'one state a day, and every dish is cooked in the state it stands for');
    combos.forEach(([diet, rule]) => TOUR.forEach((t) => { const tags = F.tagsFor(diet, false); if (!F.DISHES.some((d) => { if (!d.st.includes(t[0])) return false; const x = F.dish(d, rule); return x && tags.includes(x.g); })) hits.push([diet, rule, t[0]].join()); }));
    ok(hits.length === 0, 'every diet and food rule has a dish on each of the 31 days', hits.slice(0, 3).join(' ') || combos.length + ' kinds of home');
    const at = async (when, url, o) => { const c = await newCtx(), p = await newPage(c); await p.clock.install({ time: new Date(when) }); await p.goto(BASE + url, { waitUntil: 'networkidle' }); if (o) await p.evaluate((x) => { save('dietai_me', { ok: 1, sex: 'female', age: 34, height: 160, weight: 68, act: '1.375' }); save('dietai_plan', Object.assign({ v: 4, home: 'PB', diet: 'veg', rule: 'none', vd: [], no: [], goal: 'maintain', sw: {}, put: {}, from: {} }, x)); }, o); if (o) await p.reload({ waitUntil: 'networkidle' }); return [c, p]; };
    [ctx, page] = await at('2027-01-30T08:00:00+05:30', '/', { diet: 'nonveg' });
    const j = await page.evaluate(() => { const o = { shown: !$('tourToday').hidden, text: $('tourToday').innerText }; $('tourToday').querySelector('[data-tour]').click(); const s = selSlot; o.on = dayOf(TODAY).meals[s].t; o.from = $('now').querySelector('.from').textContent; eat(s); o.kit = Object.keys(kit); renderTour(); o.after = $('tourToday').innerText; return o; });
    ok(j.shown && /Day 30: Sikkim/.test(j.text) && j.on === 'Chicken thukpa' && /Sikkim/.test(j.from), 'on 30 January the Today page offers Sikkim, and one tap puts the dish on the plate', j.on + ', ' + j.from);
    ok(j.kit.join() === 'SK' && /Eaten\. Sikkim is on your map\./.test(j.after), 'a dish two states share fills the square of the state it was picked for', j.kit.join());
    await ctx.close();
    [ctx, page] = await at('2027-02-10T08:00:00+05:30', '/', { rule: 'jain' });
    const f = await page.evaluate(() => { kit = { KL: { d: 'x', i: TODAY - 9, c: 'g' } }; renderAll(); return { hidden: $('tourToday').hidden, box: $('tourBox').innerText }; });
    ok(f.hidden && /Your next kitchen/.test(f.box) && /Rajasthan/.test(f.box), 'after January it moves to the Kitchens page and offers the next state not eaten from', f.box.split('\n')[2] || f.box);
    await ctx.close();
    for (const [u, day, st] of [['/31-kitchens-in-31-days/', 'January', 'Gujarat'], ['/hi/31-din-31-rasoi/', 'जनवरी', 'गुजरात']]) {
      [ctx, page] = await at('2027-01-04T12:30:00+05:30', u);
      const g = await page.evaluate(() => ({ n: document.querySelectorAll('.tour li').length, d4: document.getElementById('d4').innerText, w: document.documentElement.scrollWidth, wa: document.querySelectorAll('.act a')[1].href, og: document.querySelector('meta[property="og:image"]').content, lang: document.documentElement.lang }));
      ok(g.n === 31 && g.d4.includes('4 ' + day) && g.d4.includes(st) && g.w <= 390 && /^https:\/\/wa\.me\/\?text=/.test(g.wa) && decodeURIComponent(g.wa).includes('https://dietai.in' + u) && (await page.request.get(BASE + new URL(g.og).pathname)).status() === 200, u + ': 31 days, the family invitation carries its own link, the preview picture exists', g.lang);
      await page.tap('.act .btn'); await page.waitForLoadState('networkidle');
      await page.tap('#regionSeg [data-region="north"]'); await page.tap('#stateSeg [data-state="PB"]'); await page.tap('#dietSeg [data-diet="veg"]'); await page.tap('#ruleSeg [data-rule="jain"]'); await page.tap('#ruleNext'); await page.tap('#goalSeg [data-goal="maintain"]'); await page.tap('#sexSeg [data-sex="female"]');
      await page.fill('#age', '41'); await page.fill('#weight', '60'); await page.fill('#hFt', '5'); await page.fill('#hIn', '3'); await page.tap('.okline'); await page.tap('#makeBtn'); await page.clock.runFor(4000);
      const k = await page.evaluate(() => ({ put: Object.values(lastPlan.put).includes('gujarati-thali'), from: Object.values(lastPlan.from || {}).join(), url: location.href, today: document.getElementById('tabToday').classList.contains('on') }));
      ok(k.put && k.from === 'GJ' && k.today && !/tour=1/.test(k.url), u + ': its button makes the plan and the day\u2019s dish is on the plate', k.from);
      await ctx.close();
    }
  });
  /* what is too small, too faint or too wide on the page as it stands now; nothing here is taken from the app */
  const LOOK = () => { const o = { wide: document.documentElement.scrollWidth - innerWidth, small: [], tap: [], low: [], noname: [] };
    const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.visibility !== 'hidden' && !e.closest('[hidden]'); }, rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number), lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    const bg = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x), b = rgb(c.backgroundColor); if (c.backgroundImage !== 'none') return null; if (b.length === 3 || b[3] > .95) return b; } return [255, 255, 255]; };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { const x = t.textContent.trim(), e = t.parentElement; if (!x || !e || /SCRIPT|STYLE/.test(e.tagName) || e.closest('svg') || !vis(e)) continue; const c = getComputedStyle(e), z = parseFloat(c.fontSize), f = rgb(c.color), b = bg(e); if (z < 14) o.small.push(z + ' ' + x.slice(0, 24)); if (b && (f.length === 3 || f[3] > .95)) { const m = lum(f), n = lum(b), k = (Math.max(m, n) + .05) / (Math.min(m, n) + .05); if (k < (z >= 24 || z >= 18.6 && +c.fontWeight >= 650 ? 3 : 4.5)) o.low.push(k.toFixed(1) + ' ' + x.slice(0, 24)); } }
    document.querySelectorAll('a[href],button,input,select,textarea,summary').forEach((e) => { if (!vis(e)) return; if (!(e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].textContent) || e.textContent || (e.querySelector('img') || {}).alt || '').trim()) o.noname.push(e.id || e.outerHTML.slice(0, 50)); if (e.tagName === 'A' && getComputedStyle(e).display === 'inline') return; const r = (e.closest('label') || e).getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) o.tap.push(Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 24)); }); return o; };
  /* the order score keeps its names to itself; its test hook gives them back */
  const inside = () => page.evaluate(() => { Object.assign(window, { $: (i) => document.getElementById(i), D: window.DietOrders }, window.__orders); });
  const lookOk = (r) => r.wide <= 0 && !r.small.length && !r.tap.length && !r.low.length && !r.noname.length, lookSay = (r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([, v]) => v.length || v > 0).map(([k, v]) => [k, v.slice ? v.slice(0, 4) : v])));
  await section('The food order score, by tapping', async () => {
    const eng = require('child_process').spawnSync('node', [path.join(__dirname, 'check-orders.js')], { encoding: 'utf8' }); ok(eng.status === 0, 'its reader and its sums pass their own checks (tools/check-orders.js)', (eng.stdout.trim().split('\n').pop() || '') + eng.stderr.slice(0, 200));
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); const bad = [], reqs = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); }); page.on('request', (q) => reqs.push(q.url() + ' ' + (q.postData() || '')));
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.evaluate(() => document.getElementById('ordered').scrollIntoView()); await Promise.all([page.waitForURL('**/my-orders/'), page.tap('#ordered a')]); await page.waitForLoadState('networkidle'); await inside(); ok(await page.evaluate(() => $('foods').children.length === 12 && $('sides').children.length === 8 && $('go').hidden), 'the first page leads to it: 11 dishes to tap, more on a tap, and eight things that go with them');
    const add = (i, w) => page.locator('#' + (w || 'foods') + ' .food .add').nth(i), bar = () => page.evaluate(() => [$('go').hidden, $('goSay').textContent, $('goBtn').getAttribute('aria-disabled')].join('|'));
    await add(0).tap(); const b1 = await bar(); await add(0).tap(); await add(0).tap(); await add(2).tap(); await add(3).tap(); const b2 = await bar(); await add(2, 'sides').tap(); await add(2).tap(); await page.locator('#foods .food').nth(2).locator('button').last().tap(); const b3 = await bar();
    ok(b1 === 'false|2 more meals to go|true' && b2 === 'false|5 orders|false' && /^false\|\d orders\|false$/.test(b3), 'a bar counts the orders and opens at three', [b1, b2, b3].join(' / ')); await sleep(100); const n0 = sent.length; await page.tap('#goBtn'); await sleep(1300);
    const r = await page.evaluate(() => ({ type: $('type').innerText, focus: document.activeElement === $('type'), score: S.a.score.value, again: D.analyse(readTaps().orders).score.value, top: $('top').innerText.replace(/\s+/g, ' '), one: $('one').innerText.replace(/\s+/g, ' '), pics: document.querySelectorAll('svg.myplate image').length, start: $('start').hidden, home: (document.querySelector('#homeBox a') || {}).href || '', kept: [localStorage.getItem('dietai_orders_last'), localStorage.getItem('dietai_orders_goal')].join() }));
    ok(r.start && r.focus && r.type.length > 3 && r.score === r.again && r.top.includes(r.score + ' out of 100') && r.pics >= 4 && r.kept === ',', 'the answer: a food type, the score that its own sums give, and the orders on one plate; nothing is kept', r.type + ', ' + r.score);
    ok(/The one change that lifts it most/.test(r.one) && new RegExp('from ' + r.score + ' to \\d+').test(r.one) && /Not a health check/.test(r.one), 'then the one change that lifts it most, and what the score is not', r.one.slice(0, 160));
    const ev = sent.slice(n0).filter((e) => e.event === 'week_cta_click'); ok(ev.length === 1 && JSON.stringify(ev[0].meta) === JSON.stringify({ what: 'orders', how: 'tap', n: 5 }) , 'counted: that a score was made, by tapping, from how many orders', JSON.stringify(ev.map((e) => e.meta)));
    const u = new URL(r.home); ok(/^\/$/.test(u.pathname) && [...u.searchParams.keys()].every((k) => /^(region|state|diet|utm_source)$/.test(k)) && u.hash === '#planner', 'the way to a home plan carries the region, what somebody eats and nothing else', u.search);
    ok((await page.evaluate(() => { document.querySelector('#one button').click(); return JSON.parse(localStorage.getItem('dietai_orders_goal') || '{}'); })).n === 3, 'the challenge for the next three orders is kept, but only on a tap'); await page.reload({ waitUntil: 'networkidle' }); await inside(); const g = await page.evaluate(() => [$('goalTop').hidden, $('goalTop').innerText.replace(/\s+/g, ' '), Object.keys(S.taps).length, $('go').hidden].join('|')); ok(/^false\|/.test(g) && /\|3\|false$|\|4\|false$/.test(g), 'and waits at the top on the next visit; the taps are still there in the same tab', g.slice(0, 120));
    await page.evaluate(() => { [...document.querySelectorAll('#goalTop button')].pop().click(); }); ok(await page.evaluate(() => $('goalTop').hidden && !localStorage.getItem('dietai_orders_goal')), 'one tap removes it');
    await page.tap('#goBtn'); await sleep(200); await page.tap('#shareBtn'); await page.waitForFunction(() => $('cardBtn').getAttribute('aria-disabled') === 'false', null, { timeout: 8000 }); const card = await page.evaluate(async () => { const i = $('cardImg'); await i.decode(); const c = document.createElement('canvas'); c.width = 108; c.height = 135; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 108, 135); const d = x.getImageData(0, 0, 108, 135).data, n = new Set(); for (let k = 0; k < d.length; k += 4) n.add((d[k] >> 4) + ',' + (d[k + 1] >> 4) + ',' + (d[k + 2] >> 4)); return { w: i.naturalWidth, h: i.naturalHeight, colours: n.size, alt: i.alt, on: $('cardScore').checked, score: S.a.score.value, note: $('cardNote').textContent }; });
    ok(card.w === 1080 && card.h === 1350 && card.colours > 60 && card.on === (card.score >= 50) && card.alt.includes('out of 100') === card.on && /Never what you paid, where or when/.test(card.note), 'the picture to share is drawn on the phone; under 50 it leaves the score out unless somebody wants it on', JSON.stringify(card).slice(0, 200));
    await page.evaluate(() => $('cardScore').click()); await sleep(900); ok(await page.evaluate((was) => $('cardImg').alt.includes('out of 100') !== was, card.on), 'one switch puts the score on or off'); await page.tap('#cardShut'); ok(await page.evaluate(() => !$('cardBox').open), 'Close closes it');
    ok(!/iryani|izza|osa\b|burger/i.test(reqs.filter((q) => !/\/food\/|\/my-orders\/(page|engine)\.js/.test(q)).join('\n')), 'no dish name is in any request'); ok(bad.length === 0, 'no error and no missing file', bad.slice(0, 3).join(' | ')); await ctx.close();
  });
  await section('The food order score, from a real list, and in Hindi', async () => {
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); const reqs = []; page.on('request', (q) => reqs.push(q.url() + ' ' + (q.postData() || ''))); await page.goto(BASE + '/my-orders/', { waitUntil: 'networkidle' }); await inside();
    await page.evaluate(() => { $('aiBox').open = true; }); await page.tap('#score'); ok(await page.evaluate(() => !$('msg').hidden && /Paste your AI app's answer first/.test($('msg').textContent) && document.activeElement === $('in')), 'an empty box says what to do');
    await page.evaluate(() => run(D.PROMPT)); ok(await page.evaluate(() => /That is our prompt, not the answer/.test($('msg').textContent)), 'our own prompt pasted back is told apart from an answer');
    const list = ['DIETAI ORDERS', '2026-12-20 21:35 | Swiggy | Zzmarker Dhaba | 1 x Butter Chicken; 3 x Butter Naan | 4321', '2026-12-18 13:10 | Zomato | Zzmarker Dosa | 1 x Masala Dosa; 1 x Filter Coffee | 180', '2026-12-15 20:05 | Swiggy | Zzmarker Pizza | 1 x Qqmarker Special | 640', '2026-12-12 20:40 | Zomato | Zzmarker House | 1 x Chicken Biryani; 1 x Coke | 340', '2026-12-09 19:55 | Blinkit | Zzmarker Store | 1 x Lays; 1 x Tomato 500 g; 1 x Amul Milk 1 L | 210', 'END | 5'].join('\n');
    await page.fill('#in', list); await page.tap('#score'); await sleep(500); const a = await page.evaluate(() => ({ shown: !$('res').hidden, unread: $('unread').hidden ? '' : $('unread').innerText.replace(/\s+/g, ' '), money: $('money').hidden ? '' : $('money').innerText.replace(/\s+/g, ' '), html: document.body.innerHTML.includes('<script>alert') }));
    ok(a.shown && /Qqmarker Special/i.test(a.unread) && /5,481/.test(a.money), 'a pasted list is read: a dish it does not know is asked about, and what the meals cost is added up', a.unread.slice(0, 90) + ' / ' + a.money.slice(0, 90));
    const s0 = await page.evaluate(() => S.a.score.value); await page.evaluate(() => { const q = document.querySelector('#unread select'); q.value = 'veg'; q.dispatchEvent(new Event('change', { bubbles: true })); }); const s1 = await page.evaluate(() => [S.a.score.value, $('unread').innerText.replace(/\s+/g, ' ')]); ok(s1[0] !== s0 && /Thanks, that's in the score now Change it here if it isn't right/.test(s1[1]), 'one answer brings that dish into the score, and can be changed', s0 + ' to ' + s1[0]);
    await page.evaluate(async () => { document.querySelectorAll('#res details').forEach((d) => { d.open = true; }); const no = /WhatsApp|ChatGPT|Claude|Gemini|Copy|Share|Send|Change my|Open/i; for (const b of [...document.querySelectorAll('#res button')]) if (b.isConnected && !no.test(b.textContent)) { b.click(); await new Promise((r) => setTimeout(r, 20)); } }); await sleep(300);
    const kept = await page.evaluate(() => Object.keys(localStorage).map((k) => k + '=' + localStorage.getItem(k)).join('\n') + Object.keys(sessionStorage).map((k) => k + '=' + sessionStorage.getItem(k)).join('\n')); ok(!/zzmarker|qqmarker|4321|4,321/i.test(reqs.join('\n') + kept), 'after every button on the page: no restaurant, dish or sum has left the phone, and none is stored on it', kept.slice(0, 160));
    await page.evaluate(() => { back(); $('in').value = ''; run('2026-12-20 | Swiggy | <img src=x onerror=window.hacked=1> | 1 x <b>Thali</b><script>window.hacked=1</scr' + 'ipt> | 200\n2026-12-19 | Swiggy | A | 1 x Dosa | 100\n2026-12-18 | Swiggy | A | 1 x Idli | 100'); }); await sleep(300); ok(await page.evaluate(() => !window.hacked && !document.querySelector('#res img[src="x"]')), 'text that tries to be code stays text'); await ctx.close();
    /* the line about sweets counts; the praise stands only where there is none at all */
    const SWEET = [['vada pav, coke\nveg biryani\nveg biryani\nveg biryani\nidli', 'One sugary drink in these 5 orders.', 'इन 5 ऑर्डर में एक मीठी ड्रिंक।'], ['veg burger, 2 coke\nveg biryani\nmasala dosa\nidli\nvada pav', '2 sugary drinks in these 5 orders.', 'इन 5 ऑर्डर में 2 मीठी ड्रिंक।'], ['noodles, gulab jamun\npizza\nvada pav\nvada pav\npizza', 'Only 1 of these 5 orders had a sweet, a sugary drink or a packet.', 'इन 5 में से सिर्फ़ 1 ऑर्डर में मीठा, मीठी ड्रिंक या पैकेट था।'], ['fried rice\nvada pav\nsamosa\naloo paratha', 'You go easy on sweets and sugary drinks.', 'मीठा और मीठी ड्रिंक कम हैं।']], said = [];
    for (const hi of [0, 1]) { ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.goto(BASE + (hi ? '/hi' : '') + '/my-orders/', { waitUntil: 'networkidle' }); await inside(); for (const x of SWEET) { const got = await page.evaluate((t) => { run(t); const g = document.querySelector('#one .good'); return S.a.best + '|' + (g ? g.textContent : ''); }, x[0]); if (got !== 'sweet|' + x[1 + hi]) said.push(got + ' for ' + x[0].replace(/\n/g, ' / ')); } await ctx.close(); }
    ok(said.length === 0, 'a cola in the orders is counted, not praised away; only a list with no sweet and no sugary drink gets the kind sentence', said.join(' || ').slice(0, 300));
    /* Hindi: nothing English left but the names of apps and dishes that people pasted */
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.goto(BASE + '/hi/', { waitUntil: 'networkidle' }); await page.evaluate(() => document.getElementById('ordered').scrollIntoView()); await Promise.all([page.waitForURL('**/hi/my-orders/'), page.tap('#ordered a')]); await page.waitForLoadState('networkidle');
    const LEFT = () => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); const x = document.body.cloneNode(true); x.querySelectorAll('script,style,pre,textarea,[lang=en],[hidden]').forEach((e) => e.remove()); const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT), all = []; let t; while ((t = w.nextNode())) all.push(t.textContent); /* the apps' own menu names stay as the apps write them */ return [...new Set((all.join(' ').match(/[A-Za-z][A-Za-z'-]{2,}/g) || []))].filter((w) => !/^(plugins|custom|connector|com|Diet|Swiggy|Zomato|Blinkit|Zepto|ChatGPT|Claude|Gemini|WhatsApp|English|dietai|Crisil|Roti|Rice|Rate|Instamart|orders|Your|https|MCP|Settings|Connectors|Dietary|Guidelines|for|Indians|ICMR-NIN|ICMR|NIN|plugin|food|ONDC|Google|PNG)$/i.test(w)); };
    const h1 = await page.evaluate(LEFT); for (const i of [0, 0, 1, 2, 4]) await page.locator('#foods .food .add').nth(i).tap(); await page.locator('#sides .food .add').nth(2).tap(); await page.tap('#goBtn'); await sleep(400); const h2 = await page.evaluate(LEFT); ok(h1.length === 0 && h2.length === 0, 'the Hindi page is in Hindi, before and after the answer', h1.concat(h2).slice(0, 8).join(', ')); await ctx.close();
  });
  await section('The food order score on every width, in the dark, and by keyboard', async () => {
    const f = []; for (const hi of ['', '/hi']) for (const dark of ['light', 'dark']) { ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.emulateMedia({ colorScheme: dark, reducedMotion: 'reduce' }); for (const w of [320, 360, 390, 768, 1280]) { await page.setViewportSize({ width: w, height: 800 }); await page.goto(BASE + hi + '/my-orders/', { waitUntil: 'networkidle' }); await inside(); const a = await page.evaluate(LOOK); await page.evaluate(() => { document.querySelectorAll('#start details').forEach((d) => { d.open = true; }); }); const a2 = await page.evaluate(LOOK); await page.evaluate(() => { S.taps = { biryani: 3, pizza: 1, burger: 1, cola: 1 }; start(readTaps(), 'tap'); }); await sleep(120); await page.evaluate(() => { document.querySelectorAll('#res details').forEach((d) => { d.open = true; }); }); const b = await page.evaluate(LOOK); await page.evaluate(() => run(D.SAMPLE, true)); await sleep(80); await page.evaluate(() => { document.querySelectorAll('#res details').forEach((d) => { d.open = true; }); }); const c = await page.evaluate(LOOK); [['start', a], ['steps', a2], ['answer', b], ['sample', c]].forEach(([n, r]) => { if (!lookOk(r)) f.push(`${hi || '/en'} ${dark} ${w} ${n} ${lookSay(r)}`); }); } await ctx.close(); }
    ok(f.length === 0, 'from 320 to 1280 px, light and dark, in both languages: no sideways scroll, no small or faint text, everything big enough for a thumb and with a name', f.slice(0, 4).join(' || '));
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.setViewportSize({ width: 1100, height: 800 }); await page.goto(BASE + '/my-orders/', { waitUntil: 'networkidle' }); await inside(); await page.evaluate(() => document.querySelector('#foods .add').focus()); await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await page.keyboard.press('Enter'); const n = await page.evaluate(() => S.taps.biryani); let hit = ''; for (let i = 0; i < 80 && hit !== 'goBtn'; i++) { await page.keyboard.press('Tab'); hit = await page.evaluate(() => document.activeElement.id); } const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'); await page.keyboard.press('Enter'); await sleep(200);
    ok(n === 3 && hit === 'goBtn' && ring && await page.evaluate(() => !$('res').hidden && document.activeElement.id === 'type'), 'by keyboard alone: three taps, the button, and the answer is read out first'); await page.evaluate(() => $('shareBtn').focus()); await page.keyboard.press('Enter'); await sleep(300); await page.keyboard.press('Escape'); ok(await page.evaluate(() => !$('cardBox').open && document.activeElement.id === 'shareBtn'), 'Escape closes the card and goes back to where one was'); await ctx.close();
    const fit = []; for (const [w, h, hi] of [[390, 700, '/hi'], [390, 700, ''], [430, 880, ''], [820, 1180, '/hi'], [1280, 660, '']]) { ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await page.setViewportSize({ width: w, height: h }); await page.goto(BASE + hi + '/my-orders/', { waitUntil: 'networkidle' }); await inside(); await page.evaluate(() => { S.taps = { biryani: 3, pizza: 1, burger: 1 }; start(readTaps(), 'tap'); $('shareBtn').click(); }); await page.waitForFunction(() => $('cardBtn').getAttribute('aria-disabled') === 'false' && $('cardImg').complete && $('cardImg').getBoundingClientRect().width > 0, null, { timeout: 8000 }); const r = await page.evaluate(() => { const d = $('cardBox'), i = $('cardImg').getBoundingClientRect(); return [d.scrollHeight - d.clientHeight, d.scrollWidth - d.clientWidth, Math.round(i.width), Math.abs(i.height / i.width - 1.25) < .02]; }); if (r[0] > 1 || r[1] > 1 || r[2] < 240 || !r[3]) fit.push(w + 'x' + h + hi + ' ' + r.join()); await ctx.close(); } ok(fit.length === 0, 'the window with the picture shows everything at once, on phones, a tablet and a computer', fit.join(' | '));
  });
  await section('No tricks: what the yearly self-audit rests on', async () => {
    const dir = '/tmp/dietai-seller', cp = require('child_process'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const b = cp.spawnSync('bash', [path.join(__dirname, 'build.sh')], { env: Object.assign({}, process.env, { OUT: dir, SELLER: 'test' }), encoding: 'utf8' }); const at = (r, f) => { try { return fs.readFileSync(path.join(r, f), 'utf8'); } catch (e) { return ''; } }, words = (h) => h.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const all = ['index.html', 'hi/index.html', 'my-orders/index.html', 'hi/my-orders/index.html', 'policies/index.html'].concat(GUIDES.concat(HINDI).map((g) => g + '/index.html')), hurry = /hurry|(?<!instead of )only today|today only|last chance|few left|limited (time|offer|seats)|offer ends|ends (in|tonight|soon)|don.t miss|act now|selling fast|जल्दी कीजिए|आख़िरी मौका|सीमित समय|ऑफ़र ख़त्म/i, said = all.map((f) => [f, (words(at(ROOT, f)).match(hurry) || [])[0]]).filter((x) => x[1]); ok(said.length === 0 && all.every((f) => at(ROOT, f).length > 5000), all.length + ' pages: nothing hurries anybody', said.join(' | '));
    ok(b.status === 0 && all.every((f) => { const h = at(dir, f); return /href="\/self-audit\/"/.test(h) && /href="\/policies\/#seller"/.test(h); }), 'with the seller\'s facts filled in, every page links to who runs Diet AI and to the self-audit certificate', b.stderr.slice(0, 100)); const pol = words(at(dir, 'policies/index.html')), cert = words(at(dir, 'self-audit/index.html'));
    ok(/Who runs Diet AI Test Seller Private Limited A company registered in India, CIN U0+HR2026PTC0+\. Address: 1 Test Road/.test(pol) && /help@example\.com/.test(pol) && /Test Person, Grievance officer/.test(pol) && /Within 48 hours/.test(pol) && /within one month/.test(pol) && /1915/.test(pol) && !/DIETAI Pvt Ltd/.test(pol), 'name, address, email, phone, the person for complaints, 48 hours, one month and the consumer helpline');
    ok(/Dark Patterns, 2023/.test(cert) && /31 December 2026/.test(cert) && /due by 31 December 2027/.test(cert) && /31 दिसंबर 2026/.test(cert) && (cert.match(/<li>/g) || at(dir, 'self-audit/index.html').match(/<li><b>/g) || []).length === 13, 'the certificate names the guidelines, the day, who signed, the next check, and all 13 patterns');
    ok(![at(ROOT, 'index.html'), at(ROOT, 'policies/index.html'), at(ROOT, 'my-orders/index.html')].some((h) => /self-audit|id="seller"|\{\{s:/.test(h)) && !fs.existsSync(path.join(ROOT, 'self-audit')) || require('./src/seller.js').ready, 'and until those facts are there, no page claims anything of it');
    /* nothing ticked beforehand, nothing that pops up or asks again */
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); let dialogs = 0; page.on('dialog', (d) => { dialogs++; d.dismiss(); }); const tick = []; for (const u of ['/', '/hi/', '/my-orders/', '/policies/']) { await page.goto(BASE + u, { waitUntil: 'networkidle' }); tick.push(await page.evaluate(() => [...document.querySelectorAll('input[type=checkbox],input[type=radio]')].filter((x) => x.checked).length)); }
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { tab: 'today' }); const over = []; for (let i = 0; i < 4; i++) { await page.reload({ waitUntil: 'networkidle' }); await sleep(400); over.push(await page.evaluate(() => [...document.querySelectorAll('dialog[open],[role=dialog]')].filter((d) => d.offsetParent !== null || getComputedStyle(d).position === 'fixed' && !d.hidden && d.getBoundingClientRect().height > 0).length + ($('planner').hidden ? 0 : 1))); }
    ok(tick.join() === '0,0,0,0' && over.join() === '0,0,0,0' && dialogs === 0, 'nothing is ticked beforehand, and four visits in a row open no window over the page', tick.join() + ' / ' + over.join());
    await page.evaluate(() => openTab('week')); await sleep(300); const buy = await page.evaluate(() => { const o = $('offer'), n = $('payNote').innerText.replace(/\s+/g, ' '), z = [...$('payNote').querySelectorAll('dt,dd')].map((e) => parseFloat(getComputedStyle(e).fontSize)); return { n, z: Math.min(...z), near: Math.abs($('payNote').getBoundingClientRect().top - $('payBtn').getBoundingClientRect().bottom), b: $('payBtn').innerText }; });
    ok(/₹99, once/.test(buy.n) && /Renews Never/.test(buy.n) && /Money back In full/.test(buy.n) && /Sold by/.test(buy.n) && buy.z >= 15 && buy.near < 60 && /₹99/.test(buy.b), 'price, no renewal, refund and seller stand right under the button, in ordinary letters', buy.z + ' px, ' + Math.round(buy.near) + ' px away'); await ctx.close();
  });
  await section('Accounts: one touch, no password, and a box the server cannot open', async () => {
    const passkey = async (pg) => { const c = await pg.context().newCDPSession(pg); await c.send('WebAuthn.enable'); const { authenticatorId } = await c.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } }); return { c, id: authenticatorId }; };
    ctx = await newCtx({ all: 1 }); page = await newPage(ctx);
    const reqs = []; page.on('request', (r) => reqs.push(r.url() + ' ' + (r.postData() || '')));
    const a1 = await passkey(page);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 36, 161, 66.4, { home: 'RJ', rule: 'jain', sex: 'female', tab: 'today' });
    await page.waitForFunction(() => acctOn && acctCh, null, { timeout: 6000 });
    ok(!(await page.isVisible('#askBox')), 'nobody is asked for an account before there is something to keep');
    await page.evaluate(() => { eat(0); }); await sleep(1300); await page.evaluate(() => { eat(1); }); await sleep(1300); await page.evaluate(() => { eat(2); }); await sleep(1500);
    ok(await page.isVisible('#askBox') && /3 plates/.test(await page.textContent('#askText')), 'after the third plate the offer appears, saying what would be lost', await page.textContent('#askText'));
    await page.tap('#askNo'); ok(!(await page.isVisible('#askBox')), '"Not now" puts it away');
    await page.tap('.tabbar [data-tab="me"]'); await page.tap('#acctBtn');
    await page.waitForFunction(() => !!ACCT, null, { timeout: 8000 }).catch(() => {});
    ok(await page.evaluate(() => !!ACCT && !document.getElementById('acctOut').hidden && document.getElementById('acctBtn').hidden), 'one touch makes the account');
    const row = db.sqlite.prepare('SELECT * FROM acct').all(), k = await page.evaluate(() => ACCT.k), all = reqs.join('\n');
    ok(row.length === 1 && row[0].alg === -7 && !/jain|"RJ"|kcal|66\.4|litti|roti/.test(JSON.stringify(row[0]) + Buffer.from(row[0].box.split('.')[1], 'base64url').toString('latin1')), 'the server holds a public key and a locked box, nothing readable', 'box of ' + row[0].box.length + ' letters');
    ok(!all.includes(k) && !all.includes(Buffer.concat([Buffer.from([1]), Buffer.from(k, 'base64url')]).toString('base64url')), 'the key to the box is in no request');
    ok(!/jain|66\.4|"RJ"/.test(all), 'neither are the food rule, the state or the weight');
    // the same passkey on a second phone
    const { credentials } = await a1.c.send('WebAuthn.getCredentials', { authenticatorId: a1.id });
    const cB = await newCtx({ all: 1 }), pB = await newPage(cB), a2 = await passkey(pB);
    await a2.c.send('WebAuthn.addCredential', { authenticatorId: a2.id, credential: Object.assign({}, credentials[0], { rpId: 'localhost' }) });
    await pB.goto(BASE + '/', { waitUntil: 'networkidle' }); await pB.waitForFunction(() => acctOn && acctCh, null, { timeout: 6000 });
    ok(await pB.isVisible('#haveBtn'), 'a new phone offers "I already have a plan" on the first page');
    await pB.tap('#haveBtn'); await pB.waitForFunction(() => !$('planner').hidden && stepNow === 'goal', null, { timeout: 8000 }).catch(() => {});
    const A = await page.evaluate(() => ({ t: lastPlan.target, k: Object.keys(kit).sort().join(), n: count(TODAY) })), B = await pB.evaluate(() => ({ home: form.home, rule: form.rule, plan: lastPlan, k: Object.keys(kit).sort().join(), n: count(TODAY), age: $('age').value, goal: form.goal, note: $('goalNote').textContent }));
    ok(B.home === 'RJ' && B.rule === 'jain' && !B.plan && B.k === A.k && B.n === 3 && B.age === '' && !B.goal && /never in the account/.test(B.note), 'one touch there brings the food rule, the kitchens and the plates; the goal and the body are asked on this phone', JSON.stringify(B));
    await fill(pB, 36, 161, 66.4, { home: 'RJ', rule: 'jain', sex: 'female', tab: 'today' }); ok(await pB.evaluate(() => lastPlan.target) === A.t && await pB.evaluate(() => count(TODAY) === 3), 'and then her plan is the same as on the first one');
    // both phones move on
    await pB.evaluate(() => { eat(3); }); await sleep(1300); await pB.evaluate(() => acctSync()); await page.evaluate(() => { kit.PB = { d: 'x', i: TODAY, c: 'r' }; return acctSync(); }); await sleep(300);
    ok(await page.evaluate(() => count(TODAY) === 4 && !!kit.PB), 'an old phone that saves later gets the newer plates first and adds its own');
    await pB.evaluate(() => { ACCT.at = 0; acctPull(); }); await sleep(500);
    ok(await pB.evaluate(() => !!kit.PB), 'and the other phone catches up');
    // things that must not work
    const O = { origin: 'http://localhost:8099' }, ses = await page.evaluate(() => ACCT.s), rowId = row[0].id;
    let x = await call('/acct/load', { session: ses.slice(0, -1) + (ses.endsWith('a') ? 'b' : 'a') }, O); ok(x.status === 401, 'an edited session is refused');
    x = await call('/acct/load', { session: ses.replace(rowId, (rowId[0] === 'A' ? 'B' : 'A') + rowId.slice(1)) }, O); ok(x.status === 401, 'a session cannot be moved to another account');
    x = await call('/acct/save', { session: ses, box: '<script>', rev: 1 }, O); ok(x.status === 400, 'only a locked box can be saved');
    x = await call('/acct/save', { session: ses, box: 'A'.repeat(20) + '.' + 'B'.repeat(17000), rev: 1 }, O); ok(x.status === 400, 'and not an oversized one');
    const cap = await pB.evaluate(async () => { const c = (await payApi('/acct/start')).challenge, cr = await navigator.credentials.get({ publicKey: { challenge: toBytes(c), rpId: 'localhost', userVerification: 'required' } }), r = cr.response; return { id: cr.id, ad: bytesTo64(r.authenticatorData), cdj: bytesTo64(r.clientDataJSON), sig: bytesTo64(r.signature) }; });
    x = await call('/acct/in', cap, { origin: 'https://evil.example' }); ok(x.status === 400 && x.data.error === 'wrong_site', 'a signature made for another site is refused');
    x = await call('/acct/in', cap, O); ok(x.status === 200 && !!x.data.box, 'the same signature works once on the right site');
    x = await call('/acct/in', cap, O); ok(x.status === 400 && x.data.error === 'challenge_expired', 'and never a second time');
    const c2 = (await call('/acct/start', {}, O)).data.challenge, cdj2 = Buffer.from(JSON.stringify({ type: 'webauthn.get', challenge: c2, origin: 'http://localhost:8099', crossOrigin: false })).toString('base64url');
    x = await call('/acct/in', Object.assign({}, cap, { cdj: cdj2 }), O); ok(x.status === 400 && x.data.error === 'bad_signature', 'an old signature on a new challenge is refused');
    x = await call('/acct/load', { session: ses }, { origin: 'https://evil.example', env: Object.assign({}, ENV, { RAZORPAY_KEY_ID: 'rzp_live_x' }) }); ok(x.status === 403, 'with live keys only dietai.in may call it');
    ok(!Object.keys(await (async () => (await call('/acct/toString', {}, O)))().then((y) => y.data)).includes('ok'), 'no hidden doors in the route table');
    // leaving
    await page.evaluate(() => { window.confirm = () => true; acctDelete(); }); await sleep(500);
    ok(db.sqlite.prepare('SELECT COUNT(*) n FROM acct').get().n === 0 && await page.evaluate(() => !ACCT && !!lastPlan), 'deleting removes the row on the server and keeps the plan on the phone');
    await cB.close(); await ctx.close();
    // a server without accounts, or a phone without passkeys, shows nothing at all
    ctx = await newCtx({ all: 1 }); page = await newPage(ctx); await page.route(WORKER + '/api/health', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"payments":{"configured":false}}' })); await passkey(page);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await sleep(1600); await fill(page, 36, 161, 66, { tab: 'today' }); await page.evaluate(() => { openTab('me'); });
    ok(!(await page.isVisible('#acctBox')) && await page.isVisible('#linkBox'), 'until the server is updated the account stays hidden and the private link is offered');
    await ctx.close();
    ctx = await newCtx({ pub: 1 }); page = await newPage(ctx); await passkey(page); const asked = []; page.on('request', (q) => { if (/\/acct\//.test(q.url())) asked.push(q.url()); }); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 36, 161, 66, { tab: 'today' }); await page.evaluate(() => { for (let s = 0; s < 4; s++) eat(s); openTab('me'); }); await sleep(1600);
    ok(await page.evaluate(() => !document.getElementById('acctBox') && !document.getElementById('askBox') && !document.getElementById('haveBtn') && typeof acctNew === 'undefined' && !/passkey/i.test(document.documentElement.innerHTML)) && asked.length === 0, 'the site as it goes live has no account in it at all, not even its code, also when the server would allow one'); await ctx.close();
  });
  await section('Pictures to share', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await fill(page, 30, 170, 72, { home: 'WB', diet: 'nonveg', tab: 'today' });
    const r = await page.evaluate(async () => { kit.WB = { d: 'macher-jhol-and-bhaat', i: 1, c: 'y' }; const one = async (f) => { const b = await f(), bm = await createImageBitmap(b), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 997) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return { type: b.type, w: c.width, h: c.height, kb: Math.round(b.size / 1024), colours: s.size }; }; const o = []; for (const s of [0, 1, 2, 3]) { selSlot = s; o.push(await one(plateImage)); } return o.concat(await one(mapImage)); });
    ok(r.every((x) => x.type === 'image/png' && x.w === 1080 && x.h === 1350) && r.slice(0, 4).every((x) => x.colours > 40) && r[4].colours > 12, 'a picture of each meal\'s plate, and of the map, is drawn', JSON.stringify(r));
    await ctx.close();
  });
  await section('Hindi page', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/hi/', { waitUntil: 'networkidle' });
    const land = await page.evaluate(() => ({ lang: document.documentElement.lang, canon: document.querySelector('link[rel=canonical]').href, alt: [...document.querySelectorAll('link[hreflang]')].map((l) => l.hreflang).join(), t: document.querySelector('.firstvisit#x, main').innerText }));
    ok(land.lang === 'hi' && land.canon === 'https://dietai.in/hi/' && land.alt === 'en-IN,hi-IN,x-default', 'marked as Hindi for browsers and search engines');
    await page.evaluate(() => { openSetup({ keep: 1 }); });
    const q = await page.evaluate(() => { const o = []; for (const s of STEPS) { form.home = form.home || 'GJ'; form.diet = 'nonveg'; showStep(s); o.push(document.querySelector('.step[data-step="' + s + '"]').innerText); } closeSetup(); return o.join('\n'); });
    await fill(page, 34, 160, 68, { home: 'GJ', rule: 'jain', sex: 'female', tab: 'today' });
    const app = await page.evaluate(() => { const o = []; for (const t of ['today', 'week', 'kitchens', 'me']) { openTab(t); o.push(document.getElementById('app').innerText); } return o.join('\n'); });
    const words = (s) => [...new Set((s.replace(/https?:\S+/g, '').match(/[A-Za-z][A-Za-z'-]+/g) || []).filter((w) => !/^(Diet|AI|WhatsApp|Razorpay|UPI|GPay|PhonePe|Paytm|PDF|Payment|ID|pay|English|Mifflin-St|Jeor|ChatGPT|kg|SMS|Plus|Autopay|Test|Seller|DIETAI|Contact|Us|Pvt|Ltd|help|example|com|XXXXXXXXXXXXXX|[A-Z]{2})$/.test(w)))];
    ok(words(land.t).length === 0, 'first page: no English left in it', words(land.t).slice(0, 12).join(' '));
    ok(words(q).length === 0, 'questions: no English left in them', words(q).slice(0, 12).join(' '));
    ok(words(app).length === 0, 'the four tabs: no English left in them', words(app).slice(0, 12).join(' '));
    await ctx.close();
  });
  await section('Easy to read and reach', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    for (const u of ['/', '/hi/']) for (const w of [320, 360, 390, 768, 1280]) {
      await page.setViewportSize({ width: w, height: 760 }); await page.goto(BASE + u, { waitUntil: 'networkidle' });
      const a = await page.evaluate(() => document.documentElement.scrollWidth);
      await fill(page, 34, 160, 68, { home: 'GJ', rule: 'jain', sex: 'female', tab: 'today' });
      const b = await page.evaluate(() => { const o = []; for (const t of ['today', 'week', 'kitchens', 'me']) { openTab(t); o.push(document.documentElement.scrollWidth); } localStorage.clear(); return Math.max(...o); });
      if (a > w || b > w || w === 1280) ok(a <= w && b <= w, `${u} fits from 320 to ${w} px wide`, `${a}, ${b}`);
    }
    await page.setViewportSize({ width: 390, height: 844 }); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { tab: 'today' });
    const r = await page.evaluate(() => {
      const name = (e) => (e.getAttribute('aria-label') || '').trim() || (e.labels && e.labels[0] ? e.labels[0].textContent.trim() : '') || (e.getAttribute('aria-labelledby') ? document.getElementById(e.getAttribute('aria-labelledby')).textContent : '') || e.textContent.trim();
      const out = { noname: [], small: [], pressed: 0, contrast: [] };
      const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }, rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const bgOf = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > 0.9) return c.slice(0, 3); } return [255, 255, 255]; };
      for (const t of ['today', 'week', 'kitchens', 'me']) { openTab(t);
        document.querySelectorAll('button,input,select,a').forEach((e) => { if (!e.offsetParent) return; if (!name(e)) out.noname.push(e.id || e.outerHTML.slice(0, 60)); const b = e.getBoundingClientRect(); if (e.tagName === 'BUTTON' && (b.width < 32 || b.height < (e.closest('.tiles') ? 36 : 40))) out.small.push((e.id || e.textContent.slice(0, 20)) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); });
        document.querySelectorAll('p,h2,h3,b,span,li,button,small,label').forEach((e) => { if (!e.offsetParent || !e.textContent.trim() || e.children.length || e.closest('.locked')) return; const s = getComputedStyle(e), a = lum(rgb(s.color).slice(0, 3)), z = lum(bgOf(e)), c = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 650); if (c < (big ? 3 : 4.5)) out.contrast.push(e.textContent.trim().slice(0, 20) + ' ' + c.toFixed(1)); }); }
      out.pressed = [...document.querySelectorAll('#regionSeg button,#dietSeg button,#goalSeg button,#sexSeg button,#meals4 button,#msgLang button')].filter((b) => !b.hasAttribute('aria-pressed')).length;
      return out;
    });
    ok(r.noname.length === 0, 'every button, field and link has a name for screen readers', r.noname.slice(0, 4).join(' | '));
    ok(r.small.length === 0, 'buttons are big enough for a thumb', [...new Set(r.small)].slice(0, 6).join(', '));
    ok(r.contrast.length === 0, 'text stands out from its background (WCAG AA)', [...new Set(r.contrast)].slice(0, 6).join(', '));
    ok(r.pressed === 0, 'choices say whether they are chosen');
    await ctx.close();
  });
  await section('Printing the paid week', async () => {
    ctx = await newCtx(); await ctx.addInitScript((t) => { localStorage.setItem('dietai_unlock', JSON.stringify({ t, v: Date.now() })); }, paidToken);
    page = await newPage(ctx); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { home: 'PB' });
    await page.evaluate(() => { let n = 0; window.print = () => { n++; }; printPack(); }); await page.emulateMedia({ media: 'print' }); await page.setViewportSize({ width: 703, height: 1046 }); await sleep(400);
    const p = await page.evaluate(() => { const shown = (s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length > 0); return { leaks: ['.bar', '.tabbar', 'footer', '#payBtn', '#restoreBox', '.weekacts', '#tabToday', '.firstvisit', '.noprint'].filter(shown), week: [...document.querySelectorAll('#printWeek tbody tr')].filter((e) => e.getClientRects().length && e.querySelectorAll('td svg').length === 4).length, once: !shown('#weekOut .daycard'), head: shown('#printHead'), gro: shown('.gro'), ink: getComputedStyle(document.querySelector('#printWeek b')).color, tick: shown('.gro input'), high: document.getElementById('printWeek').offsetHeight }; });
    ok(p.leaks.length === 0 && p.week === 7 && p.once && p.head && p.gro && p.tick && p.high < 992, 'the week fits one page, the grocery list has its boxes, no buttons or offers', p.leaks.join(', ') || p.high + ' of 1000 points high');
    const pages = {}; for (const [home, diet, rule, target, n] of [['KL', 'nonveg', 'none', 1800, 0], ['AP', 'veg', 'satvik', 1400, 0], ['AS', 'nonveg', 'none', 2100, 5], ['MH', 'veg', 'vegan', 2000, 0], ['pan', 'egg', 'none', 1700, 2], ['TN', 'veg', 'none', 3200, 3]]) pages[home] = await page.evaluate(([home, diet, rule, target, n]) => { lastPlan = Object.assign({}, lastPlan, { home, diet, rule, target, protein: Math.round(target * .045), put: {}, sw: {} }); fam = { on: TODAY, at: 1, p: Array.from({ length: n }, (x, k) => ({ n: 'Person ' + k, z: k % 4, v: k % 2 })) }; renderAll(); printPack(); return document.getElementById('printWeek').offsetHeight; }, [home, diet, rule, target, n]);
    ok(Object.values(pages).every((x) => x < 1000), 'and so it does for six very different homes', JSON.stringify(pages));
    await ctx.close();
  });
  await section('Works without internet after the first visit', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await fill(page, 34, 160, 68, { tab: 'today' });
    await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; await new Promise((r) => setTimeout(r, 800)); });
    await page.reload({ waitUntil: 'networkidle' }); await ctx.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await sleep(500);
    ok(await page.evaluate(async () => { const im = [...document.querySelectorAll('#reel image')].map((x) => x.getAttribute('href')), ok_ = await Promise.all(im.map((u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); i.src = u; }))); return typeof F === 'object' && document.body.classList.contains('home') && im.length > 8 && ok_.every(Boolean); }), 'today\'s four plates open with no internet, pictures included');
    await ctx.setOffline(false); await ctx.close();
  });
  await section('Guide pages', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    ok(OLD_PAGES.every((s) => GUIDES.includes(s)), 'every address Google already knows still exists');
    const sm = await (await page.request.get(BASE + '/sitemap.xml')).text(), titles = {}, descs = {}, bad = []; let small = 0;
    const BANNED = [/dietitians use/i, /safe minimum/i, /exact calorie/i, /AI nutrition coach/i, /healthy weight/i, /ideal weight-loss/i, /keeps you full longer/i, /guarantee/i, /cure/i, /detox/i, /burns? fat/i, /clinically/i, /doctor-approved/i, /superfood/i, /—/];
    for (const slug of GUIDES.concat(HINDI)) {
      const r = await page.goto(`${BASE}/${slug}/`, { waitUntil: 'domcontentloaded' });
      const i = await page.evaluate(() => { const ld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent), f = ld.find((x) => x['@type'] === 'FAQPage'), vis = [...document.querySelectorAll('.g details')].map((d) => [d.querySelector('summary').textContent, d.querySelector('div').textContent]);
        return { faq: f.mainEntity.length === vis.length && f.mainEntity.every((q, k) => q.name === vis[k][0] && q.acceptedAnswer.text === vis[k][1]), junk: /NaN|undefined|\[object|\[[kpau] /.test(document.body.innerText), canon: document.querySelector('link[rel=canonical]').href, title: document.title, desc: document.querySelector('meta[name=description]').content, h1: document.querySelectorAll('h1').length, wide: document.documentElement.scrollWidth, cta: document.querySelector('.act .btn').getAttribute('href'),
          days: [...document.querySelectorAll('table')].filter((t) => t.tFoot).map((t) => ({ cap: t.caption.textContent, tot: +t.tFoot.querySelector('.n').textContent.replace(/,/g, ''), sum: [...t.tBodies[0].rows].reduce((s, x) => s + +x.querySelector('.n').textContent.replace(/,/g, ''), 0) })), head: [...document.querySelectorAll('h2')].map((x) => x.textContent).join(' ') }; });
      const html = await r.text(), hits = BANNED.filter((x) => x.test(html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '')));
      const week = /7-day diet chart at|7 दिन का डाइट चार्ट,/.test(i.head) ? 7 : 3; // a page that promises a week holds seven days
      const K = +((i.head.match(/at ([\d,]+) kcal/) || i.head.match(/([\d,]+) कैलोरी के तीन/) || i.head.match(/7 दिन का डाइट चार्ट, ([\d,]+) कैलोरी/) || [])[1] || '0').replace(/,/g, ''), okDays = i.days.every((d, k) => d.sum === d.tot) && (!K || (week < 7 || i.days.length >= 7) && i.days.slice(0, week).every((d) => Math.abs(d.tot - K) <= K * 0.05));
      if (K && K <= 1500) { const top = await page.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => x.tFoot), r = document.createRange(); r.setStart(document.body, 0); r.setEndBefore(t); return r.toString(); }); if (!/under 18, pregnant or breastfeeding[\s\S]*BMI is under 23|BMI is under 23[\s\S]*under 18, pregnant or breastfeeding|18 से कम है, जो गर्भवती हैं या स्तनपान कराती हैं, या जिनका BMI 23 से कम है/.test(top)) bad.push(slug + ' shows a small day before it says who it is not for'); small++; }
      if (titles[i.title] || descs[i.desc]) bad.push(slug + ' repeats a title'); titles[i.title] = descs[i.desc] = 1;
      if (!(r.status() === 200 && i.faq && !i.junk && i.canon === `https://dietai.in/${slug}/` && i.h1 === 1 && i.wide <= 390 && okDays && hits.length === 0 && sm.includes(`https://dietai.in/${slug}/`) && i.title.length <= 75 && i.desc.length <= 175)) bad.push(slug + ' ' + JSON.stringify({ s: r.status(), faq: i.faq, junk: i.junk, h1: i.h1, w: i.wide, okDays, hits: hits.map(String), t: i.title.length, d: i.desc.length }));
    }
    ok(bad.length === 0, `${GUIDES.length + HINDI.length} pages: one heading, own title, questions match the search markup, day totals add up and land on the promised number, no loose claims`, bad.slice(0, 4).join(' || '));
    ok(small >= 20, 'every page with a small example says above it who it is not for', small + ' pages');
    for (const [slug, want] of [['bengali-diet-plan', { home: 'WB' }], ['jain-diet-plan', { rule: 'jain', diet: 'veg' }], ['south-indian-diet-plan', { home: 'south' }], ['halal-indian-diet-plan', { diet: 'nonveg' }], ['indian-diet-plan-for-weight-gain', { goal: 'gain' }]]) {
      await page.goto(`${BASE}/${slug}/`, { waitUntil: 'domcontentloaded' }); await page.tap('.act .btn'); await page.waitForLoadState('networkidle');
      const f = await page.evaluate(() => ({ open: !document.getElementById('planner').hidden, form }));
      ok(f.open && Object.keys(want).every((k) => f.form[k] === want[k]), `/${slug}/: the button opens the questions, already answered`, JSON.stringify(want));
    }
    const jv = []; for (const g of ['jain-diet-plan', 'vegan-indian-diet-plan']) { await page.goto(`${BASE}/${g}/`, { waitUntil: 'domcontentloaded' }); jv.push(await page.evaluate((j) => (j ? /A 7-day diet chart at 2,000 kcal/.test(document.body.innerText) && /about 2,000 kcal a day\. Your needs may differ\. Diet AI does not offer calorie-reduced Jain plans until a dietitian has read them\./.test(document.body.innerText) : /Three days at 2,000 kcal/.test(document.body.innerText) && /An ordinary day for many adults, not a diet/.test(document.body.innerText)) && !/weight loss|lose weight|1,500 kcal/i.test(document.querySelector('.act').innerText + document.title + document.querySelector('meta[name=description]').content), g === 'jain-diet-plan')); }
    const wk = []; for (const [g, n, warn] of [['indian-diet-plan-for-weight-loss', 1500, /For many men and taller or more active adults, 1,500 kcal may be too little/], ['jain-diet-plan', 2000, /Your needs may differ/], ['hi/vajan-ghatane-ka-diet-plan', 1500, /1,500 कैलोरी बहुत कम हो सकती है/]]) { await page.goto(`${BASE}/${g}/`, { waitUntil: 'domcontentloaded' });
      const r = await page.evaluate(() => { const t = [...document.querySelectorAll('table')].filter((x) => x.tFoot).slice(0, 7), names = [], small = []; t.forEach((x) => [...x.tBodies[0].rows].forEach((y) => { const c = y.cells[1].cloneNode(true); small.push(c.querySelector('small').textContent); c.querySelectorAll('small,b.m').forEach((z) => z.remove()); names.push(c.textContent.trim()); })); return { t: document.body.innerText, days: t.length, names, small, prot: t.map((x) => parseInt(x.tFoot.querySelectorAll('.n')[1].textContent, 10)) }; });
      const most = Math.max(...Object.values(r.names.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {}))), root = g.startsWith('jain') ? r.names.concat(r.small).filter((x) => /onion|garlic|potato|aloo|carrot|radish|beet|ginger/i.test(x) && !/no onion|without onion/i.test(x)) : [];
      if (!(r.days === 7 && r.names.length === 28 && most <= 2 && warn.test(r.t) && root.length === 0 && r.prot.every((p) => p >= n * 0.14 / 4))) wk.push(g + ' ' + JSON.stringify({ d: r.days, n: r.names.length, most, warn: warn.test(r.t), root, prot: r.prot })); }
    ok(wk.length === 0, 'the three guides that promise 7 days hold 28 meals, no meal more than twice, protein in every day, the warning above the small week, no root in the Jain one', wk.join(' || '));
    ok(jv.join() === 'true,true' && !GUIDES.some((g) => /vrat|navratri/.test(g)) && (await page.request.get(BASE + '/navratri-vrat-diet-plan/')).status() === 404, 'the Jain and vegan guides show ordinary days, not small ones, and there is no page of fasting plans');
    await page.goto(BASE + '/indian-food-calorie-chart/', { waitUntil: 'domcontentloaded' }); await page.fill('#q', 'rajma');
    ok(await page.evaluate(() => { const v = [...document.querySelectorAll('tbody tr')].filter((r) => r.getClientRects().length); return v.length >= 2 && v.every((r) => /rajma/i.test(r.textContent)); }), 'the calorie chart finds a dish');
    /* the guides in Hindi */
    const left = []; for (const g of LISTED.filter((x) => x.hs)) { await page.goto(`${BASE}/${g.hs}/`, { waitUntil: 'domcontentloaded' }); const w = await page.evaluate(() => { const x = document.body.cloneNode(true); x.querySelectorAll('script,style,[lang=en]').forEach((e) => e.remove()); const t = document.createTreeWalker(x, NodeFilter.SHOW_TEXT), a = []; let n; while ((n = t.nextNode())) a.push(n.textContent); return { left: [...new Set((a.join(' ').match(/[A-Za-z]{2,}/g) || []))].filter((q) => !/^(Diet|AI|BMI|dietai|in|WhatsApp)$/.test(q)), lang: document.documentElement.lang, alt: [...document.querySelectorAll('link[rel=alternate]')].map((l) => l.hreflang + ' ' + new URL(l.href).pathname).join(), cta: document.querySelector('.act .btn').getAttribute('href') }; });
      const en = await (await page.request.get(`${BASE}/${g.slug}/`)).text(); if (w.left.length || !/^hi/.test(w.lang) || !w.alt.includes(`en-IN /${g.slug}/`) || !w.alt.includes(`hi-IN /${g.hs}/`) || !en.includes(`hreflang="hi-IN" href="https://dietai.in/${g.hs}/"`) || !w.cta.startsWith('/hi/')) left.push(g.hs + ' ' + JSON.stringify(w)); }
    ok(HINDI.length === 5 && left.length === 0, HINDI.length + ' guides in Hindi: no English left, each knows its English page and the other way round, and the button stays in Hindi', left.slice(0, 2).join(' || '));
    await page.goto(BASE + '/hi/calorie-chart/', { waitUntil: 'domcontentloaded' }); const found = []; for (const q of ['राजमा', 'बाजरा', 'सब्जी', 'gujarat']) { await page.fill('#q', q); found.push(await page.evaluate(() => [...document.querySelectorAll('tbody tr')].filter((r) => r.getClientRects().length).length)); } ok(found.every((n) => n > 1), 'the chart in Hindi finds a dish, also in another form of the word, without the dot, or by a state in English', found.join());
    /* what others charge: only what their own pages said, each with its page and its day, and not older than four months */
    const SEEN = require('./guides-more.js').SEEN, price = await (await page.request.get(BASE + '/diet-plan-price-india/')).text(), old = SEEN.filter((x) => { const d = (x.on.match(/\d+ \w+ \d{4}$/) || [])[0]; return x.on !== 'this site' && (!d || Date.now() - Date.parse(d + ' UTC') > 125 * 864e5 || !/^https:\/\//.test(x.u) || !price.includes(`href="${x.u}" rel="nofollow noopener"`)); }).map((x) => x.n); ok(SEEN.length > 4 && old.length === 0 && /Diet AI wrote this page and stands in the table/.test(price), 'the price page: every price of somebody else has a link and a day not older than four months', old.join());
    const front = await (await page.request.get(BASE + '/')).text(), fhi = await (await page.request.get(BASE + '/hi/')).text(); ok(GUIDES.every((g) => front.includes(`href="/${g}/"`)), 'the first page links to every guide'); ok(LISTED.every((g) => fhi.includes(`href="/${g.hs || g.slug}/"`)), 'and the Hindi one to the Hindi version wherever there is one');
    const dir = () => page.evaluate(() => [document.querySelectorAll('.dir details').length, document.querySelectorAll('.dir a').length, document.querySelectorAll('.dir details[open]').length].join());
    await page.goto(BASE + '/'); const narrow = await dir(); await page.setViewportSize({ width: 1280, height: 900 }); await sleep(200); const wide = await dir(); await page.setViewportSize({ width: 390, height: 844 });
    ok(narrow === '4,' + (GUIDES.length + 1) + ',0' && wide === '4,' + (GUIDES.length + 1) + ',4', 'the guides and the order score are four closed lines on a phone and four open columns on a computer', narrow + ' and ' + wide);
    await ctx.close();
  });
  await section('Text files, policies and search engines', async () => {
    ctx = await newCtx(); page = await newPage(ctx);
    const get = async (u) => { const r = await page.request.get(BASE + u); return { s: r.status(), t: r.status() === 200 ? await r.text() : '' }; };
    for (const u of ['/', '/hi/']) { await page.goto(BASE + u, { waitUntil: 'domcontentloaded' }); ok(await page.evaluate(() => { const ld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent).find((x) => x['@type'] === 'FAQPage').mainEntity, vis = [...document.querySelectorAll('#faq details')].map((d) => [d.querySelector('summary').textContent, d.querySelector('.fa').textContent]); return ld.length === vis.length && ld.every((x, i) => x.name === vis[i][0] && x.acceptedAnswer.text === vis[i][1]); }), u + ' questions match the search markup word for word'); }
    const pol = await get('/policies/');
    const plain = (t) => t.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>/g, ' ').replace(/\s+/g, ' '), pt = plain(pol.t), SHUT = /₹(799|149|249|1,299|179|299|1,999|2,999)\b|Autopay|passkey|renewal|gift|ChatGPT|vrat|fasting plate|Plus\b/i;
    ok(['terms', 'pricing', 'privacy', 'delivery', 'refunds'].every((id) => pol.t.includes(`id="${id}"`)) && /₹99, one time/.test(pt) && /It does not renew/.test(pt) && /Email within 7 days of paying and you get your ₹99 back in full\./.test(pt) && /DIETAI Pvt Ltd/.test(pt) && /Contact Us/.test(pt) && !SHUT.test(pt) && !/mailto:|@[a-z0-9-]+\.[a-z]/i.test(pol.t.replace(/@(font-face|media)/g, '')), '/policies/: all five parts, the one thing that is sold, its refund, the seller and where to write; nothing about what is not open', (pt.match(SHUT) || [''])[0]);
    ok(/state, food rule, foods left out, the people you add/.test(pt) && /with its region, diet, goal and calorie target/.test(pt) && /Your goal, calories, age, height and weight are not in it/.test(pt), '/policies/: says what stays on the phone, what is counted and what a link holds, as the tests above found it');
    ok(/BMI from 18\.5 to under 40/.test(pt) && /ages 18 to 64 and a BMI of 23 or more/.test(pt) && /BMI from 20 to under 30/.test(pt) && /never more than a quarter/.test(pt) && /no cut in a Jain or vegan kitchen/i.test(pt) && /never asks you to bring back a food/.test(pt), '/policies/: the same limits as in the planner');
    const everywhere = ['/', '/hi/', '/my-orders/', '/hi/my-orders/', '/llms.txt', '/manifest.json', '/hi/manifest.json'].concat(GUIDES.concat(HINDI).map((g) => '/' + g + '/')), said = []; for (const u of everywhere) { const h = (await get(u)).t, t = u.endsWith('/') ? plain(h) + (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || ['', ''])[1] + (h.match(/<meta (name|property)="[^"]*(description|title)" content="[^"]*"/g) || []).join(' ') : h; const m = t.match(/.{0,30}(₹(799|149|249|1,299)\b|Autopay|passkey|\bvrat\b|navratri|व्रत|नवरात्रि|exact portions|exact amounts|नपी मात्रा).{0,20}/i); if (m) said.push(u + ': ' + m[0]); }
    ok(said.length === 0, everywhere.length + ' pages and files: no price that cannot be paid, no fasting plan, and no amount called exact', said.slice(0, 4).join(' || '));
    const l = await get('/llms.txt'), links = (l.t.match(/\]\((https:\/\/dietai\.in\/[^)]*)\)/g) || []).map((m) => m.slice(2, -1).replace('https://dietai.in', '')); let open = links.length > 30; for (const u of links) if ((await page.request.get(BASE + u)).status() !== 200) open = false;
    ok(/^# Diet AI\n/.test(l.t) && open && /not medical advice/i.test(l.t) && /the week pack, ₹99, paid once/.test(l.t) && /There is no subscription and no account/.test(l.t), '/llms.txt: every page it lists opens', links.length + ' links');
    const rb = await get('/robots.txt'); ok(/Disallow: \/\*\?restore=/.test(rb.t) && /Sitemap: https:\/\/dietai\.in\/sitemap\.xml/.test(rb.t), 'robots.txt keeps restore links out of search and points to the sitemap');
    ok((await get('/googlea16ee8de3adc33ae.html')).t.trim() === 'google-site-verification: googlea16ee8de3adc33ae.html', 'Google verification file served');
    const site = ['index.html', 'hi/index.html', 'foods.js', 'sitemap.xml', 'robots.txt', 'llms.txt', 'sw.js', 'events.js', 'manifest.json', 'hi/manifest.json', '404.html', 'shots/today.jpg', 'og-v3.jpg', 'og-31.jpg', 'og-31-hi.jpg', 'og-orders.jpg', 'og-orders-hi.jpg', 'my-orders/index.html', 'my-orders/engine.js', 'my-orders/page.js', 'hi/my-orders/index.html', 'og.png', 'og-india.png', 'app-192.png', 'app-512.png', 'app-512-maskable.png', 'icon-192.png', 'CNAME', 'fonts/anek.woff2', 'fonts/anek-rupee.woff2', '2cae93f145dcf1d71723273726fad40a.txt'];
    const cfg = fs.readFileSync(path.join(ROOT, '_config.yml'), 'utf8'), ex = ((cfg.match(/^exclude:\n((?:[ \t]+-[^\n]*\n?)+)/m) || [])[1] || '').split('\n').map((x) => x.replace(/^\s*-\s*/, '').trim()).filter(Boolean);
    ok(site.every((f) => fs.existsSync(path.join(ROOT, f)) && !ex.includes(f.split('/')[0])) && ['REVENUE-NOTES.md', 'README.md', 'worker', 'tools'].every((x) => ex.includes(x)), 'every file the site needs is published, and the notes, tools and Worker source are not');
    const gz = require('zlib').gzipSync; const size = ['index.html', 'foods.js', 'events.js'].reduce((s, f) => s + gz(fs.readFileSync(path.join(ROOT, f))).length, 0) + fs.statSync(path.join(ROOT, 'fonts/anek.woff2')).size;
    const first = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/id="heroPlate">[\s\S]*?<\/svg>/) || [''])[0], pics = [...new Set((first.match(/\/food\/[a-z0-9/]+\.webp/g) || []))], picKB = pics.reduce((s, f) => s + fs.statSync(path.join(ROOT, f)).size, 0);
    ok(size < 140e3 && pics.length >= 4 && picKB < 170e3, 'the whole first visit stays small, and the first plate is in the page before any script runs', Math.round(size / 1024) + ' KB, and ' + pics.length + ' pictures of ' + Math.round(picKB / 1024) + ' KB');
    const cp = require('child_process').spawnSync('bash', [path.join(__dirname, 'build.sh')], { env: Object.assign({}, process.env, { OUT: '/tmp/rebuild' }), encoding: 'utf8' });
    const same = ['index.html', 'hi/index.html', 'foods.js', 'manifest.json', 'hi/manifest.json', '404.html', 'llms.txt', 'jain-diet-plan/index.html', 'policies/index.html', 'my-orders/index.html', 'my-orders/engine.js', 'my-orders/page.js', 'hi/my-orders/index.html'].filter((f) => { try { return fs.readFileSync(path.join('/tmp/rebuild', f), 'utf8') !== fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return true; } });
    ok(cp.status === 0 && same.length === 0, 'building again from tools/src gives the same pages', same.join(', ') || 'identical');
    /* the same source with everything switched on: what the pages will say on the day the plans open */
    const rdo = (f) => { try { return fs.readFileSync(path.join(ALL, f), 'utf8'); } catch (e) { return ''; } }, po = plain(rdo('policies/index.html')), io = rdo('index.html');
    ok(allOn.status === 0 && Object.keys(PLANS).every((k) => po.includes('₹' + PLANS[k].r.toLocaleString('en-IN'))) && /at least 24 hours before each renewal/.test(po) && /Email us within 7 days of a payment, a renewal included/.test(po) && /passkey/.test(po) && /SELL=true/.test(io) && /VRAT=true/.test(io) && /What does Plus cost/.test(io) && !/<!--\/?(no-)?(plans|account|plugin|vrat)-->/.test(io + rdo('policies/index.html') + rdo('llms.txt') + pol.t + l.t) && !!rdo('navratri-vrat-diet-plan/index.html'), 'and built with the plans switched on, every price, the renewal rules and the account are in the policies again', allOn.stderr.slice(0, 120));
    await ctx.close();
  });
  await section('Only served on https://dietai.in', async () => {
    const b = await chromium.launch({ args: ['--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable'] });
    const c = await b.newContext(), hits = [];
    await c.route(/^http:\/\/(www\.)?dietai\.in\//, (r) => { const u = new URL(r.request().url()); hits.push(u.pathname); const f = path.join(ROOT, u.pathname, 'index.html'); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
    await c.route(/^https:\/\/dietai\.in\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>https</title>' })); await c.route(/^https:\/\/(?!dietai\.in\/)/, (r) => r.abort());
    for (const [from, to] of [['http://dietai.in/?restore=v1.pay_X.1.ab#week', 'https://dietai.in/?restore=v1.pay_X.1.ab#week'], ['http://www.dietai.in/hi/', 'https://dietai.in/hi/'], ['http://dietai.in/jain-diet-plan/', 'https://dietai.in/jain-diet-plan/']]) { const p = await c.newPage(); await p.goto(from, { waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForURL(/^https:/, { timeout: 4000 }).catch(() => {}); ok(p.url() === to, from + ' moves to https', p.url()); await p.close(); }
    await b.close();
  });
  console.log('\nEvents the pages sent, as the Worker answered them');
  const byEv = {}; eventStatus.forEach((e) => { byEv[e.ev] = byEv[e.ev] || new Set(); byEv[e.ev].add(e.status); });
  Object.keys(byEv).sort().forEach((n) => console.log('  ' + ([...byEv[n]].every((s) => s === 200) ? 'accepted ' : 'REJECTED ') + n));
  ok(eventStatus.length > 0 && eventStatus.every((e) => e.status === 200), 'every event sent was accepted');
  ['page_view', 'plan_generated', 'week_cta_click', 'premium_seen', 'premium_click', 'checkout_opened', 'premium_unlocked', 'pack_opened', 'payment_failed', 'checkout_closed', 'restore_used', 'legacy_unlock_link']
    .forEach((n) => ok(!!byEv[n], 'funnel event fires: ' + n));

  console.log('\nPage errors');
  ok(errs.length === 0, 'no uncaught errors', errs.join(' | ') || 'none');
  ok(missing.size === 0, 'no food without its picture', [...missing].slice(0, 6).join(', ') || 'none');

  await browser.close();
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

