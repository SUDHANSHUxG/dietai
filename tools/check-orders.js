/* Checks the order score page's reader and score. Run: node tools/check-orders.js
   Every order here is made up. */
var D = require('../my-orders/orders.js'), assert = require('assert');
var now = new Date(2026, 11, 23, 22), N = 0;
function read(t) { return D.parse(t, { now: now }); }
function ok(name, fn) { fn(); N++; console.log('ok  ' + name); }
function list(app, rows) { return rows.map(function (r, i) { return '2026-12-' + (i < 11 ? 20 - i : '0' + (20 - i)) + ' 20:10 | ' + app + ' | Place ' + i + ' | ' + r + ' | ' + (250 + i * 20); }).join('\n'); }
function score(app, rows) { return D.analyse(read(list(app, rows)).orders); }

ok('the exact format, inside a code block with chatter around it', function () {
  var r = read('Here you go:\n```\nDIETAI ORDERS\n2026-12-20 21:35 | Swiggy | Punjabi Rasoi | 1 x Butter Chicken; 3 x Butter Naan | 612\n2026-12-19 | Zomato | | 1 x Dosa |\nEND | 2\n```\nAnything else?');
  assert.equal(r.orders.length, 2); assert.equal(r.claimed, 2); assert.equal(r.orders[0].total, 612); assert.equal(r.orders[0].items[1].qty, 3); assert.equal(r.orders[1].total, null);
});
ok('a table, wrapped lines, bullets, page text and one order a line', function () {
  assert.equal(read('| Date | App | Restaurant | Items | Total |\n|---|---|---|---|---|\n| 2026-12-20 | Swiggy | A | 1 x Idli | 612 |').orders.length, 1);
  var w = read('2026-12-20 21:35 | Swiggy | A | 1 x Butter Chicken;\n3 x Butter Naan | 612\n2026-12-19 13:10 | Zomato | B | 2 x Masala Dosa | 318').orders;
  assert.equal(w.length, 2); assert.equal(w[0].items.length, 2); assert.equal(w[0].total, 612);
  assert.equal(read('Behrouz\n1 x Chicken Biryani\nOrder placed on 02 Dec, 10:15PM\nDelivered\n₹498.5\nReorder').orders[0].total, 498.5);
  var o = read('20 Dec - butter chicken, naan - 612\n19 Dec - masala dosa - 318').orders;
  assert.equal(o.length, 2); assert.equal(o[1].total, 318); assert.equal(o[0].items.length, 2);
});
ok('cancelled and repeated orders are left out, and nothing is invented from chatter', function () {
  var r = read('2026-12-20 21:35 | Swiggy | A | 1 x Biryani | 300\n2026-12-20 21:35 | Swiggy | A | 1 x Biryani | 300\n2026-12-18 | Zomato | B | 1 x Idli | 100 | cancelled');
  assert.equal(r.orders.length, 1); assert.equal(r.dupes, 1); assert.equal(r.cancelled, 1);
  ['', 'I can\'t access your Swiggy account.', D.PROMPT].forEach(function (t) { assert.equal(read(t).orders.length, 0); });
});
ok('phone numbers and emails are dropped, and hostile text stays text', function () {
  var r = JSON.stringify(read('2026-12-20 | Swiggy | A | 1 x Biryani 9876543210 a@b.com; 1 x <img src=x onerror=alert(1)> Dosa | 300').orders);
  assert(!/9876543210|a@b\.com|<img/.test(r), r);
  var t = Date.now(); read(Array(5000).join('2026-12-20 | Swiggy | A | 1 x Biryani | 300\n')); read(Array(60000).join('a ')); read(Array(60000).join('|')); assert(Date.now() - t < 2500);
});
ok('scores land where they should', function () {
  var thali = score('Zomato', Array(8).fill('1 x Veg Thali')).score.value, junk = score('Swiggy', ['1 x Farmhouse Pizza; 1 x Coke', '1 x Veg Burger; 1 x French Fries; 1 x Coke', '1 x Fried Momos; 1 x Cold Coffee', '2 x Samosa; 1 x Gulab Jamun', '1 x Chole Bhature; 1 x Sweet Lassi']).score.value,
    bir = score('Zomato', Array(8).fill('1 x Chicken Biryani')).score.value, salad = score('Zomato', Array(8).fill('1 x Green Salad')).score.value;
  assert(thali >= 80 && junk < 30 && bir >= 40 && bir < 65 && salad <= 55, [thali, junk, bir, salad].join());
});
ok('no score on too little, and ordering less never raises it', function () {
  assert.equal(score('Zomato', ['1 x Veg Thali', '1 x Dosa']).enough, false);
  assert.equal(score('Zomato', ['1 x Brownie', '1 x Ice Cream', '1 x Cake', '1 x Donut']).enough, false);
  var a = D.analyse(read(D.SAMPLE).orders), w = D.swapHome(a, 3, 2, D.THALI.veg);
  assert(w.score > a.score.value && w.keep > 0 && w.keep < w.was);
});
ok('order and grocery prompts never ask for an order to be placed', function () {
  var a = D.analyse(read(D.SAMPLE).orders); D.usuals(a).forEach(function (u) { assert(/Do not place the order and do not pay/.test(D.orderPrompt(u))); });
  assert(/Do not place the order and do not pay/.test(D.basketPrompt(D.basket(5, 2), 5, 2)));
});
ok('the food type follows what is ordered', function () {
  var t = function (rows) { return D.foodType(score('Zomato', rows)).name; };
  assert.equal(t(Array(6).fill('1 x Veg Thali')), 'Thali keeper');
  assert.equal(t(['1 x Chicken Biryani', '1 x Mutton Biryani', '1 x Hyderabadi Biryani', '1 x Veg Burger', '1 x Masala Dosa']), 'Biryani loyalist');
  assert.equal(t(['1 x Masala Dosa', '1 x Idli Sambar', '1 x Rava Dosa', '1 x Chicken Biryani']), 'Dosa and idli devotee');
});
ok('shop orders are told apart from meals when no app is named', function () {
  var a = D.analyse(read('amul toned milk 1 L, brown bread, tomato 1 kg - 210\nlays magic masala, coke 750 ml, kurkure - 160\nmoong dal 500 g, curd 400 g, bananas 6 - 190\npaneer 200 g, spinach 250 g, onion 1 kg - 230\nmaggi 4 pack, dairy milk silk - 180').orders);
  assert.equal(a.groc.length, 5); assert.equal(a.food.length, 0); assert.equal(D.usuals(a).length, 0); assert.equal(a.money.groc, 970);
  assert.equal(a.worst, 'sweet'); assert.notEqual(a.worst, a.best); assert.equal(D.foodType(a).name, 'Home stocker');
  var h = D.habit(a); assert(/^b/.test(h.k) && h.to > a.score.value);
  a = D.analyse(read('butter chicken, naan, coke 750 ml, water 1 l - 640\ncheese maggi, cold coffee - 180\nveg fried rice 500 g - 180\nmasala dosa - 90').orders);
  assert.equal(a.food.length, 4);
});
console.log(N + ' checks passed');
