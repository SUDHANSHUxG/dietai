/* Diet AI — a stand-in for Razorpay, used only by tools/check.js. Not part of the site.

   The checks run the REAL Worker code (worker/index.js) against this fake. Everything
   Razorpay would do that the Worker depends on is reproduced, including the part that
   matters for security: a successful payment's signature is HMAC-SHA256 of
   "order_id|payment_id" (for a subscription "payment_id|subscription_id") with the key
   secret, computed exactly as Razorpay documents it.
   The secret is generated fresh for every run and never leaves this process.

   Pieces:
     createFakeRazorpay({keyId, keySecret}) — the REST API (orders, payments, capture, plans,
        subscriptions, invoices), with Basic-auth checking, plus helpers to "pay" an order or
        agree to a subscription the way a customer would, and to charge a renewal.
     CHECKOUT_JS — a fake checkout.js for the browser. It honours window.__rzpScenario:
        success | fail | dismiss | killed (paid, then the phone dropped the tab) |
        pending (UPI request sent, not yet approved) | tampered (signature altered).
     createFakeD1() — the two queries the Worker runs against D1. */
'use strict';
const crypto = require('crypto');

const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const rid = (prefix) => prefix + '_' + Array.from(crypto.randomBytes(14), (b) => ALNUM[b % 62]).join('');
const now = () => Math.floor(Date.now() / 1000);
const err = (description, code = 'BAD_REQUEST_ERROR') => ({ error: { code, description, source: 'business', step: 'payment_initiation', reason: 'input_validation_failed' } });

