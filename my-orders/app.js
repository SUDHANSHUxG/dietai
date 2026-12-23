/* The order score page. Everything here runs on the visitor's own device: nothing pasted is
   sent, logged or stored. Pasted text reaches the page only through textContent. */
(function () {
  'use strict';
  var D = window.DietOrders, $ = function (id) { return document.getElementById(id); };
  var KEY = 'dietai_orders_last';
  var S = { orders: [], res: null, a: null, sample: false, people: 2, thali: null, k: null, pick: 0, meals: 3 };

  /* ------------------------------------------------------------ small helpers */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag), k;
    for (k in attrs || {}) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'on') { for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]); }
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function fill(box, kids) { box.textContent = ''; kids.forEach(function (c) { if (c) box.appendChild(c); }); }
  function rs(n) { n = Math.round(n); try { return '₹' + n.toLocaleString('en-IN'); } catch (e) { return '₹' + n; } }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(d) { return d.d + ' ' + MON[d.m - 1]; }

  var tt;
  function toast(t) { var b = $('toast'); b.textContent = t; b.className = 'on'; clearTimeout(tt); tt = setTimeout(function () { b.className = ''; }, 2600); }

  /* Copies at once, inside the tap, so it still works when the same tap opens another app. */
  function copyNow(text) {
    var t = el('textarea', { readonly: '', 'aria-hidden': 'true', style: 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px' }), ok = false, back = document.activeElement;
    t.value = text; document.body.appendChild(t);
    try { t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(t);
    try { if (back && back.focus) back.focus({ preventScroll: true }); } catch (e) { /* fine */ }
    return ok;
  }
  function copy(text, said) {
    if (copyNow(text)) { toast(said); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(said); }, function () { toast('Copying is blocked here. Hold the text to copy it.'); });
    else toast('Copying is blocked here. Hold the text to copy it.');
  }
  function store(v) {
    try { if (v === undefined) { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && typeof o.s === 'number' && o.s >= 0 && o.s <= 100 && /^\d{4}-\d\d-\d\d$/.test(o.d) ? o : null; } if (v === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return null; }
  }
  function nice(iso) { var p = iso.split('-'); return +p[2] + ' ' + MON[+p[1] - 1]; }

  /* ------------------------------------------------------------ getting orders in */
  function say(t) { $('msg').textContent = t || ''; $('msg').hidden = !t; }

  function run(text, sample) {
    say('');
    try {
      if (!text.trim()) { say('Paste your AI app\'s answer first, or type a few orders.'); $('in').focus(); return; }
      var r = D.parse(text, { now: new Date() });
      if (!r.orders.length) {
        say(/Reply with one code block/.test(text) ? 'That\'s our prompt, not the answer. Paste it into your AI app first, then bring its reply back here.'
          : r.cancelled ? 'Those orders were all cancelled, so there is nothing to score.'
          : 'We couldn\'t find any orders in that. If your AI app said it can\'t see them, attach screenshots of your order pages there and send the prompt again.');
        return;
      }
      S.orders = r.orders; S.res = r; S.sample = sample; S.k = null; S.pick = 0; S.thali = null; S.people = 2;
      draw();
      $('res').hidden = false;
      $('score').focus({ preventScroll: true });
      (sample ? $('fake') : $('score')).scrollIntoView({ block: 'start' });
    } catch (e) { $('res').hidden = true; say('Something in that text stopped us reading it. Try pasting only the list of orders.'); }
  }

  /* ------------------------------------------------------------ words for the result */
  function label(v) { return v >= 80 ? 'Strong plate' : v >= 60 ? 'Good base' : v >= 40 ? 'Half way there' : 'Mostly treats so far'; }
  function only(n, of) { return n === 0 ? 'None' : (n < of / 2 ? 'Only ' + n : String(n)); }

  function reality(a) {
    var s = a.score, c = s.c, m = s.n.meals, e = s.n.eaten, b = s.n.basketItems, food = m && (m >= 3 || b < 3);
    if (!a.worst) return 'Your orders look a lot like a good home thali.';
    if (s.light) return 'Lots of vegetables, but these plates are light on dal, curd, roti or rice.';
    if (a.worst === 'veg') return food ? only(c.vegFull, m) + ' of your ' + m + ' meals had a proper serving of vegetables.' : only(c.bVeg, b) + ' of ' + b + ' groceries ' + (c.bVeg === 1 ? 'was' : 'were') + ' vegetables or fruit.';
    if (a.worst === 'pro') return food ? only(c.proFull, m) + ' of your ' + m + ' meals had a proper serving of protein.' : only(c.bPro, b) + ' of ' + b + ' groceries ' + (c.bPro === 1 ? 'was a' : 'were') + ' protein food' + (c.bPro === 1 ? '.' : 's.');
    if (a.worst === 'whole') return c.maida >= c.rice ? 'Most of your roti, bread and noodles are maida, not whole wheat.' : 'It\'s nearly all rice, with little whole grain.';
    if (a.worst === 'fried') return c.fried + ' of your ' + e + ' orders had something fried or rich (ghee, butter, cream or cheese).';
    return food || !b ? c.sweet + ' of your ' + e + ' orders had a sweet, a sugary drink or a packet.' : c.bSweet + ' of ' + b + ' groceries were sweets, sugary drinks or packets.';
  }
  var GOOD = {
    veg: 'What\'s working: vegetables turn up in most of what you order.',
    pro: 'What\'s working: nearly every meal has protein in it.',
    whole: 'What\'s working: you often pick whole grains.',
    fried: 'What\'s working: you go easy on fried and rich food.',
    sweet: 'What\'s working: you go easy on sweets and sugary drinks.'
  };
  function detail(k, s) {
    var c = s.c, n = s.n, o = [];
    var two = function (full, some, what) { if (n.meals) o.push(full + ' of ' + n.meals + ' meals had a proper serving' + (some ? ', ' + some + ' had a little' : '')); if (n.basketItems >= 3) o.push(what + ' of ' + n.basketItems + ' groceries'); };
    if (k === 'veg') two(c.vegFull, c.vegSome, c.bVeg);
    if (k === 'pro') two(c.proFull, c.proSome, c.bPro);
    if (k === 'whole') { if (n.grains) o.push('In meals: ' + c.whole + ' whole grain, ' + c.rice + ' rice, idli or dosa, ' + c.maida + ' maida'); if (c.bGrain) o.push(c.bWhole + ' of ' + c.bGrain + ' grocery grains were whole'); }
    if (k === 'fried') o.push(c.fried + ' of ' + n.eaten + ' orders had something fried or rich (ghee, butter, cream or cheese)');
    if (k === 'sweet') { if (n.eaten) o.push(c.sweet + ' of ' + n.eaten + ' orders'); if (n.basketItems >= 3) o.push(c.bSweet + ' of ' + n.basketItems + ' groceries'); }
    return o.join(' · ');
  }
  function habitText(h) {
    return { veg: 'Add a salad, a dry sabzi or a veg soup to ' + plural(h.n, 'order'), pro: 'Add dal, curd, egg, paneer or chicken to ' + plural(h.n, 'meal'),
      whole: 'Pick whole wheat roti or millets in ' + plural(h.n, 'meal'), fried: 'Pick the tandoori, steamed or dry version in ' + plural(h.n, 'order'),
      sweet: 'Swap the sweet or sugary drink for chaas or fruit in ' + plural(h.n, 'order') }[h.k];
  }
  var BASKET_TIP = { veg: 'Next basket: add two vegetables and a fruit.', pro: 'Next basket: add dal, eggs, curd or paneer.', whole: 'Next basket: pick atta, oats or brown bread.', sweet: 'Next basket: leave out two packets or sugary drinks and take fruit.' };

  /* ------------------------------------------------------------ drawing */
  function draw() {
    S.a = D.analyse(S.orders);
    if (S.thali == null) S.thali = S.a.diet === 'n' ? 'nonveg' : 'veg';
    $('fake').hidden = !S.sample;
    drawScore(); drawUnread(); drawMoney(); drawNext(); drawCook(); drawRead(); drawActs();
  }

  function ring(v) {
    var c = v >= 60 ? '#0d7a45' : v >= 40 ? '#f08a1c' : '#b4530a', len = 326.7, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('aria-hidden', 'true');
    [['#f1e4d1', len], [c, len * v / 100]].forEach(function (x) {
      var r = document.createElementNS(ns, 'circle'), at = { cx: 60, cy: 60, r: 52, fill: 'none', stroke: x[0], 'stroke-width': 11, 'stroke-linecap': x[1] === len ? 'butt' : 'round', 'stroke-dasharray': x[1] + ' ' + len };
      for (var k in at) r.setAttribute(k, at[k]);
      if (x[1] > 0) svg.appendChild(r);
    });
    return el('div', { 'class': 'ring' }, [svg, el('div', {}, [el('strong', { text: String(v) }), el('span', { text: 'out of 100' })])]);
  }

  function drawScore() {
    var a = S.a, s = a.score, box = $('score'), kids = [], n = a.size;
    if (!a.enough) {
      var why = a.why === 'few' ? ['Almost there: add ' + plural(3 - n, 'more order') + ' for a score.', 'One or two orders can\'t say much about how you eat.']
        : a.why === 'unread' ? ['We couldn\'t read enough of the names to score this fairly.', 'Tell us what they are below and the score will appear.']
        : ['These are mostly snacks or sweets, so there\'s no fair score yet.', 'Add some of your meal orders too. A treat isn\'t a diet.'];
      fill(box, [el('h2', { id: 'real', text: why[0] }), el('p', { 'class': 'sub', style: 'margin-top:8px', text: why[1] }), a.why === 'few' ? el('p', { style: 'margin-top:12px' }, [el('button', { 'class': 'btn ghost sm', type: 'button', text: 'Add more orders', on: { click: toInput } })]) : null]);
      return;
    }
    var v = s.value, last = S.sample ? null : store(), h = D.habit(a);
    kids.push(el('div', { 'class': 'hero' }, [ring(v), el('div', {}, [el('span', { 'class': 'tag' + (v < 60 ? ' mid' : ''), text: label(v) }), el('h2', { id: 'real', text: reality(a) })])]));
    if (last) { var df = v - last.s; kids.push(el('p', { style: 'font-weight:700', text: df > 0 ? 'Up ' + df + ' since ' + nice(last.d) + '.' : df < 0 ? 'Down ' + -df + ' since ' + nice(last.d) + '.' : 'Same as on ' + nice(last.d) + '.' })); }
    if (a.best) kids.push(el('p', { 'class': 'good', text: GOOD[a.best] }));
    if (h) kids.push(el('div', { 'class': 'one' }, [el('h3', { text: 'The one change that helps most' }), el('p', {}, [habitText(h) + ', and the same orders go from ', el('b', { text: String(v) }), ' to ', el('b', { text: String(h.to) }), '.'])]));
    else if (!a.food.length && BASKET_TIP[a.worst]) kids.push(el('div', { 'class': 'one' }, [el('p', { text: BASKET_TIP[a.worst] })]));
    kids.push(el('div', { 'class': 'bars' }, s.parts.map(function (p) {
      if (p.share == null) return null;
      var w = Math.round(p.share * 100);
      return el('div', { 'class': 'bar' }, [el('div', { 'class': 't' }, [el('span', { text: p.name }), el('span', { text: p.pts + ' / ' + p.max })]),
        el('div', { 'class': 'trk', 'aria-hidden': 'true' }, [el('i', { 'class': w >= 70 ? '' : w >= 35 ? 'mid' : 'low', style: 'width:' + Math.max(w, 2) + '%' })]), el('div', { 'class': 'small', text: detail(p.k, s) })]);
    })));
    var pt = a.pattern, facts = [];
    if (pt.top) facts.push('Most ordered: ' + pt.top.name + ', ' + pt.top.n + ' times.');
    if (pt.timed >= 3 && pt.late) facts.push(pt.late + ' of ' + pt.timed + ' orders came after 10 pm.');
    if (facts.length) kids.push(el('ul', { 'class': 'facts' }, facts.map(function (f) { return el('li', { text: f }); })));
    kids.push(el('p', { 'class': 'small', style: 'margin-top:16px', text: (a.confidence === 'good' ? 'Good picture' : a.confidence === 'fair' ? 'Fair picture' : 'Rough picture') + ', from ' + plural(n, 'order') + '. It scores what you order, not your whole diet. Home food, portions and restaurant oil don\'t show in an order.' }));
    fill(box, kids);
  }

  var TAG = [['', 'What is it?'], ['veg', 'Vegetables or fruit'], ['protein', 'Dal, curd, egg, paneer, meat'], ['meal', 'Balanced meal or thali'], ['whole', 'Whole grain'], ['rice', 'Rice, idli or dosa'], ['fried', 'Fried or rich'], ['sweet', 'Sweet, soft drink, packet'], ['skip', 'Not food, leave out']];
  function drawUnread() {
    var box = $('unread'), seen = {}, list = [];
    S.orders.forEach(function (o) { o.items.forEach(function (it) { var k = it.name.toLowerCase(); if ((it.asked || !D.classify(it.name, it.tag).known) && !seen[k]) { seen[k] = 1; list.push(it); } }); });
    box.hidden = !list.length;
    if (!list.length) return;
    var more = list.length - 12;
    fill(box, [el('h2', { id: 'h-un', text: plural(list.length, 'name') + ' we don\'t know' }), el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'They aren\'t in the score until you say what they are.' }),
      el('ul', { 'class': 'list' }, list.slice(0, 12).map(function (it, i) {
        var id = 'tag' + i, sel = el('select', { id: id, on: { change: function () { retag(it.name, this.value, id); } } }, TAG.map(function (t) { var op = el('option', { value: t[0], text: t[1] }); if ((it.tag || '') === t[0]) op.selected = true; return op; }));
        return el('li', { style: 'align-items:center' }, [el('label', { 'for': id, text: it.name }), sel]);
      })), more > 0 ? el('p', { 'class': 'small', style: 'margin-top:8px', text: 'And ' + more + ' more in the list below.' }) : null]);
  }
  function retag(name, tag, id) {
    var k = name.toLowerCase();
    S.orders.forEach(function (o) { o.items.forEach(function (it) { if (it.name.toLowerCase() === k) { it.tag = tag || null; it.asked = true; } }); });
    draw(); if ($(id)) $(id).focus({ preventScroll: true });
    if (S.a.enough) toast('Score: ' + S.a.score.value);
  }

  function seg(name, opts, now, set) {
    return el('div', { 'class': 'seg', role: 'group', 'aria-label': name }, opts.map(function (o) {
      return el('button', { type: 'button', 'aria-pressed': String(o[0] === now), text: o[1], on: { click: function () { set(o[0]); } } });
    }));
  }
  function again(id, fn) { return function (v) { fn(v); var b = document.activeElement, i = b && b.parentNode ? Array.prototype.indexOf.call(b.parentNode.children, b) : -1, g = b && b.parentNode && b.parentNode.getAttribute('aria-label'); drawMoney(); drawCook(); if (g) { var q = $(id).querySelector('[aria-label="' + g + '"]'); if (q && q.children[i]) q.children[i].focus({ preventScroll: true }); } }; }

  function drawMoney() {
    var a = S.a, m = a.money, box = $('money');
    box.hidden = !(m.foodN || m.groc);
    if (box.hidden) return;
    var kids = [el('h2', { id: 'h-mo', text: 'What it costs you' })];
    if (!m.foodN) { fill(box, kids.concat([el('p', { style: 'margin-top:8px', text: rs(m.groc) + ' on ' + plural(m.grocN, 'grocery order') + '.' })])); return; }
    var figs = [[rs(m.food), 'on ' + plural(m.foodN, 'food order') + (m.days && m.foodN === a.foodOrders.length ? ' in ' + m.days + ' days' : '')], [rs(m.avg), 'an order, on average']];
    if (m.perWeek) figs.push(['~' + rs(m.perWeek), 'a week at this pace']); else if (m.groc) figs.push([rs(m.groc), 'on ' + plural(m.grocN, 'grocery order')]);
    kids.push(el('div', { 'class': 'figs', style: 'grid-template-columns:repeat(' + figs.length + ',1fr)' }, figs.map(function (f) { return el('div', {}, [el('b', { text: f[0] }), el('span', { text: f[1] })]); })));
    kids.push(el('p', { 'class': 'lab', text: 'How many people does one order feed?' }), seg('How many people does one order feed?', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], S.people, again('money', function (v) { S.people = v; })));
    kids.push(el('p', { 'class': 'lab', text: 'Compare with a home thali' }), seg('Compare with a home thali', [['veg', 'Veg thali'], ['nonveg', 'Chicken thali']], S.thali, again('money', function (v) { S.thali = v; })));
    var rate = D.THALI[S.thali], per = m.avg / S.people, top = Math.max(per, rate), times = Math.floor(m.avg / (rate * S.people));
    kids.push(el('div', { 'class': 'cmp' }, [
      el('div', {}, [el('b', { text: rs(per) }), ' a person, ordered in', el('i', { 'aria-hidden': 'true', style: 'background:#f08a1c;width:' + per / top * 100 + '%' })]),
      el('div', {}, [el('b', { text: rs(rate) }), ' a person, cooked at home', el('i', { 'aria-hidden': 'true', style: 'background:#0d7a45;width:' + rate / top * 100 + '%' })])
    ]));
    if (times >= 2) kids.push(el('p', { style: 'margin-top:12px' }, ['The ' + rs(m.avg) + ' you spend on one order would buy about ', el('b', { text: times + ' home ' + (S.thali === 'veg' ? 'veg' : 'chicken') + ' thali meals' }), ' for ' + (S.people === 1 ? 'one person' : S.people + ' people') + '.']));
    /* swap some orders for home food */
    var max = a.food.filter(function (p, i) { return p.counted; }).length;
    if (max >= 3 && a.enough) {
      if (S.k == null || S.k > max) S.k = Math.max(1, Math.round(max / 3));
      var lab = el('label', { 'class': 'lab', 'for': 'sl' }), out = el('p', { 'class': 'out', 'aria-live': 'polite' }), sm = el('p', { 'class': 'small', style: 'margin-top:6px' });
      var paint = function () {
        var w = D.swapHome(a, S.k, S.people, rate), full = m.foodN === a.foodOrders.length;
        lab.textContent = 'Cook ' + S.k + ' of these ' + max + ' at home instead';
        out.textContent = (w.keep >= 1 ? 'You keep about ' + rs(w.keep) + ', and' : 'It costs about the same, and') + ' your score goes from ' + a.score.value + ' to ' + w.score + '.';
        sm.textContent = (m.days && full && w.keep >= 1 && m.days >= 7 ? 'At this pace that is about ' + rs(w.keep / m.days * 30) + ' a month. ' : '') + 'It swaps the orders that would gain most, for a full thali each. Ordering less and eating less doesn\'t raise the score.';
      };
      var sl = el('input', { type: 'range', id: 'sl', min: 1, max: max, step: 1, on: { input: function () { S.k = +this.value; paint(); } } });
      sl.value = S.k; paint(); kids.push(lab, sl, out, sm);
    }
    kids.push(el('p', { 'class': 'small', style: 'margin-top:14px', text: 'Home thali: Crisil\'s Roti Rice Rate for ' + D.THALI.month + ', an all-India average for ingredients and cooking gas (veg ' + '₹' + D.THALI.veg + ', chicken ₹' + D.THALI.nonveg + '). It covers roti, rice, dal or chicken, a basic sabzi, curd and salad. It leaves out your time, and prices in your city will differ. Order totals include delivery and other fees.' }));
    fill(box, kids);
  }

  function drawNext() {
    var a = S.a, box = $('next'), list = D.usuals(a);
    box.hidden = !list.length;
    if (!list.length) return;
    if (S.pick >= list.length) S.pick = 0;
    var u = list[S.pick], kids = [el('h2', { id: 'h-nx', text: 'Your usual, made better' }), el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'You keep what you love. Only what helps most changes.' })];
    if (list.length > 1) kids.push(el('div', { style: 'margin-top:12px' }, [(function () {
      var g = seg('Pick an order', list.map(function (x, i) { return [i, x.main.length > 24 ? x.main.slice(0, 22) + '…' : x.main]; }), S.pick, function (i) { S.pick = i; drawNext(); $('next').querySelectorAll('.seg button')[i].focus({ preventScroll: true }); });
      return g;
    })()]));
    var row = function (kind, cls, x, note, from) {
      return el('li', {}, [el('div', {}, [from ? el('s', { text: from }) : null, el('b', { text: (x.qty > 1 ? x.qty + ' x ' : '') + x.name }), note ? el('small', { text: note }) : null]), el('span', { 'class': 'k' + cls, text: kind })]);
    };
    if (u.good) kids.push(el('p', { style: 'margin-top:14px;font-weight:700', text: u.main + ' is already a good plate. Order it again.' }));
    else kids.push(el('ul', { 'class': 'list' }, u.keep.map(function (x) { return row('Keep', '', x, x.note); }).concat(u.swaps.map(function (x) { return row('Swap', ' a', x, x.why, x.from); }), u.adds.map(function (x) { return row('Add', ' a', x, x.why); }))));
    kids.push(el('div', { 'class': 'stack' }, [el('button', { 'class': 'btn main wide', type: 'button', text: 'Copy this order for my AI app', on: { click: function () { copy(D.orderPrompt(u), 'Order copied. Paste it in your AI app'); } } })]));
    kids.push(el('p', { 'class': 'small', style: 'margin-top:10px' }, ['Paste it in an AI app that has Swiggy or Zomato connected and it gets the order ready. You check it, place it and pay. Or order it yourself on ', el('a', { href: 'https://www.swiggy.com/', target: '_blank', rel: 'noopener', text: 'Swiggy' }), ' or ', el('a', { href: 'https://www.zomato.com/', target: '_blank', rel: 'noopener', text: 'Zomato' }), '.']));
    fill(box, kids);
  }

  function drawCook() {
    var box = $('cook'), list = D.basket(S.meals, S.people);
    box.hidden = false;
    fill(box, [el('h2', { id: 'h-ck', text: 'Or cook it: your grocery list' }), el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'For full home thalis for ' + (S.people === 1 ? 'one person' : S.people + ' people') + ', in the amounts India\'s dietary guidelines suggest.' }),
      el('p', { 'class': 'lab', text: 'How many meals?' }), seg('How many meals?', [[3, '3'], [5, '5'], [7, '7'], [10, '10']], S.meals, again('cook', function (v) { S.meals = v; })),
      el('ul', { 'class': 'list' }, list.map(function (x) { return el('li', {}, [el('div', { text: x[0] }), el('b', { style: 'white-space:nowrap', text: x[1] })]); })),
      el('div', { 'class': 'stack' }, [el('button', { 'class': 'btn ghost wide', type: 'button', text: 'Copy this basket for my AI app', on: { click: function () { copy(D.basketPrompt(list, S.meals, S.people), 'Basket copied. Paste it in your AI app'); } } })]),
      el('p', { 'class': 'small', style: 'margin-top:10px', text: 'It fills a cart where Instamart or Zepto is connected. You check it, place it and pay. Raw weights, for an adult who eats about 2,000 kcal a day; add oil and spices you don\'t have.' })]);
  }

  function drawRead() {
    var r = S.res, box = $('read'), items = 0, bits = [];
    S.orders.forEach(function (o) { items += o.items.length; });
    if (r.cancelled) bits.push(plural(r.cancelled, 'cancelled order') + ' left out');
    if (r.dupes) bits.push(plural(r.dupes, 'repeated order') + ' counted once');
    if (r.cut) bits.push('only the first ' + S.orders.length + ' orders were used');
    if (r.claimed && r.claimed !== r.orders.length + r.cancelled + r.dupes) bits.push('your AI app said ' + r.claimed + ', so check that nothing is missing');
    var det = el('details', {}, [el('summary', { text: 'Check the list' }), el('div', {}, [el('ul', { 'class': 'list', style: 'border-top:0;margin-top:0' }, S.orders.map(function (o, i) {
      var head = [o.date ? day(o.date) : null, o.app || null, o.place && o.place !== o.app ? o.place : null, o.total ? rs(o.total) : null].filter(Boolean).join(' · ');
      return el('li', {}, [el('div', {}, [el('div', { text: o.items.map(function (it) { return (it.qty > 1 ? it.qty + ' x ' : '') + it.name; }).join(', ') }), head ? el('small', { text: head }) : null]),
        el('button', { 'class': 'x', type: 'button', 'aria-label': 'Remove order ' + (i + 1), title: 'Remove', text: '×', on: { click: function () { S.orders.splice(i, 1); if (!S.orders.length) { $('res').hidden = true; toInput(); return; } draw(); var d = $('read').querySelector('details'); d.open = true; toast('Removed'); } } })]);
    }))])]);
    fill(box, [el('h2', { id: 'h-rd', text: 'We read ' + plural(S.orders.length, 'order') + ', ' + plural(items, 'item') }), bits.length ? el('p', { 'class': 'sub', style: 'margin-top:6px', text: bits.join('. ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.' }) : null,
      r.perLine ? el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'We counted each line as one order.' }) : null,
      el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'Remove any order that wasn\'t yours, like one for a party.' }), det]);
  }

  function drawActs() {
    var a = S.a, kids = [], can = a.enough && !S.sample, reg = a.region && a.region !== 'pan' ? 'region=' + a.region + '&' : '';
    kids.push(el('a', { 'class': 'btn main', href: '/?' + reg + 'diet=' + ({ n: 'nonveg', e: 'egg', v: 'veg' }[a.diet]) + '#planner', text: 'Get my free home food plan' }));
    if (can) {
      kids.push(el('button', { 'class': 'btn ghost', type: 'button', text: 'Save this score and compare later', on: { click: function () {
        var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
        toast(store({ d: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), s: a.score.value, n: S.orders.length }) ? 'Saved on this phone' : 'This browser doesn\'t allow saving');
      } } }));
      kids.push(el('a', { 'class': 'btn ghost', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent('My food orders scored ' + a.score.value + ' out of 100 on DietAI. What do yours say? https://dietai.in/my-orders/'), text: 'Share only my score on WhatsApp' }));
    }
    kids.push(el('button', { 'class': 'btn ghost', type: 'button', text: S.sample ? 'Add my orders' : 'Start again', on: { click: function () { if (!S.sample) $('in').value = ''; toInput(); } } }));
    fill($('acts'), kids); $('savenote').hidden = !can;
  }

  function toInput() { $('s1').scrollIntoView({ block: 'start' }); }

  function drawLast() {
    var l = store(), b = $('last'); b.hidden = !l; if (!l) return;
    fill(b, [el('span', { text: 'Last time you scored ' + l.s + ', on ' + nice(l.d) + '. Add your latest orders to compare.' }), el('button', { 'class': 'link', type: 'button', text: 'Forget it', on: { click: function () { store(null); b.hidden = true; toast('Forgotten'); } } })]);
  }

  function drawHow() {
    var li = function (b, t) { return el('li', {}, [el('b', { text: b + ' ' }), t]); }, src = function (t, u) { return el('a', { href: u, target: '_blank', rel: 'noopener', text: t }); };
    fill($('how'), [
      el('p', { text: 'We match each dish or product name to what is normally in it, then look at five things across all your orders. A menu name is a good clue, not a lab test.' }),
      el('ul', {}, [
        li('Vegetables and fruit, 30 points.', 'Full marks when about 8 in 10 meals have a proper serving.'),
        li('Protein foods, 20 points.', 'Dal, rajma, curd, paneer, egg, chicken, fish. Full marks at about 8 in 10 meals.'),
        li('Whole grains, 15 points.', 'Whole wheat, millets and oats count fully, rice, idli and dosa count half, maida doesn\'t count.'),
        li('Easy on fried and rich food, 20 points.', 'No points lost for up to 1 in 5 orders. Biryani and butter, cream or cheese dishes count half as much as deep fried.'),
        li('Easy on sweets, sugary drinks and packets, 15 points.', 'No points lost for up to 1 in 5 orders.')
      ]),
      el('p', {}, ['The five things come from ', src('ICMR-NIN\'s Dietary Guidelines for Indians, 2024', 'https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf'), ': vegetables in every meal, cereals with enough dal, at least half of cereals as whole grain, and less oil, sugar and ultra-processed food. The points and cut-offs are DietAI\'s own judgement.']),
      el('p', { text: 'What we can\'t see: food you cook, how much of an order you ate, who shared it, and how much oil a kitchen used. That is why there are no calories here.' }),
      el('p', { text: 'Ordering less never raises the score, and skipping a meal never helps it.' })
    ]);
  }

  /* ------------------------------------------------------------ wiring */
  if (!D) { say('This page didn\'t load fully. Please refresh it.'); return; }
  $('prompt').textContent = D.PROMPT;
  $('copy').addEventListener('click', function () { copy(D.PROMPT, 'Prompt copied. Paste it in your AI app'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (x) { x.addEventListener('click', function () { if (copyNow(D.PROMPT)) toast('Prompt copied. Paste it in ' + x.textContent); else copy(D.PROMPT, 'Prompt copied. Paste it in ' + x.textContent); }); });
  $('go').addEventListener('click', function () { run($('in').value, false); });
  $('sample').addEventListener('click', function () { run(D.SAMPLE, true); });
  $('mine').addEventListener('click', toInput);
  if (navigator.clipboard && navigator.clipboard.readText) {
    $('paste').hidden = false;
    $('paste').addEventListener('click', function () {
      navigator.clipboard.readText().then(function (t) { if (!t.trim()) { toast('There\'s nothing copied yet'); return; } $('in').value = t; run(t, false); }, function () { $('in').focus(); toast('Hold the box and choose Paste'); });
    });
  }
  drawHow(); drawLast();
})();
