#!/usr/bin/env node
/* The pictures a phone shows before somebody adds the app to the home screen (manifest.json): real screens of the app.
   Run it again after a change of look:  NODE_PATH=<node_modules with playwright> node tools/shots.js http://localhost:8099 */
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = process.argv[2] || 'http://localhost:8099', OUT = path.join(__dirname, '..', 'shots'); fs.mkdirSync(OUT, { recursive: true });
const DAY = 20818, AT = (h) => new Date(`2027-01-04T${String(h).padStart(2, '0')}:20:00+05:30`).getTime(); // a Monday; day numbers count from Monday 5 January 1970
const plan = { v: 3, ck: 1, home: 'GJ', diet: 'veg', rule: 'none', vd: [], no: [], goal: 'maintain', target: 2150, protein: 72, pmin: 60, pmore: 98, more: 0, water: 2.5, tdee: 2150, floored: false, sw: {}, put: { [DAY + '-1']: 'gujarati-thali', [DAY + '-3']: 'bisi-bele-bath-and-raita' }, from: {}, vr: {} };
const kitchens = {}; [['GJ', 'undhiyu-and-roti'], ['MH', 'misal-pav'], ['RJ', 'gatte-ki-sabzi-and-roti'], ['PB', 'makki-roti-and-sarson-saag'], ['UP', 'tehri-and-raita'], ['KL', 'avial-matta-rice-dal'], ['TN', 'idli-sambar'], ['WB', 'luchi-and-cholar-dal'], ['OD', 'dalma-and-rice'], ['HP', 'chana-madra-and-rice'], ['KA', 'bisi-bele-bath-and-raita']].forEach(([s, d], k) => { kitchens[s] = { d, i: DAY - 3 - k, c: 'y' }; });
const plus = { t: 'v2.pay_ShotAbCdEf1234.home_y.1830000000.1766600000.' + 'a'.repeat(64), v: 4102444800000 }, fam = (hi) => ({ on: DAY, at: 1, p: [{ n: hi ? 'रिया' : 'Riya', z: 1, v: 0 }, { n: hi ? 'आरव' : 'Aarav', z: 0, v: 0 }] });
const SHOTS = [['today', 13, {}, ''], ['dinner', 20, {}, ''], ['family', 13, { dietai_unlock: plus, dietai_fam: 1 }, "$('famToday').scrollIntoView({block:'start'});scrollBy(0,-86)"], ['kitchens', 13, { dietai_kitchens: kitchens }, "openTab('kitchens')"], ['week', 13, { dietai_unlock: plus }, "openTab('week')"], ['wide', 13, {}, '']];
(async () => {
  const b = await chromium.launch();
  for (const hi of [false, true]) for (const [name, h, ls, js] of SHOTS) {
    const wide = name === 'wide', c = await b.newContext({ viewport: wide ? { width: 1440, height: 900 } : { width: 390, height: 844 }, deviceScaleFactor: wide ? 1 : 2, isMobile: !wide, hasTouch: !wide, serviceWorkers: 'block', timezoneId: 'Asia/Kolkata' }), page = await c.newPage();
    await page.addInitScript((off) => { const R = Date; function D(...a) { return new.target ? (a.length ? new R(...a) : new R(R.now() + off)) : new R(R.now() + off).toString(); } D.prototype = R.prototype; D.now = () => R.now() + off; D.UTC = R.UTC; D.parse = R.parse; window.Date = D; }, AT(h) - Date.now());
    const store = Object.assign({ dietai_plan: plan }, ls); if (store.dietai_fam) store.dietai_fam = fam(hi);
    await page.addInitScript((l) => { for (const k in l) localStorage.setItem(k, JSON.stringify(l[k])); }, store); await page.route('**/*workers.dev/**', (r) => r.abort());
    await page.goto(BASE + (hi ? '/hi/' : '/'), { waitUntil: 'networkidle' }); if (js) await page.evaluate('document.documentElement.style.scrollBehavior="auto";' + js); await page.waitForTimeout(1300);
    await page.screenshot({ path: path.join(OUT, (hi ? 'hi-' : '') + name + '.jpg'), type: 'jpeg', quality: 80 }); await c.close();
  }
  await b.close(); console.log(fs.readdirSync(OUT).map((f) => f + ' ' + Math.round(fs.statSync(path.join(OUT, f)).size / 1024) + ' KB').join(', '));
})();