function createFakeRazorpay({ keyId, keySecret }) {
  const orders = new Map();
  const payments = new Map();
  const plans = new Map();
  const subs = new Map();
  const invoices = new Map();
  const calls = [];
  const refunds = [];
  let down = false; const keys = [keyId];

  const sign = (orderId, paymentId) => crypto.createHmac('sha256', keySecret).update(orderId + '|' + paymentId).digest('hex');

  function api(method, path, body, authHeader) {
    calls.push({ method, path, body });
    if (down) return [503, err('Service unavailable', 'SERVER_ERROR')];
    if (!keys.some((k) => authHeader === 'Basic ' + Buffer.from(k + ':' + keySecret).toString('base64'))) {
      return [401, err('The api key provided is invalid')];
    }
    let m;
    if (method === 'POST' && path === '/orders') {
      if (!Number.isInteger(body.amount) || body.amount < 100) return [400, err('The amount must be atleast INR 1.00')];
      if (body.receipt && body.receipt.length > 40) return [400, err('receipt: the length must not be greater than 40')];
      const o = { id: rid('order'), entity: 'order', amount: body.amount, amount_paid: 0, amount_due: body.amount, currency: body.currency,
        receipt: body.receipt || null, notes: body.notes || {}, status: 'created', attempts: 0, created_at: now() };
      orders.set(o.id, o);
      return [200, o];
    }
    if (method === 'GET' && (m = path.match(/^\/orders\/([^/]+)$/))) return orders.has(m[1]) ? [200, orders.get(m[1])] : [400, err('The id provided does not exist')];
    /* Subscriptions: https://razorpay.com/docs/api/payments/subscriptions/ */
    if (method === 'POST' && path === '/plans') {
      if (!/^(daily|weekly|monthly|yearly)$/.test(body.period) || !(body.interval >= 1) || !body.item || !body.item.name || !(body.item.amount >= 100) || body.item.currency !== 'INR') return [400, err('The plan is not valid')];
      const p = { id: rid('plan'), entity: 'plan', period: body.period, interval: body.interval, item: Object.assign({ id: rid('item') }, body.item), notes: body.notes || {} };
      plans.set(p.id, p); return [200, p];
    }
    if (method === 'POST' && path === '/subscriptions') {
      const known = ['plan_id', 'total_count', 'quantity', 'start_at', 'expire_by', 'customer_notify', 'addons', 'offer_id', 'notes'], extra = Object.keys(body).filter((k) => !known.includes(k));
      if (extra.length) return [400, err(extra[0] + ' is/are not required and should not be sent')];
      if (!plans.has(body.plan_id)) return [400, err('The id provided does not exist')];
      if (!Number.isInteger(body.total_count) || body.total_count < 1) return [400, err('The total count must be at least 1.')];
      if (typeof body.customer_notify !== 'boolean') return [400, err('customer_notify must be true or false')];
      if (body.start_at && body.start_at <= now()) return [400, err('start_at cannot be lesser than the current time')];
      const s = { id: rid('sub'), entity: 'subscription', plan_id: body.plan_id, status: 'created', current_start: null, current_end: null, ended_at: null, quantity: body.quantity || 1, notes: body.notes || {}, charge_at: body.start_at || null, start_at: body.start_at || null, total_count: body.total_count, paid_count: 0, customer_notify: body.customer_notify, created_at: now(), short_url: 'https://rzp.io/i/x' };
      subs.set(s.id, s); return [200, s];
    }
    if (method === 'GET' && (m = path.match(/^\/subscriptions\/([^/]+)$/))) return subs.has(m[1]) ? [200, subs.get(m[1])] : [400, err('The id provided does not exist')];
    if (method === 'POST' && (m = path.match(/^\/subscriptions\/([^/]+)\/cancel$/))) {
      const s = subs.get(m[1]); if (!s) return [400, err('The id provided does not exist')];
      if (!/^(authenticated|active|pending|halted)$/.test(s.status)) return [400, err('Subscription is not cancellable in ' + s.status + ' status.')];
      if (body && body.cancel_at_cycle_end) { if (s.status === 'authenticated') return [400, err('Subscription cannot be cancelled at cycle end since no billing cycle is going on')]; s.cancelAtEnd = true; }
      else { s.status = 'cancelled'; s.ended_at = now(); }
      return [200, s];
    }
    if (method === 'GET' && (m = path.match(/^\/invoices\?subscription_id=(sub_[A-Za-z0-9]+)$/))) { const items = [...invoices.values()].filter((x) => x.subscription_id === m[1]); return [200, { entity: 'collection', count: items.length, items }]; }
    /* https://razorpay.com/docs/api/refunds/fetch-all/ */
    if (method === 'GET' && (m = path.match(/^\/refunds\?count=(\d+)&from=(\d+)$/))) { const items = refunds.filter((x) => x.created_at >= Number(m[2])).slice(0, Number(m[1])); return [200, { entity: 'collection', count: items.length, items }]; }
    if (method === 'GET' && (m = path.match(/^\/invoices\/([^/]+)$/))) return invoices.has(m[1]) ? [200, invoices.get(m[1])] : [400, err('The id provided does not exist')];
    if (method === 'GET' && (m = path.match(/^\/orders\/([^/]+)\/payments$/))) {
      if (!orders.has(m[1])) return [400, err('The id provided does not exist')];
      const items = [...payments.values()].filter((p) => p.order_id === m[1]);
      return [200, { entity: 'collection', count: items.length, items }];
    }
    if (method === 'GET' && (m = path.match(/^\/payments\/([^/]+)$/))) {
      const p = payments.get(m[1]);
      return p ? [200, p] : [400, err('The id provided does not exist')];
    }
    if (method === 'POST' && (m = path.match(/^\/payments\/([^/]+)\/capture$/))) {
      const p = payments.get(m[1]);
      if (!p) return [400, err('The id provided does not exist')];
      if (p.status !== 'authorized') return [400, err('This payment has already been captured')];
      if (body.amount !== p.amount || body.currency !== p.currency) return [400, err('Capture amount must be equal to the amount authorized')];
      p.status = 'captured'; p.captured = true;
      return [200, p];
    }
    return [404, err('The requested URL was not found on the server.')];
  }

  function addPayment(fields) {
    const p = Object.assign({ id: rid('pay'), entity: 'payment', amount: 9900, currency: 'INR', status: 'captured', order_id: null,
      method: 'upi', amount_refunded: 0, refund_status: null, captured: true, notes: {}, error_reason: null, error_description: null,
      email: 'buyer@example.com', contact: '+919876543210',
      created_at: now() }, fields);
    payments.set(p.id, p);
    return p;
  }

  /* One charge of a renewal: the subscription moves on by a month or a year. */
  function charge(subId, at) {
    const s = subs.get(subId), P = plans.get(s.plan_id), t = at || now(), len = (P.period === 'yearly' ? 365 : 30) * 86400;
    s.status = 'active'; s.current_start = t; s.current_end = t + len; s.charge_at = t + len; s.paid_count++;
    const inv = { id: rid('inv'), entity: 'invoice', subscription_id: s.id }; invoices.set(inv.id, inv);
    const p = addPayment({ amount: P.item.amount, order_id: rid('order'), invoice_id: inv.id, description: 'Recurring Payment', created_at: t }); inv.payment_id = p.id; return p;
  }
  /* The customer agrees to a subscription. With free days only a token of 5 rupees is taken, and returned. */
  function paySub(id, scenario) {
    const s = subs.get(id); if (!s) return { error: err('The id provided does not exist').error };
    if (scenario === 'fail') return { error: { code: 'BAD_REQUEST_ERROR', description: 'Payment was unsuccessful as you could not complete it in time.', source: 'customer', step: 'payment_authentication', reason: 'payment_timed_out', metadata: {} } };
    let p;
    if (s.start_at && s.start_at > now()) {
      s.status = 'authenticated'; const inv = { id: rid('inv'), entity: 'invoice', subscription_id: s.id }; invoices.set(inv.id, inv);
      p = addPayment({ amount: 500, order_id: rid('order'), invoice_id: inv.id, amount_refunded: 500, refund_status: 'full', status: 'refunded' }); inv.payment_id = p.id; refunds.push({ id: rid('rfnd'), entity: 'refund', payment_id: p.id, amount: 500, created_at: now() });
    } else p = charge(id);
    return { payment_id: p.id, signature: crypto.createHmac('sha256', keySecret).update(p.id + '|' + s.id).digest('hex') };
  }

  /* What a customer's action does to Razorpay's state, per scenario. */
  function pay(orderId, scenario) {
    if (/^sub_/.test(orderId)) return paySub(orderId, scenario);
    const o = orders.get(orderId);
    if (!o) return { error: err('The id provided does not exist').error };
    o.attempts++;
    if (scenario === 'fail') {
      addPayment({ order_id: orderId, amount: o.amount, notes: o.notes, status: 'failed', captured: false,
        error_reason: 'payment_timed_out', error_description: 'Payment was unsuccessful as you could not complete it in time.' });
      return { error: { code: 'BAD_REQUEST_ERROR', description: 'Payment was unsuccessful as you could not complete it in time.',
        source: 'customer', step: 'payment_authentication', reason: 'payment_timed_out', metadata: { order_id: orderId } } };
    }
    const status = scenario === 'pending' ? 'created' : scenario === 'authorized' ? 'authorized' : 'captured';
    const p = addPayment({ order_id: orderId, amount: o.amount, notes: o.notes, status, captured: status === 'captured' });
    if (status === 'captured') { o.status = 'paid'; o.amount_paid = o.amount; o.amount_due = 0; }
    return { payment_id: p.id, signature: sign(orderId, p.id) };
  }

  /* the seller gives a payment back in the Razorpay dashboard: nothing else changes there */
  function refund(paymentId) { const p = payments.get(paymentId); p.amount_refunded = p.amount; p.refund_status = 'full'; p.status = 'refunded'; refunds.push({ id: rid('rfnd'), entity: 'refund', payment_id: p.id, amount: p.amount, created_at: now() }); return p; }

  /* Node side: route the Worker's fetch() calls to api.razorpay.com into this fake. */
  function install() {
    const real = globalThis.fetch;
    globalThis.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      if (!url.startsWith('https://api.razorpay.com/v1/')) return real(input, init);
      const headers = new Headers(init.headers || (typeof input === 'string' ? {} : input.headers));
      const body = init.body ? JSON.parse(init.body) : null;
      const [status, data] = api((init.method || 'GET').toUpperCase(), url.slice('https://api.razorpay.com/v1'.length), body, headers.get('authorization'));
      return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    };
    return () => { globalThis.fetch = real; };
  }

  return { orders, payments, plans, subs, invoices, refunds, calls, sign, api, pay, charge, refund, addPayment, install, alsoKey: (k) => keys.push(k), setDown: (v) => { down = v; } };
}

