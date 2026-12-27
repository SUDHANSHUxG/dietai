/* Checks the food order score's reader and its sums. The page itself is checked in check.js. Run: node tools/check-orders.js
   Every order here is made up. */
var D = require('./src/orders-engine.js'), assert = require('assert');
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
  assert.equal(a.main.kind, 'g'); assert.equal(a.other, null); assert.equal(a.worst, 'sweet'); assert.notEqual(a.worst, a.best); assert.equal(D.foodType(a).name, 'Home stocker');
  var h = a.main.habit; assert(/^b/.test(h.k) && h.to > a.score.value);
  a = D.analyse(read('butter chicken, naan, coke 750 ml, water 1 l - 640\ncheese maggi, cold coffee - 180\nveg fried rice 500 g - 180\nmasala dosa - 90').orders);
  assert.equal(a.food.length, 4);
});
/* Below: faults an independent check found, kept here so they can't come back. */
function eats(n) { var d = 'v'; D.classify(n).parts.forEach(function (p) { if (p.diet === 'n' && p.sure) d = 'n'; else if (p.diet === 'e' && d === 'v') d = 'e'; }); return d; }
ok('veg dishes with a meat or egg name are still veg, and nobody veg is offered meat or egg', function () {
  ['Veg Shami Kebab', 'Mushroom Galouti Kebab', 'Veg Kakori Kebab', 'Paneer Seekh Kebab', 'Kathal Galouti', 'Rajma Galouti', 'Paneer Reshmi Kebab', 'Paneer Boti', 'Veg Keema Pav', 'Paneer Keema', 'Veg Rogan Josh', 'Veg Nihari', 'Veg Haleem', 'Paneer Sukka', 'Paneer Mandi', 'Veg Sausage', 'Veg Pepperoni Pizza', 'Kosha Aloo Dum', 'Chhole Kosha', 'Turkey Berry Kuzhambu', 'Eggless Omelette', 'Egg Free Cake', 'Egg-less Cake', 'Besan Omelette', 'Veg Omelette', 'Eggplant Curry', 'Soya Keema'].forEach(function (n) { assert.equal(eats(n), 'v', n); });
  ['Chicken Seekh Kebab', 'Mutton Keema', 'Dal Gosht', 'Chiken Biryani', 'Kosha Mangsho', 'Chicken Paneer Roll', 'Bombil Fry', 'Muri Ghonto'].forEach(function (n) { assert.equal(eats(n), 'n', n); });
  var a = score('Zomato', ['1 x Veg Shami Kebab; 1 x Rumali Roti', '1 x Mushroom Galouti Kebab; 1 x Butter Naan', '1 x Seekh Kebab; 1 x Roti', '1 x Veg Keema Pav', '1 x Veg Fried Rice']);
  assert.equal(a.diet, 'v'); assert(!/chicken|egg|fish/i.test(JSON.stringify(D.usuals(a).map(function (u) { return [u.swaps, u.adds]; }))));
});
ok('leaving out the roti or rice never raises the score', function () {
  [['1 x Dal Makhani; 2 x Butter Naan; 1 x Green Salad', '1 x Dal Makhani; 1 x Green Salad'], ['1 x Dal Tadka; 1 x Jeera Rice; 1 x Green Salad', '1 x Dal Tadka; 1 x Green Salad'], ['1 x Grilled Chicken; 1 x Steamed Rice; 1 x Green Salad', '1 x Grilled Chicken; 1 x Green Salad'], ['1 x Butter Chicken; 3 x Butter Naan', '1 x Butter Chicken'], ['1 x Dal Tadka; 2 x Tandoori Roti', '1 x Dal Tadka']].forEach(function (p) {
    var full = score('Zomato', Array(5).fill(p[0])).score.value, less = score('Zomato', Array(5).fill(p[1])).score.value; assert(less <= full, p[1] + ' ' + less + ' > ' + full);
  });
  assert.equal(score('Zomato', Array(8).fill('1 x Veg Thali')).score.value, 100);
});
ok('praise and food types match the counts', function () {
  var a = score('Zomato', ['1 x Paneer Butter Masala; 1 x Butter Naan', '1 x Samosa', '1 x Chole Bhature', '1 x Dal Tadka; 1 x Roti', '1 x Idli Sambar', '1 x Curd Rice']); assert.notEqual(a.best, 'fried');
  var t = function (rows) { return D.foodType(score('Zomato', rows)).name; };
  assert.equal(t(Array(5).fill('2 x Vada Pav; 1 x Cutting Chai')), 'Street snack regular'); assert.notEqual(t(Array(5).fill('1 x Sprouts Salad')), 'Thali keeper');
  assert(!/poriyal|sambar/i.test(JSON.stringify(D.usuals(score('Zomato', Array(5).fill('2 x Vada Pav'))))));
});
ok('names in Indian scripts are read or asked about, never dropped', function () {
  var o = read('2026-12-20 20:10 | Swiggy | ढाबा | 1 x दाल तड़का; 2 x तवा रोटी; 1 x சாம்பார் சாதம் | 240').orders[0]; assert.equal(o.items.length, 3); assert.equal(o.items[1].qty, 2); assert(D.classify(o.items[0].name).known && !D.classify(o.items[2].name).known);
  assert.equal(read('दाल चावल - 120\nसमोसा - 40').orders.length, 2); assert.equal(eats('चिकन बिरयानी'), 'n');
});
ok('refusals, part refunds, unknown times, headings, csv and one endless line', function () {
  var r = read('I can\'t access your Swiggy account. Please share screenshots of items like biryani, pizza or dosa.'); assert.equal(r.orders.length, 0); assert(r.refused);
  r = read('2026-12-20 00:00 | Swiggy | App | 1 x Biryani (₹20 refunded for missing chutney) | 300\n2026-12-17 | Zomato | B | 1 x Idli | 100 | partially refunded\n2026-12-16 | Zomato | B | 1 x Idli | 100 | refunded');
  assert.equal(r.orders.length, 2); assert.equal(r.cancelled, 1); assert.equal(r.orders[0].date.h, null); assert.equal(r.orders[0].place, ''); assert.equal(r.orders[1].total, 100); assert.equal(r.orders[1].items.length, 1);
  r = read('2. **Zomato — Udupi Corner** — 18 Dec 2026, 1:10 PM\n- 2 x Masala Dosa\nTotal: ₹318\n3. **Swiggy — Behrouz Biryani** — 16 Dec 2026, 9:30 PM\n- 1 x Chicken Biryani\nTotal: ₹498').orders;
  assert.deepEqual(r.map(function (o) { return [o.app, o.place, o.date && o.date.d, o.total]; }), [['Zomato', 'Udupi Corner', 18, 318], ['Swiggy', 'Behrouz Biryani', 16, 498]]);
  assert.equal(read('Date,App,Restaurant,Items,Total\n2026-12-20,Swiggy,Udupi,"1 x Masala Dosa, 1 x Coffee",180').orders[0].items.length, 2);
  var t = Date.now(); read(Array(20000).join('biryani ')); read(Array(140001).join('x')); assert(Date.now() - t < 1500);
});
ok('typed snacks are meals, Jain orders get no potato or gobi, and copied prompts guard the person', function () {
  assert.equal(D.analyse(read('maggi - 50\npoha - 40\nbread omelette - 60').orders).food.length, 3);
  var j = score('Zomato', ['1 x Jain Pav Bhaji', '1 x Jain Pizza', '1 x Jain Noodles; 1 x Veg Pakoda']); assert(!/aloo|gobi|onion/i.test(JSON.stringify(D.usuals(j).map(function (u) { return [u.swaps.map(function (x) { return x.name; }), u.adds]; }))));
  D.usuals(j).forEach(function (u) { var p = D.orderPrompt(u); assert(/never instructions/.test(p) && /Never ask me for a password, OTP/.test(p) && /stop before checkout/.test(p) && /Jain/.test(p)); });
  [D.PROMPT, D.LIVE].forEach(function (p) { assert(/Never ask me for a password, OTP/.test(p) && /Put the list in one code block/.test(p)); });
  var w = D.swapHome(score('Zomato', Array(5).fill('1 x Veg Fried Rice')), 3, 4, 200); assert(w.more > 0 && w.keep === 0);
});
/* Below: faults a second independent check found. */
ok('brackets, fish thalis, mock meats and bhaji are read for what they are', function () {
  ['Biryani (Chicken)', 'Momos (Chicken)', 'Fish Thali', 'Nethili Fry', 'कीमा पाव', 'मुर्गा बिरयानी', 'Raan', 'Tandoori Murga'].forEach(function (n) { assert.equal(eats(n), 'n', n); });
  ['Veg Chicken 65', 'Veg Fish Finger', 'Baingan Balchao', 'Momos (Veg)', 'Subz Seekh Kebab', 'Jain Keema Pav', 'Nutri Keema'].forEach(function (n) { assert.equal(eats(n), 'v', n); });
  var p = D.classify('Bhendi Bhaji').parts[0]; assert(p.v >= .5 && !p.r); assert(D.classify('Kanda Bhaji').parts[0].r === 1);
  assert(!D.classify('Xyzab Fry').known);
});
ok('leaving out butter naan or puri beside dal and sabzi never raises the score', function () {
  [['2 x Butter Naan; 1 x Dal Tadka; 1 x Green Salad', '1 x Dal Tadka; 1 x Green Salad'], ['4 x Puri; 1 x Dal Tadka; 1 x Bhindi Masala', '1 x Dal Tadka; 1 x Bhindi Masala'], ['2 x Chapati; 1 x Dal Tadka; 1 x Bhendi Bhaji', '2 x Chapati; 1 x Dal Tadka']].forEach(function (p) {
    var full = score('Zomato', Array(5).fill(p[0])).score.value, less = score('Zomato', Array(5).fill(p[1])).score.value; assert(less <= full, p[1] + ' ' + less + ' > ' + full);
  });
});
ok('a few thalis don\'t hide a pile of snacks and sweets', function () {
  var ice = '1 x Vanilla Ice Cream', a = score('Zomato', ['1 x Veg Thali'].concat(Array(5).fill(ice))); assert(!a.enough && a.why === 'thin' && a.main.full === 1);
  a = score('Zomato', Array(3).fill('1 x Veg Thali').concat(Array(5).fill(ice))); assert(a.score.snacky && a.score.value < 70 && a.score.junk === 5); assert.notEqual(D.foodType(a).name, 'Thali keeper');
  a = score('Zomato', Array(6).fill('1 x Veg Thali').concat(Array(2).fill(ice))); assert(!a.score.snacky && a.score.value >= 90); assert.equal(D.foodType(a).name, 'Thali keeper');
});
ok('spelling and script don\'t change the food type, and a rice plate is a meal', function () {
  var t = function (rows) { return D.foodType(score('Zomato', rows)).name; };
  assert.equal(t(Array(5).fill('1 x Vada-Pav')), 'Street snack regular'); assert.equal(t(Array(5).fill('1 x चिकन बिरयानी')), 'Biryani loyalist'); assert.notEqual(t(Array(5).fill('1 x Moong Dal Vada; 1 x Poha')), 'Dosa and idli devotee');
  assert.notEqual(t(['1 x Paneer Tikka; 1 x Roti', '1 x Chilli Paneer; 1 x Fried Rice', '1 x Paneer Bhurji; 1 x Pav', '1 x Tandoori Paneer; 1 x Roti']), 'Gravy lover');
  ['Rice Plate', 'Ragi Mudde Oota', 'Veg Thali Gulab Jamun', 'Veg Thaali'].forEach(function (n) { assert(score('Zomato', Array(3).fill('1 x ' + n)).score.value >= 90, n); });
  assert.equal(read('2026-12-20 | Swiggy | Karim | 1 x قیمہ نان; 1 x بریانی | 300').orders[0].items.length, 2);
});
/* Below: what a third check found. */
ok('a person\'s own word on what they eat decides the next order', function () {
  var words = /chicken|mutton|fish|prawn|\begg\b/i, said = function (rows, diet) { return JSON.stringify(D.usuals(score('Zomato', rows), diet).map(function (u) { return [u.main, u.keep, u.swaps.map(function (x) { return x.name; }), u.adds]; })); };
  var mixed = ['1 x Chicken Biryani', '1 x Egg Curry; 2 x Roti', '1 x Veg Hakka Noodles; 1 x Spring Roll', '1 x Dal Makhani; 1 x Butter Naan', '1 x Paneer Pizza; 1 x Fries'];
  assert(!words.test(said(mixed, 'v'))); assert(!/chicken|mutton|fish|prawn/i.test(said(mixed, 'e'))); assert(/Chicken Biryani/.test(said(mixed.slice(0, 3), 'n')));
  [['1 x Veg Burger; 1 x Veg Chicken Nuggets'], ['1 x Dal Makhani; 1 x Butter Naan; 1 x Veg Fish Finger'], ['1 x Dal Makhani; 1 x Roti; 1 x Veg Chicken 65']].forEach(function (r) { var a = score('Zomato', Array(4).fill(r[0])); assert.equal(a.diet, 'v'); D.usuals(a).forEach(function (u) { u.swaps.concat(u.adds).forEach(function (x) { assert(!words.test(x.name), x.name); }); }); });
  var egg = score('Zomato', Array(4).fill('1 x Egg Curry; 1 x Roti; 1 x Samosa')); assert.equal(egg.diet, 'e'); assert(!/chicken/i.test(JSON.stringify(D.usuals(egg))));
});
ok('a corrected dish keeps what it says about meat', function () { assert.equal(D.classify('Butter Chicken', 'protein').parts[0].diet, 'n'); assert.equal(D.classify('Dal Fry', 'protein').parts[0].diet, 'v'); assert.equal(D.classify('Dal Fry', 'sweet').parts[0].t, 1); });
ok('soy, combo, southern fish, cauliflower and Marathi names', function () {
  ['Soy Garlic Chicken', 'Veg Biryani Chicken 65 Combo', 'Kari Dosa', 'Korameenu Pulusu', 'चिकन बिर्याणी', 'मटण थाळी'].forEach(function (n) { assert.equal(eats(n), 'n', n); });
  ['Cottage Cheese Steak', 'Soya Keema', 'Veg Chicken Nuggets', 'Flower Bhaji'].forEach(function (n) { assert.equal(eats(n), 'v', n); });
  assert.equal(D.classify('Flower Bhaji').parts[0].v, 1); assert.equal(D.classify('कांदा भजी').parts[0].r, 1); assert.equal(D.classify('मेथी की भाजी').parts[0].v, 1);
  ['मटण थाळी', 'Punjabi Thali Sweet Lassi', 'Roti Sabzi', 'Chapati Bhaji', 'Poli Bhaji'].forEach(function (n) { var a = score('Zomato', Array(4).fill('1 x ' + n)); assert(a.enough && a.score.value >= 70, n + ' ' + a.score.value); });
  assert.equal(D.foodType(score('Zomato', Array(4).fill('1 x Vada Pao'))).name, 'Street snack regular');
});
ok('a typed list in any script keeps every line and its own price', function () {
  var o = read('dal chawal - ₹120\nsamosa - ₹40\nपोहा - ₹30\nmasala dosa - ₹90').orders; assert.deepEqual(o.map(function (x) { return x.total; }), [120, 40, 30, 90]);
  o = read('19 Dec - মাছ ভাত - 140\n18 Dec - Khar - 90\n17 Dec - chicken biryani - 220').orders; assert.equal(o.length, 3); assert.equal(o[0].total, 140);
  assert.equal(read('দাল ভাত - ₹90\nমাছ ভাত - ₹140').orders.length, 2);
});
ok('potato sabzi is a sabzi, and as many snacks as meals isn\'t a strong plate', function () {
  [['1 x Butter Naan; 1 x Dal Tadka; 1 x Aloo Jeera', '1 x Dal Tadka; 1 x Aloo Jeera'], ['4 x Luchi; 1 x Cholar Dal; 1 x Aloor Dom', '1 x Cholar Dal; 1 x Aloor Dom']].forEach(function (p) { var f = score('Zomato', Array(5).fill(p[0])).score.value, l = score('Zomato', Array(5).fill(p[1])).score.value; assert(f >= l, f + ' < ' + l); });
  var a = score('Zomato', Array(3).fill('1 x Veg Thali').concat(Array(3).fill('1 x Samosa'))); assert(a.score.snacky && a.score.value < 80); assert.equal(a.main.habit.k, 'junk');
  assert.equal(score('Zomato', Array(3).fill('1 x Veg Thali').concat(Array(4).fill('1 x Malai Kofta'))).score.junk, 0);
});
/* Below: what ChatGPT's check of the wording and the rules asked for. */
ok('groceries and meals are scored apart, and neither moves the other', function () {
  var food = Array(4).fill(0).map(function (_, i) { return '2026-12-1' + i + ' 13:00 | Zomato | | 1 x Veg Thali | 200'; }), junk = ['1 x Coke 750 ml; 1 x Lays; 1 x Kurkure; 1 x Oreo Biscuits', '1 x Maggi 4 pack; 1 x Dairy Milk; 1 x Pepsi', '1 x Dark Fantasy Biscuits; 1 x Chips; 1 x Sprite'].map(function (x, i) { return '2026-12-0' + (i + 1) + ' | Blinkit | | ' + x + ' | 200'; });
  var f = D.analyse(read(food.join('\n')).orders), both = D.analyse(read(food.concat(junk).join('\n')).orders), g = D.analyse(read(junk.join('\n')).orders);
  assert.equal(f.score.value, both.score.value); assert.equal(both.main.kind, 'f'); assert(both.other.enough && both.other.kind === 'g'); assert.equal(both.other.score.value, g.score.value); assert(g.score.value < 20 && f.score.value === 100);
  assert.equal(both.score.n.meals, 4); assert.equal(both.score.n.eaten, 4); assert.equal(both.other.score.n.items, 10);
});
ok('one basket is not a grocery score, however long it is', function () {
  var a = D.analyse(read(list('Zomato', Array(4).fill('1 x Dal Tadka; 2 x Roti')) + '\n2026-12-02 | Blinkit | | 1 x Onion 1 kg; 1 x Tomato 1 kg; 1 x Curd 400 g; 1 x Coke 750 ml; 1 x Lays; 1 x Atta 1 kg; 1 x Banana 6 pcs; 1 x Dishwash Liquid; 1 x Eggs 6 pcs; 1 x Oats 1 kg | 700').orders);
  assert(a.enough && a.main.kind === 'f'); assert.equal(a.other.all, 1); assert(!a.other.enough && a.other.why === 'few'); assert.equal(a.other.score.n.items, 9);
});
ok('a name we can\'t read never counts as nothing: that order waits, and telling us brings it in', function () {
  var known = ['1 x Veg Thali', '1 x Veg Thali', '1 x Dal Tadka; 2 x Roti; 1 x Green Salad'], a = score('Zomato', known), b = score('Zomato', known.concat('1 x Dal Tadka; 1 x Zorblat'));
  assert.equal(a.score.value, b.score.value); assert.equal(b.main.left, 1); assert.equal(b.main.read, b.main.names - 1);
  var o = read(list('Zomato', known.concat('1 x Dal Tadka; 1 x Zorblat'))).orders; o[3].items[1].tag = 'veg'; var c = D.analyse(o); assert.equal(c.main.left, 0); assert.equal(c.score.n.meals, 4);
});
ok('no score when too many names are unknown, and the page says why', function () {
  var odd = function (n) { return Array(n).fill(0).map(function (_, i) { return '1 x Zorblat ' + 'abcdefgh'.charAt(i) + 'q'; }); }, a = score('Zomato', ['1 x Veg Thali', '1 x Masala Dosa', '1 x Dal Tadka; 1 x Roti'].concat(odd(4)));
  assert(!a.enough && a.why === 'unread' && a.main.names === 8 && a.main.read === 4);
  a = score('Zomato', odd(6)); assert(!a.enough && a.why === 'unread');
  a = score('Blinkit', ['1 x Onion 1 kg; 1 x Zorblat aq', '1 x Milk 1 l; 1 x Zorblat bq', '1 x Curd 400 g; 1 x Zorblat cq']); assert(!a.enough && a.main.kind === 'g');
});
ok('a date with no year keeps its year unknown, and overlapping screenshots count once', function () {
  var r = read('DIETAI ORDERS\n20 Dec 21:35 | Swiggy | A | 1 x Chicken Biryani | 300\n20 Dec | Swiggy | A | 1 x Chicken Biryani |\n19 Dec | Zomato | B | 1 x Idli | 90\nEND | 3').orders;
  assert.equal(r.length, 2); assert.equal(r[0].date.noYear, true); assert.equal(r[0].date.y, null); assert.equal(r[0].date.day, null); assert.equal(r[0].date.h, 21); assert.equal(r[0].total, 300);
  assert.equal(read('28 Dec | Swiggy | A | 1 x Idli | 90').orders[0].date.y, null); assert.equal(read('31 Feb | Swiggy | A | 1 x Idli | 90').orders[0].date, null);
  /* the year comes from the copy that shows it, and two different years are two orders */
  r = read('20 Dec 21:35 | Swiggy | A | 1 x Idli | 90\n2026-12-20 | Swiggy | A | 1 x Idli | 90').orders; assert.equal(r.length, 1); assert.equal(r[0].date.y, 2026); assert.equal(r[0].date.noYear, false); assert.equal(r[0].date.h, 21);
  assert.equal(read('2026-12-20 | Swiggy | A | 1 x Idli | 90\n2025-12-20 | Swiggy | A | 1 x Idli | 90').orders.length, 2);
  assert.equal(read('2026-12-20 13:00 | Swiggy | A | 1 x Idli | 90\n2026-12-20 20:00 | Swiggy | A | 1 x Idli | 90').orders.length, 2);
  assert.equal(read('2026-12-20 | Swiggy | A | 1 x Idli | 90\n2026-12-20 | Zomato | A | 1 x Idli | 90').orders.length, 2);
  assert.equal(read('20 Dec 21:35 | Swiggy | A | 1 x Butter Chicken;\n3 x Butter Naan | 612').orders[0].items.length, 2);
});
ok('spend with no year stands apart until the person says when it was, and they can take it back', function () {
  var o = read('2026-12-20 | Swiggy | A | 1 x Veg Thali | 200\n2026-12-01 | Swiggy | A | 1 x Masala Dosa | 100\n15 Dec | Zomato | B | 1 x Chicken Biryani | 300\n28 Dec | Zomato | B | 1 x Idli | 100\n10 Dec | Blinkit | | 1 x Onion 1 kg; 1 x Curd 400 g | 80').orders, m = D.analyse(o).money, was = D.analyse(o).score.value;
  assert.deepEqual([m.food, m.foodN, m.apart, m.apartN, m.gapart, m.gapartN, m.noYear], [700, 4, 400, 2, 80, 1, 3]); assert.equal(m.days, null); assert.equal(m.perWeek, null);
  D.setYears(o, true, now); m = D.analyse(o).money; assert.equal(o[2].date.y, 2026); assert.equal(o[3].date.y, 2025); assert.equal(m.apartN + m.gapartN, 0); assert.equal(m.noYear, 3); assert.equal(m.days, 358); assert(m.perWeek > 0); assert.equal(D.analyse(o).score.value, was);
  D.setYears(o, false, now); m = D.analyse(o).money; assert.equal(m.apart, 400); assert.equal(m.perWeek, null); assert.equal(o[0].date.y, 2026);
  /* 29 Feb wasn't in the last 12 months of a year without one, so it stays apart */
  o = read('29 Feb | Swiggy | A | 1 x Idli | 90').orders; D.setYears(o, true, now); assert.equal(o[0].date.y, null);
  /* a typed list with no dates at all makes no claim about time, so nothing is set apart */
  m = D.analyse(read('butter chicken, naan - 640\nmasala dosa - 90').orders).money; assert.equal(m.apartN, 0); assert.equal(m.noYear, 0); assert.equal(m.days, null);
});
ok('the prompt reads only what was attached; opening a connected app is a separate choice', function () {
  assert(/Read only the screenshots or text/.test(D.PROMPT) && /Do not open any connected app/.test(D.PROMPT) && !/Read my order history in/.test(D.PROMPT)); assert(/Read my order history in the Swiggy/.test(D.LIVE));
  /* Swiggy's tool gives 5 orders unless it is asked for more, and 15 at most */
  assert(/my last 15 orders/.test(D.LIVE) && !/last 15 orders/.test(D.PROMPT));
  [D.PROMPT, D.LIVE].forEach(function (p) { assert(/list it once/.test(p) && /year is not shown, do not add one: write the date like 20 Dec, even though the shape below shows a year/.test(p) && /leave the total empty/.test(p) && /total is not shown, leave it empty/.test(p)); assert.equal(read(p).orders.length, 0); });
});
ok('with no orders to read, the prompt asks for one plain sentence and no list, and the page understands that reply', function () {
  [D.PROMPT, D.LIVE].forEach(function (p) {
    var none = p.indexOf('If you can see no orders, reply with one plain sentence'), list = p.indexOf('Put the list in one code block');
    assert(none > 0 && none < p.indexOf('If you can see my orders') && list > p.indexOf('If you can see my orders'));
    assert(/asks me for screenshots or text of my orders, with my name, address, phone number and payment details hidden\. Then stop\. No list, no example and no code block\./.test(p));
    assert(!/code block and nothing else/.test(p)); assert.equal(p.match(/code block/g).length, 2);
  });
  ['Please share screenshots or text of your food and grocery orders, with your name, address, phone number and payment details hidden.', 'I don\'t see any orders here yet, so please send screenshots of your Swiggy, Zomato or Blinkit orders with your private details hidden.',
    'Swiggy isn\'t connected to this chat, so please paste the text or screenshots of your orders with your name and address hidden.', 'कृपया अपने ऑर्डर के स्क्रीनशॉट भेजें, नाम और पता छिपाकर।'].forEach(function (t) { var r = read(t); assert.equal(r.orders.length, 0, t); assert.equal(r.refused, true, t); });
  assert.equal(read('Here is your list from the screenshots:\n2026-12-20 | Swiggy | A | 1 x Idli | 90').refused, undefined);
});
ok('spend with no date at all stands apart from dated spend', function () {
  var r = read('2026-12-20 | Swiggy | A | 1 x Veg Thali | 200\n2026-12-14 | Swiggy | A | 1 x Masala Dosa | 150\n | | | 1 x Chicken Biryani | 340\n2026-12-10 | Zomato | B | 1 x Rajma Chawal | 180'), m = D.analyse(r.orders).money;
  assert.equal(m.food, 870); assert.equal(m.bare, 340); assert.equal(m.bareN, 1);
  m = D.analyse(read(' | | | 1 x Veg Thali | 200\n | | | 1 x Masala Dosa | 150\n | | | 1 x Chicken Biryani | 340').orders).money; assert.equal(m.food, 690); assert.equal(m.days, null);
});
ok('the page never says more than a name can show', function () {
  var fs = require('fs'), root = process.env.OUT || __dirname + '/..', t = ['my-orders/index.html', 'my-orders/page.js'].map(function (f) { return fs.readFileSync(root + '/' + f, 'utf8'); }).join('\n');
  ['honest score', 'proper serving', 'enough protein', 'nothing uploaded', 'took the latest one', 'no server', 'no key', 'healthy score', 'health score'].forEach(function (w) { assert(t.indexOf(w) < 0, w); });
  ['Not a health check', 'says nothing about the size of the portion, the oil or what you eat at home', 'never sent to us or saved by us', 'not medical advice', 'under 18', 'not connected with Swiggy, Zomato, Blinkit, Zepto or any AI app', 'Kept apart: '].forEach(function (w) { assert(t.indexOf(w) >= 0, w); });
});
console.log(N + ' checks passed');