/* Browser side. Records how checkout was opened (window.__rzpOpened) so the checks can
   assert on the options, then acts out the scenario. */
const CHECKOUT_JS = `
window.__rzpOpened = window.__rzpOpened || [];
window.Razorpay = function (opts) { this.opts = opts; this.h = {}; };
window.Razorpay.prototype.on = function (ev, fn) { this.h[ev] = fn; };
window.Razorpay.prototype.open = function () {
  var self = this, o = this.opts, sc = window.__rzpScenario || 'success';
  window.__rzpOpened.push(JSON.parse(JSON.stringify(o, function (k, v) { return typeof v === 'function' ? '[fn]' : v; })));
  setTimeout(function () {
    if (sc === 'dismiss') { o.modal.ondismiss(); return; }
    fetch('https://fake-razorpay.test/__pay', { method: 'POST', body: JSON.stringify({ order_id: o.subscription_id || o.order_id, scenario: sc }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.error) { if (self.h['payment.failed']) self.h['payment.failed']({ error: d.error }); setTimeout(function () { o.modal.ondismiss(); }, 50); return; }
        if (sc === 'killed' || sc === 'pending') { location.reload(); return; }
        var sig = sc === 'tampered' ? (d.signature.charAt(0) === 'a' ? 'b' : 'a') + d.signature.slice(1) : d.signature;
        o.handler(o.subscription_id ? { razorpay_payment_id: d.payment_id, razorpay_subscription_id: o.subscription_id, razorpay_signature: sig } : { razorpay_payment_id: d.payment_id, razorpay_order_id: o.order_id, razorpay_signature: sig });
      });
  }, 60);
};`;

function createFakeD1() {
  const rows = [];
  /* the account tables run on real SQLite, the engine D1 is built on */
  const { DatabaseSync } = require('node:sqlite');
  const sqlite = new DatabaseSync(':memory:');
  const real = (sql) => { let args = []; return {
    bind(...a) { args = a; return this; },
    async run() { sqlite.prepare(sql).run(...args); return { success: true }; },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; } }; };
  return {
    rows, sqlite,
    prepare(sql) {
      if (/\b(acct(_once|_meta)?|pay_meta|pay_gift|pay_use)\b/.test(sql)) return real(sql);
      let args = [];
      return {
        bind(...a) { args = a; return this; },
        async run() {
          if (/^INSERT INTO events/.test(sql)) rows.push({ product: args[0], event: args[1], source: args[2], meta: args[3] });
          return { success: true };
        },
        async first() {
          if (sql === 'SELECT 1') return { 1: 1 };
          if (/event = \?2 AND meta LIKE \?1/.test(sql)) {
            const needle = String(args[0]).replace(/^%|%$/g, '');
            return rows.some((r) => r.event === args[1] && String(r.meta).includes(needle)) ? { 1: 1 } : null;
          }
          return null;
        },
        async all() { return { results: [] }; },
      };
    },
  };
}

module.exports = { createFakeRazorpay, createFakeD1, CHECKOUT_JS, rid };
