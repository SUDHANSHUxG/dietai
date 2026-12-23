/* The order score page. Everything here runs on the visitor's own device: nothing pasted is
   sent, logged or stored. Pasted text reaches the page only through textContent. */
(function () {
  'use strict';
  var D = window.DietOrders, $ = function (id) { return document.getElementById(id); };
  var KEY = 'dietai_orders_last', GOAL = 'dietai_orders_goal';
  var S = { orders: [], res: null, a: null, sample: false, people: null, thali: null, k: null, pick: 0, meals: 3, fresh: false, card: null };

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
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(said); }, function () { sheet(text); });
    else sheet(text);
  }
  /* Where a browser blocks copying, show the text itself so it can still be taken. */
  function sheet(text) {
    var old = $('sheet'), back = document.activeElement; if (old) document.body.removeChild(old);
    var t = el('textarea', { readonly: '', rows: '8', 'aria-label': 'Text to copy' }), close = function () { document.body.removeChild(b); if (back && back.focus) back.focus({ preventScroll: true }); };
    t.value = text;
    var b = el('div', { id: 'sheet', role: 'dialog', 'aria-label': 'Copy this text' }, [el('b', { text: 'Your browser blocked copying' }), el('p', { 'class': 'small', text: 'Hold the text, choose Select all, then Copy.' }), t, el('button', { 'class': 'btn main wide', type: 'button', text: 'Close', on: { click: close } })]);
    b.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    document.body.appendChild(b); t.focus({ preventScroll: true }); t.select();
  }
  function store(v) {
    try { if (v === undefined) { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && typeof o.s === 'number' && o.s >= 0 && o.s <= 100 && /^\d{4}-\d\d-\d\d$/.test(o.d) ? o : null; } if (v === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return null; }
  }
  /* The challenge: which habit, how many orders, how many done. Nothing about the orders themselves. */
  function goal(v) {
    try { if (v === undefined) { var o = JSON.parse(localStorage.getItem(GOAL) || 'null'); return o && DO[o.k] && o.n >= 1 && o.n <= 5 && o.t >= 0 && o.t <= o.n ? { k: o.k, n: Math.round(o.n), t: Math.round(o.t), diet: o.diet === 'n' || o.diet === 'e' ? o.diet : 'v' } : null; } if (v === null) localStorage.removeItem(GOAL); else localStorage.setItem(GOAL, JSON.stringify(v)); return true; } catch (e) { return null; }
  }
  function today() { var d = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function nice(iso) { var p = iso.split('-'); return +p[2] + ' ' + MON[+p[1] - 1]; }

  /* ------------------------------------------------------------ getting orders in */
  function say(t) { $('msg').textContent = t || ''; $('msg').hidden = !t; }

  function run(text, sample) {
    say('');
    try {
      if (!text.trim()) { say('Paste your AI app\'s answer first, or type a few orders.'); $('in').focus(); return; }
      var r = D.parse(text, { now: new Date() });
      if (!r.orders.length) {
        $('res').hidden = true;
        say(/Reply with one code block/.test(text) ? 'That\'s our prompt, not the answer. Paste it into your AI app first, then bring its reply back here.'
          : r.cancelled ? 'Those orders were all cancelled, so there is nothing to score.'
          : r.refused ? 'Your AI app said it can\'t see your orders. Attach screenshots of your order pages there and send the prompt again, then paste its new answer here.'
          : 'We couldn\'t find any orders in that. If your AI app said it can\'t see them, attach screenshots of your order pages there and send the prompt again.');
        return;
      }
      S.orders = r.orders; S.res = r; S.sample = sample; S.k = null; S.pick = 0; S.thali = null; S.people = sample ? 2 : null; S.diet = null; S.fix = false; S.list = false; S.fresh = true;
      draw();
      $('res').hidden = false;
      $('score').focus({ preventScroll: true });
      (sample ? $('fake') : $('score')).scrollIntoView({ block: 'start' });
    } catch (e) { $('res').hidden = true; say('Something in that text stopped us reading it. Try pasting only the list of orders.'); }
  }

  /* ------------------------------------------------------------ words for the result */
  function label(v) { return v >= 80 ? 'Strong plate' : v >= 60 ? 'Good base' : v >= 40 ? 'Half way there' : 'Room to grow'; }
  function only(n, of) { return n === 0 ? 'None' : (n < of / 2 ? 'Only ' + n : String(n)); }

  function reality(a) {
    var s = a.score, c = s.c, m = s.n.meals, e = s.n.eaten, b = s.n.basketItems, food = s.parts.every(function (p) { return p.k !== a.worst || p.from === 'f'; });
    var of = function (n, one, many) { return (n === 0 ? 'None' : n < b / 3 ? 'Only ' + n : String(n)) + ' of ' + b + ' groceries ' + (n === 1 ? one : many) + '.'; };
    var meals = function (n, had) { return m === 1 ? 'The one meal here had ' + (n ? '' : 'no ') + (n ? 'a ' : '') + had + '.' : only(n, m) + ' of your ' + m + ' meals had a ' + had + '.'; };
    if (s.snacky) return s.junk + ' of your ' + e + ' orders were only a snack, a sweet or a drink.';
    if (s.light) return 'Lots of vegetables, but most of these plates have no dal, curd, roti or rice.';
    if (!a.worst || s.value >= 90) return a.groc.length > a.food.length ? 'Your baskets hold most of what a good home thali needs.' : c.full >= m * .6 ? 'Your orders look a lot like a good home thali.' : 'These orders hold up well.';
    if (a.worst === 'veg') return food ? meals(c.vegFull, 'proper serving of vegetables') : of(c.bVeg, 'was a vegetable or fruit', 'were vegetables or fruit');
    if (a.worst === 'pro') return food ? meals(c.proFull, 'proper serving of protein') : of(c.bPro, 'was a protein food', 'were protein foods');
    if (a.worst === 'whole' && !food) return only(c.bWhole, c.bGrain) + ' of the ' + plural(c.bGrain, 'grain, bread or noodle pack') + ' you bought ' + (c.bWhole === 1 ? 'was' : 'were') + ' whole grain.';
    if (a.worst === 'whole') return c.none >= c.maida ? c.none + ' of your ' + m + ' meals came without roti, rice or another grain. If you make those at home, you\'re fine.' : c.maida + ' of your ' + m + ' meals came with maida (naan, white bread or noodles), not whole wheat.';
    if (a.worst === 'fried') return c.fried + ' of your ' + e + ' orders had something fried or rich (ghee, butter, cream or cheese).';
    return food ? c.sweet + ' of your ' + e + ' orders had a sweet, a sugary drink or a packet.' : c.bSweet + ' of ' + b + ' groceries were sweets, sugary drinks or packets.';
  }
  var GOOD = {
    veg: 'What\'s working: vegetables turn up in most of your meals.',
    pro: 'What\'s working: most of your meals have protein in them.',
    whole: 'What\'s working: most of your meals come with whole grains.',
    fried: 'What\'s working: you go easy on fried and rich food.',
    sweet: 'What\'s working: you go easy on sweets and sugary drinks.'
  };
  var GOODB = {
    veg: 'What\'s working: you buy plenty of vegetables and fruit.',
    pro: 'What\'s working: there\'s enough protein food in your basket.',
    whole: 'What\'s working: most of the grains you buy are whole.',
    sweet: 'What\'s working: you go easy on packets and sugary drinks.'
  };
  function good(a) { var p = a.score.parts.filter(function (x) { return x.k === a.best; })[0]; return a.groc.length > a.food.length && GOODB[p.k] ? GOODB[p.k] : GOOD[p.k]; }
  function detail(k, s) {
    var c = s.c, n = s.n, o = [];
    var two = function (full, some, what) { if (n.meals) o.push(full + ' of ' + n.meals + ' meals had a proper serving' + (some ? ', ' + some + ' had a little' : '')); if (n.basketItems >= 3) o.push(what + ' of ' + n.basketItems + ' groceries'); };
    if (k === 'veg') two(c.vegFull, c.vegSome, c.bVeg);
    if (k === 'pro') two(c.proFull, c.proSome, c.bPro);
    if (k === 'whole') { if (n.meals) o.push('Meals: ' + c.whole + ' with whole grain, ' + c.rice + ' with rice, idli or dosa, ' + c.maida + ' with maida' + (c.none ? ', ' + c.none + ' with none' : '')); if (c.bGrain) o.push(c.bWhole + ' of ' + c.bGrain + ' grocery grains were whole'); }
    if (k === 'fried') o.push(c.fried + ' of ' + n.eaten + ' orders had something fried or rich (ghee, butter, cream or cheese)');
    if (k === 'sweet') { if (n.eaten) o.push(c.sweet + ' of ' + n.eaten + ' orders'); if (n.basketItems >= 3) o.push(c.bSweet + ' of ' + n.basketItems + ' groceries'); }
    return o.join(' · ');
  }
  var PROT = { v: 'dal, curd or paneer', e: 'dal, curd, egg or paneer', n: 'dal, curd, egg, paneer or chicken' };
  var DO = { veg: 'Add a salad or a dry sabzi to ', pro: 'Add PROT to ', whole: 'Have whole wheat roti or millets with ', fried: 'Pick the tandoori, steamed or dry version in ', sweet: 'Swap the sweet or sugary drink for chaas or fruit in ', junk: 'Pick a thali or another full meal in place of just a snack or sweet in ',
    bsweet: 'Swap one packet or sugary drink for fruit or nuts in ', bveg: 'Add two vegetables and a fruit to ', bpro: 'Add PROT to ', bwhole: 'Pick atta, oats or brown bread in ' };
  function doText(k, diet, tail) { return DO[k].replace('PROT', PROT[diet]) + tail; }
  function habitText(h) {
    if (h.k === 'bsweet') return 'Swap ' + h.n + ' of the packets or sugary drinks for fruit or nuts';
    if (h.k === 'bveg') return 'Add ' + (h.n === 1 ? 'one more vegetable or fruit' : h.n + ' more vegetables or fruits');
    if (h.k === 'bpro') return 'Add ' + (h.n === 1 ? 'one pack' : h.n + ' packs') + ' of ' + PROT[S.a.diet];
    if (h.k === 'bwhole') return 'Pick a whole grain kind (atta, oats, brown bread) for ' + h.n + ' of your breads, noodles or rice';
    return doText(h.k, S.a.diet, plural(h.n, 'order'));
  }
  function shop(k) { return k.charAt(0) === 'b'; }

  /* ------------------------------------------------------------ drawing */
  function draw() {
    S.a = D.analyse(S.orders);
    if (S.diet) S.a.diet = S.diet;                              /* their word beats our guess */
    if (S.thali == null) S.thali = S.a.diet === 'n' ? 'nonveg' : 'veg';
    $('fake').hidden = !S.sample;
    drawScore(); drawUnread(); drawMoney(); drawNext(); drawCook(); drawRead(); drawActs();
  }

  /* The score as a steel thali: five bowls, each as full as that part of the score. Only numbers and
     fixed words go in, never anything that was pasted. The same drawing makes the picture to share. */
  var BOWL = { veg: ['Veg', '& fruit'], pro: ['Protein', ''], whole: ['Whole', 'grains'], fried: ['Easy on', 'fried'], sweet: ['Easy on', 'sweets'] };
  function thali(s, id) {
    var o = '<defs><radialGradient id="' + id + 'p" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#fbfcfd"/><stop offset="1" stop-color="#b4bbc3"/></radialGradient><linearGradient id="' + id + 'l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f9a57"/><stop offset="1" stop-color="#0a6338"/></linearGradient></defs>' +
      '<rect x="22" y="22" width="256" height="256" rx="104" fill="url(#' + id + 'l)" transform="rotate(14 150 150)"/><circle cx="150" cy="150" r="130" fill="#9aa2ab"/><circle cx="150" cy="150" r="127" fill="url(#' + id + 'p)"/><circle cx="150" cy="150" r="118" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>';
    s.parts.forEach(function (p, i) {
      var t = (-90 + 72 * i) * Math.PI / 180, x = 150 + 79 * Math.cos(t), y = 150 + 79 * Math.sin(t), h = p.share, w = BOWL[p.k];
      x = +x.toFixed(1); y = +y.toFixed(1);
      o += '<circle cx="' + x + '" cy="' + y + '" r="37" fill="#8f979f"/><circle cx="' + x + '" cy="' + y + '" r="34.5" fill="#fffaf2"/>';
      if (h != null) o += '<clipPath id="' + id + i + '"><circle cx="' + x + '" cy="' + y + '" r="34.5"/></clipPath><g clip-path="url(#' + id + i + ')"><rect class="lvl" x="' + (x - 35) + '" y="' + (y + 34.5 - 69 * Math.max(h, .06)).toFixed(1) + '" width="70" height="' + (69 * Math.max(h, .06) + 1).toFixed(1) + '" fill="' + (h >= .7 ? '#8fd3ab' : h >= .35 ? '#fbc77f' : '#eda685') + '"/></g>';
      o += '<g text-anchor="middle" font-size="12.5" font-weight="700" fill="' + (h == null ? '#8a7765' : '#2b1a0c') + '"><text x="' + x + '" y="' + (y + (w[1] ? -1.5 : 4.5)) + '">' + w[0].replace('&', '&amp;') + '</text>' + (w[1] ? '<text x="' + x + '" y="' + (y + 12.5) + '">' + w[1].replace('&', '&amp;') + '</text>' : '') + '</g>';
    });
    return o + '<circle cx="150" cy="150" r="40" fill="#fff" stroke="#f08a1c" stroke-width="3"/><g text-anchor="middle" fill="#2b1a0c"><text class="num" x="150" y="157" font-size="37" font-weight="800" letter-spacing="-1">' + s.value + '</text><text x="150" y="173" font-size="11.5" fill="#6a5644">out of 100</text></g>';
  }
  var FONT = 'font-family="system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif"', NS = 'xmlns="http://www.w3.org/2000/svg"';
  function thaliEl(s) {
    var n = document.importNode(new DOMParser().parseFromString('<svg ' + NS + ' viewBox="0 0 300 300" ' + FONT + '>' + thali(s, 'th') + '</svg>', 'image/svg+xml').documentElement, true);
    n.setAttribute('class', 'thali' + (S.fresh ? ' new' : '')); n.setAttribute('aria-hidden', 'true');
    if (S.fresh && !(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) && window.requestAnimationFrame) {
      var num = n.querySelector('.num'), t0 = null, step = function (t) { if (t0 == null) t0 = t; var f = Math.min(1, (t - t0) / 900); num.textContent = Math.round(s.value * (1 - Math.pow(1 - f, 3))); if (f < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); setTimeout(function () { num.textContent = s.value; }, 1200);
    }
    S.fresh = false;
    return n;
  }
  function cardSvg(s, ty) {
    var c = function (y, size, w, col, t) { return '<text x="540" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="' + w + '" fill="' + col + '">' + t.replace(/&/g, '&amp;') + '</text>'; };
    return '<svg ' + NS + ' width="1080" height="1350" viewBox="0 0 1080 1350" ' + FONT + '><rect width="1080" height="1350" fill="#fff8ee"/><rect width="1080" height="16" fill="#f08a1c"/><circle cx="980" cy="90" r="260" fill="#f6b93b" fill-opacity=".18"/><circle cx="60" cy="1230" r="240" fill="#0d7a45" fill-opacity=".08"/>' +
      c(122, 46, 700, '#6a5644', 'What my food orders really say') + '<g transform="translate(180 165) scale(2.4)">' + thali(s, 'cd') + '</g>' +
      c(990, 44, 700, '#0a6338', label(s.value)) + c(1078, 76, 800, '#2b1a0c', ty.name) + c(1140, 38, 500, '#6a5644', ty.line) + c(1258, 42, 800, '#2b1a0c', 'What do yours say?') + c(1310, 36, 600, '#0d7a45', 'dietai.in/my-orders') + '</svg>';
  }
  /* Made ready before the tap, because a phone only opens its share sheet straight from one. */
  function makeCard(svg, done) {
    var im = new Image();
    im.onload = function () { try { var c = el('canvas', { width: 1080, height: 1350 }); c.getContext('2d').drawImage(im, 0, 0, 1080, 1350); c.toBlob(function (b) { done(b); }, 'image/png'); } catch (e) { done(null); } };
    im.onerror = function () { done(null); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function shareCard() {
    var b = S.card, f = null, v = S.a.score.value;
    if (!b) { toast('The picture isn\'t ready. Take a screenshot instead.'); return; }
    try { f = new File([b], 'my-food-score.png', { type: 'image/png' }); } catch (e) { f = null; }
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], text: shareText(v) }).catch(function () { /* closed */ }); return; }
    var u = URL.createObjectURL(b), l = el('a', { href: u, download: 'my-food-score.png' }); document.body.appendChild(l); l.click(); document.body.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); toast('Picture saved');
  }
  function shareText(v) { return 'My food orders scored ' + v + ' out of 100 on DietAI. What do yours say? https://dietai.in/my-orders/'; }
  function shareBox(s, ty) {
    var svg = cardSvg(s, ty), b = el('div', { id: 'sharebox', hidden: '' }), fake = S.sample;
    S.card = null; makeCard(svg, function (x) { S.card = x; });
    b.appendChild(el('img', { alt: 'Your score card: ' + s.value + ' out of 100, ' + ty.name, width: 1080, height: 1350, src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }));
    b.appendChild(el('p', { 'class': 'small', text: fake ? 'This one is from the sample orders. Yours will show your own score.' : 'This picture and one line with your score are shared. Your orders never are.' }));
    if (!fake) b.appendChild(el('div', { 'class': 'stack' }, [el('button', { 'class': 'btn main wide', type: 'button', text: 'Share this picture', on: { click: shareCard } }), el('a', { 'class': 'btn ghost wide', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent(shareText(s.value)), text: 'Send only the score on WhatsApp' })]));
    return [el('button', { 'class': 'btn ghost wide', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'sharebox', style: 'margin-top:18px', text: fake ? 'See the card you can share' : 'Share my score card', on: { click: function () { b.hidden = !b.hidden; this.setAttribute('aria-expanded', String(!b.hidden)); if (!b.hidden) this.scrollIntoView({ block: 'start' }); } } }), b];
  }

  /* ------------------------------------------------------------ the challenge */
  function goalBox(g, after) {
    var left = g.n - g.t, dots = [], set = function (t) { g.t = t; goal(g); after(); if (g.t === g.n) toast('Done. Well eaten!'); };
    for (var i = 0; i < g.n; i++) (function (i) {
      dots.push(el('button', { type: 'button', 'class': 'dot', 'aria-pressed': String(i < g.t), 'aria-label': (shop(g.k) ? 'Basket ' : 'Order ') + (i + 1) + ' done', text: i < g.t ? '✓' : String(i + 1), on: { click: function () { set(g.t === i + 1 ? i : i + 1); } } }));
    })(i);
    return [el('h3', { text: left ? 'Your challenge' : 'Challenge done' }),
      el('p', { text: left ? doText(g.k, g.diet, 'your next ' + (g.n === 1 ? 'order' : g.n + (shop(g.k) ? ' baskets' : ' orders'))) + '. Tick each one here.' : 'Now bring in your latest orders and see your new score.' }),
      el('div', { 'class': 'dots', role: 'group', 'aria-label': 'Challenge progress' }, dots)];
  }

  function drawScore() {
    var a = S.a, s = a.score, box = $('score'), kids = [], n = a.size;
    if (!a.enough) {
      var why = a.why === 'few' ? ['Almost there: add ' + plural(3 - n, 'more order') + ' for a score.', 'One or two orders can\'t say much about how you eat.']
        : a.why === 'unread' ? ['We couldn\'t read enough of the names to score this fairly.', 'Tell us what they are below and the score will appear.']
        : ['Almost there: a fair score needs at least 3 full meals.', (a.full ? 'These orders have ' + a.full + '. ' : '') + 'Snacks, sweets, drinks, sides on their own and names we don\'t know aren\'t counted as a meal. Add a few of your meal orders too.'];
      fill(box, [el('h2', { id: 'real', text: why[0] }), el('p', { 'class': 'sub', style: 'margin-top:8px', text: why[1] }), a.why === 'few' ? el('p', { style: 'margin-top:12px' }, [el('button', { 'class': 'btn ghost sm', type: 'button', text: 'Add more orders', on: { click: toInput } })]) : null]);
      return;
    }
    var v = s.value, last = S.sample ? null : store(), h = D.habit(a);
    var up = v < 40 ? 40 : v < 60 ? 60 : v < 80 ? 80 : 0, ty = D.foodType(a), g = S.sample ? null : goal();
    kids.push(el('div', { 'class': 'hero' }, [thaliEl(s), el('p', { 'class': 'sr', text: 'Your score is ' + v + ' out of 100.' }),
      el('p', {}, [el('span', { 'class': 'tag' + (v < 60 ? ' mid' : ''), text: label(v) }), up ? el('span', { 'class': 'small', text: plural(up - v, 'point') + ' to "' + label(up) + '"' }) : null]),
      el('h2', { id: 'real', text: reality(a) }),
      el('p', { 'class': 'type' }, ['Your food type: ', el('b', { text: ty.name }), '. ' + ty.line])]));
    if (last && last.d < today()) { var df = v - last.s; kids.push(el('p', { style: 'font-weight:700', text: df > 0 ? 'Up ' + df + ' since ' + nice(last.d) + '.' : df < 0 ? 'Down ' + -df + ' since ' + nice(last.d) + '.' : 'Same as on ' + nice(last.d) + '.' })); }
    if (a.best) kids.push(el('p', { 'class': 'good', text: good(a) }));
    if (h) kids.push(el('div', { 'class': 'one' }, [el('h3', { text: 'The one change that helps most' }), el('p', {}, [habitText(h) + ', and the same ' + (shop(h.k) ? 'groceries' : 'orders') + ' go from ', el('b', { text: String(v) }), ' to ', el('b', { text: String(h.to) }), '.']),
      S.sample || (g && g.k === h.k && g.t < g.n) ? null : el('button', { 'class': 'btn main sm', type: 'button', style: 'margin-top:12px', text: 'Try it in my next ' + (shop(h.k) ? '3 baskets' : h.n === 1 ? 'order' : Math.min(h.n, 5) + ' orders'), on: { click: function () { if (goal({ k: h.k, n: shop(h.k) ? 3 : Math.min(h.n, 5), t: 0, diet: a.diet })) { drawScore(); drawLast(); toast('Challenge on. Tick each ' + (shop(h.k) ? 'basket' : 'order') + ' here'); } else toast('This browser doesn\'t allow saving'); } } })]));
    if (g) kids.push(el('div', { 'class': 'one', id: 'goal' }, goalBox(g, function () { drawScore(); drawLast(); })));
    kids = kids.concat(shareBox(s, ty));
    kids.push(el('details', { style: 'margin-top:14px' }, [el('summary', { text: 'What\'s in each bowl' }), el('div', {}, [el('div', { 'class': 'bars' }, s.parts.map(function (p) {
      if (p.share == null) return null;
      var w = Math.round(p.share * 100);
      return el('div', { 'class': 'bar' }, [el('div', { 'class': 't' }, [el('span', { text: p.name }), el('span', { text: p.pts + ' / ' + p.max })]),
        el('div', { 'class': 'trk', 'aria-hidden': 'true' }, [el('i', { 'class': w >= 70 ? '' : w >= 35 ? 'mid' : 'low', style: 'width:' + Math.max(w, 2) + '%' })]), el('div', { 'class': 'small', text: detail(p.k, s) })]);
    })), s.snacky || s.lightcap ? el('p', { 'class': 'small', style: 'margin-top:12px', text: 'The bowls add up to more, but the score stops at ' + v + ' because ' + (s.snacky ? s.junk + ' of ' + s.n.eaten + ' orders were only a snack, a sweet or a drink.' : 'most of these plates have vegetables but no dal, curd, roti or rice.') }) : null])]));
    var pt = a.pattern, facts = [], odds = {}, odd = 0;
    S.orders.forEach(function (o) { o.items.forEach(function (it) { var k = it.name.toLowerCase(); if (!odds[k] && !D.classify(it.name, it.tag).known) { odds[k] = 1; odd++; } }); });
    if (pt.top) facts.push('Most ordered: ' + pt.top.name + ', ' + pt.top.n + ' times.');
    if (pt.timed >= 3 && pt.late) facts.push(pt.late + ' of ' + pt.timed + ' orders came after 10 pm.');
    if (facts.length) kids.push(el('ul', { 'class': 'facts' }, facts.map(function (f) { return el('li', { text: f }); })));
    kids.push(el('p', { 'class': 'small', style: 'margin-top:16px', text: (a.confidence === 'good' ? 'Good picture' : a.confidence === 'fair' ? 'Fair picture' : 'Rough picture') + ', from ' + plural(n, 'order') + (odd ? ', leaving out ' + plural(odd, 'name') + ' we don\'t know' : '') + '. It scores what you order, not your whole diet. Home food, portions and restaurant oil don\'t show in an order.' }));
    fill(box, kids);
  }

  var TAG = [['', 'What is it?'], ['veg', 'Vegetables or fruit'], ['protein', 'Dal, curd, egg, paneer, meat'], ['meal', 'Balanced meal or thali'], ['whole', 'Whole grain'], ['rice', 'Rice, idli or dosa'], ['fried', 'Fried or rich'], ['sweet', 'Sweet, soft drink, packet'], ['skip', 'Not food, leave out']];
  function drawUnread() {
    var box = $('unread'), seen = {}, list = [];
    S.orders.forEach(function (o) { o.items.forEach(function (it) { var k = it.name.toLowerCase(); if ((it.asked || !D.classify(it.name, it.tag).known) && !seen[k]) { seen[k] = 1; list.push(it); } }); });
    box.hidden = !list.length;
    if (!list.length) return;
    var more = list.length - 12, left = list.filter(function (it) { return !it.tag; }).length;
    fill(box, [el('h2', { id: 'h-un', text: left ? plural(left, 'name') + ' we don\'t know' : 'Thanks, that\'s in the score now' }), el('p', { 'class': 'sub', style: 'margin-top:6px', text: !left ? 'Change it here if it isn\'t right.' : left === 1 ? 'It isn\'t in the score until you say what it is.' : 'They aren\'t in the score until you say what they are.' }),
      el('ul', { 'class': 'list fix' }, list.slice(0, 12).map(function (it, i) {
        var id = 'tag' + i, sel = el('select', { id: id, on: { change: function () { retag(it.name, this.value, id); } } }, TAG.map(function (t) { var op = el('option', { value: t[0], text: t[1] }); if ((it.tag || '') === t[0]) op.selected = true; return op; }));
        return el('li', {}, [el('div', {}, [el('label', { 'for': id, text: it.name }), sel])]);
      })), more > 0 ? el('p', { 'class': 'small', style: 'margin-top:8px', text: 'And ' + more + ' more in the list below.' }) : null]);
  }
  /* our own reading of a dish, in words */
  function reading(name) {
    var c = D.classify(name), o = { v: 0, p: 0, r: 0, t: 0, g: null, d: '', st: false }, w = [];
    if (!c.known) return 'We don\'t know this one';
    if (!c.food) return 'We read: not food';
    c.parts.forEach(function (p) { ['v', 'p', 'r', 't'].forEach(function (k) { o[k] = Math.max(o[k], p[k]); }); if (p.g != null) o.g = Math.max(o.g || 0, p.g); if (p.starch) o.st = true; if (p.diet === 'n') o.d = 'non-veg'; else if (p.diet === 'e' && !o.d) o.d = 'egg'; });
    if (o.v) w.push(o.v >= 1 ? 'vegetables or fruit' : 'some vegetables');
    if (o.p) w.push(o.p >= 1 ? 'protein' : 'a little protein');
    if (o.g != null) w.push(o.g >= 1 ? 'whole grain' : o.g > 0 ? 'rice, idli or dosa' : 'maida');
    if (o.st && !o.v) w.push('potato');
    if (o.r) w.push(o.r >= 1 ? 'fried' : 'rich');
    if (o.t) w.push('sweet or packet');
    if (o.d) w.push(o.d);
    return 'We read: ' + (w.join(', ') || 'counts neither way');
  }
  function fixList() {
    var seen = {}, list = [];
    S.orders.forEach(function (o) { o.items.forEach(function (it) { var k = it.name.toLowerCase(); if (!seen[k]) { seen[k] = 1; list.push(it); } }); });
    return el('ul', { 'class': 'list', style: 'border-top:0;margin-top:0' }, list.slice(0, 150).map(function (it, i) {
      var id = 'fix' + i, known = D.classify(it.name).known, sel = el('select', { id: id, 'aria-describedby': id + 'r', on: { change: function () { retag(it.name, this.value, id, true); } } }, TAG.map(function (t) { var op = el('option', { value: t[0], text: t[0] ? t[1] : known ? 'That\'s right' : 'What is it?' }); if ((it.tag || '') === t[0]) op.selected = true; return op; }));
      return el('li', {}, [el('div', {}, [el('label', { 'for': id, text: it.name }), el('p', { 'class': 'small', id: id + 'r', text: reading(it.name) }), sel])]);
    }));
  }
  function retag(name, tag, id, fix) {
    var k = name.toLowerCase();
    S.orders.forEach(function (o) { o.items.forEach(function (it) { if (it.name.toLowerCase() === k) { it.tag = tag || null; if (!fix) it.asked = true; } }); });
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
    kids.push(el('div', { 'class': 'figs', style: 'grid-template-columns:repeat(' + figs.length + ',minmax(0,1fr))' }, figs.map(function (f) { return el('div', {}, [el('b', { text: f[0] }), el('span', { text: f[1] })]); })));
    kids.push(el('p', { 'class': 'lab', text: 'How many people does one order feed?' }), seg('How many people does one order feed?', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], S.people, again('money', function (v) { S.people = v; })));
    if (!S.people) { fill(box, kids.concat([el('p', { 'class': 'small', style: 'margin-top:10px', text: 'Tap a number to see what you pay per person, and what the same money buys as home food.' })])); return; }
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
        out.textContent = (w.keep >= 1 ? 'You keep about ' + rs(w.keep) + ', and' : w.more >= 1 ? 'It costs about ' + rs(w.more) + ' more, and' : 'It costs about the same, and') + (w.score > a.score.value ? ' your score goes from ' + a.score.value + ' to ' + w.score + '.' : ' your score stays at ' + a.score.value + '.');
        sm.textContent = (m.days && full && w.keep >= 1 && m.days >= 14 ? 'At this pace that is about ' + rs(w.keep / m.days * 30) + ' a month. ' : '') + 'It swaps the orders that would gain most, for a full thali each. The score is an average of what you order. Leaving out a meal is not the goal.';
      };
      var sl = el('input', { type: 'range', id: 'sl', min: 1, max: max, step: 1, on: { input: function () { S.k = +this.value; paint(); } } });
      sl.value = S.k; paint(); kids.push(lab, sl, out, sm);
    }
    kids.push(el('p', { 'class': 'small', style: 'margin-top:14px', text: 'Home thali: Crisil\'s Roti Rice Rate for ' + D.THALI.month + ', an all-India average for ingredients and cooking gas (veg ' + '₹' + D.THALI.veg + ', chicken ₹' + D.THALI.nonveg + '). It covers roti, rice, dal or chicken, a basic sabzi, curd and salad. It leaves out your time, and prices in your city will differ. Order totals include delivery and other fees.' }));
    fill(box, kids);
  }

  function shorten(t) { return t.length <= 26 ? t : t.slice(0, 25).replace(/\s+\S*$/, '') + '…'; }
  function drawNext() {
    var a = S.a, box = $('next'), list = D.usuals(a, a.diet);
    box.hidden = !D.usuals(a, 'n').length;
    if (box.hidden) return;
    if (S.pick >= list.length) S.pick = 0;
    var u = list[S.pick], kids = [el('h2', { id: 'h-nx', text: 'Your usual, made better' }), el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'You keep what you love. Only what helps most changes.' }),
      el('p', { 'class': 'lab', text: 'What do you eat?' }), seg('What do you eat?', [['v', 'Veg'], ['e', 'Veg and egg'], ['n', 'Non-veg']], a.diet, function (v) {
        S.diet = v; S.thali = null; S.pick = 0; draw(); $('next').querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true });
      })];
    if (!u) { fill(box, kids.concat([el('p', { style: 'margin-top:14px', text: (a.diet === 'v' ? 'All the meals here have meat, fish or egg in them.' : 'All the meals here have meat or fish in them.') + ' Add a few of your own and your next order shows up here.' })])); return; }
    if (list.length > 1) kids.push(el('p', { 'class': 'lab', text: 'Pick an order' }), seg('Pick an order', list.map(function (x, i) { return [i, shorten(x.main)]; }), S.pick, function (i) { S.pick = i; drawNext(); $('next').querySelectorAll('.seg')[1].children[i].focus({ preventScroll: true }); }));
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
    var box = $('cook'), ppl = S.people || 2, list = D.basket(S.meals, ppl);
    box.hidden = false;
    fill(box, [el('h2', { id: 'h-ck', text: S.a.food.length ? 'Or cook it: your grocery list' : 'A grocery list for full home meals' }), el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'For full home thalis for ' + (ppl === 1 ? 'one person' : ppl + ' people') + ', in the amounts India\'s dietary guidelines suggest.' }),
      el('p', { 'class': 'lab', text: 'For how many people?' }), seg('For how many people?', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], ppl, again('cook', function (v) { S.people = v; })),
      el('p', { 'class': 'lab', text: 'How many meals?' }), seg('How many meals?', [[3, '3'], [5, '5'], [7, '7'], [10, '10']], S.meals, again('cook', function (v) { S.meals = v; })),
      el('ul', { 'class': 'list' }, list.map(function (x) { return el('li', {}, [el('div', { text: x[0] }), el('b', { style: 'white-space:nowrap', text: x[1] })]); })),
      el('div', { 'class': 'stack' }, [el('button', { 'class': 'btn ghost wide', type: 'button', text: 'Copy this basket for my AI app', on: { click: function () { copy(D.basketPrompt(list, S.meals, ppl, S.a.jain), 'Basket copied. Paste it in your AI app'); } } })]),
      el('p', { 'class': 'small', style: 'margin-top:10px', text: 'It fills a cart where Instamart or Zepto is connected. You check it, place it and pay. Raw weights: each meal is a third of the guideline\'s day for an adult who eats about 2,000 kcal. ' + (S.people && S.a.money.foodN ? 'It has more vegetables than the basic thali priced above, plus fruit and nuts, so it costs more. ' : '') + 'Add oil and spices if you\'re out.' })]);
  }

  function drawRead() {
    var r = S.res, box = $('read'), items = 0, bits = [];
    S.orders.forEach(function (o) { items += o.items.length; });
    if (r.cancelled) bits.push(plural(r.cancelled, 'cancelled order') + ' left out');
    if (r.dupes) bits.push(plural(r.dupes, 'repeated order') + ' counted once');
    if (r.cut) bits.push('only the first ' + S.orders.length + ' orders were used');
    if (r.claimed && r.claimed !== r.orders.length + r.cancelled + r.dupes) bits.push('your AI app said ' + r.claimed + ', so check that nothing is missing');
    var det = el('details', { on: { toggle: function () { S.list = this.open; } } }, [el('summary', { text: 'Check the list' }), el('div', {}, [el('ul', { 'class': 'list', style: 'border-top:0;margin-top:0' }, S.orders.map(function (o, i) {
      var head = [o.date ? day(o.date) : null, o.app || null, o.place && o.place !== o.app ? o.place : null, o.total ? rs(o.total) : null].filter(Boolean).join(' · ');
      return el('li', {}, [el('div', {}, [el('div', { text: o.items.map(function (it) { return (it.qty > 1 ? it.qty + ' x ' : '') + it.name; }).join(', ') }), head ? el('small', { text: head }) : null]),
        el('button', { 'class': 'x', type: 'button', 'aria-label': 'Remove order ' + (i + 1), title: 'Remove', text: '×', on: { click: function () { S.orders.splice(i, 1); if (!S.orders.length) { $('res').hidden = true; toInput(); return; } S.list = true; draw(); toast('Removed'); } } })]);
    }))])]);
    /* one row a dish, made only when it is opened */
    var body = el('div', {}), fix = el('details', { 'class': 'fix', on: { toggle: function () { S.fix = this.open; if (this.open && !body.firstChild) body.appendChild(fixList()); } } }, [el('summary', { text: 'Fix a dish we read wrong' }), body]);
    if (S.list) det.open = true;
    if (S.fix) { body.appendChild(fixList()); fix.open = true; }
    fill(box, [el('h2', { id: 'h-rd', text: 'We read ' + plural(S.orders.length, 'order') + ', ' + plural(items, 'item') }), bits.length ? el('p', { 'class': 'sub', style: 'margin-top:6px', text: bits.join('. ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.' }) : null,
      r.perLine ? el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'We counted each line as one order.' }) : null,
      el('p', { 'class': 'sub', style: 'margin-top:6px', text: 'Remove any order that wasn\'t yours, like one for a party. If we got a dish wrong, say what it is.' }), det, fix]);
  }

  function drawActs() {
    var a = S.a, kids = [], can = a.enough && !S.sample, reg = a.region && a.region !== 'pan' ? 'region=' + a.region + '&' : '';
    kids.push(el('a', { 'class': 'btn main', href: '/?' + reg + 'diet=' + ({ n: 'nonveg', e: 'egg', v: 'veg' }[a.diet]) + '#planner', text: 'Get my free home food plan' }));
    if (can) {
      kids.push(el('button', { 'class': 'btn ghost', type: 'button', text: 'Save this score and compare later', on: { click: function () {
        toast(store({ d: today(), s: a.score.value, n: S.orders.length }) ? 'Saved on this device' : 'This browser doesn\'t allow saving');
      } } }));
    }
    kids.push(el('button', { 'class': 'btn ghost', type: 'button', text: S.sample ? 'Add my orders' : 'Start again', on: { click: function () { if (!S.sample) $('in').value = ''; toInput(); } } }));
    fill($('acts'), kids); $('savenote').hidden = !can; $('plannote').textContent = 'The food plan opens with ' + (reg ? 'your region and ' : '') + ({ n: 'non-veg', e: 'veg and egg', v: 'veg' }[a.diet]) + ' already picked. Nothing else goes with it.';
  }

  function toInput() { $('s1').scrollIntoView({ block: 'start' }); }

  function drawLast() {
    var l = store(), g = goal(), b = $('last'); b.hidden = !l && !g; if (b.hidden) return;
    fill(b, [l ? el('div', { 'class': 'was' }, [el('span', { text: 'Last time you scored ' + l.s + ', on ' + nice(l.d) + '. Add your latest orders to compare.' })]) : null,
      g ? el('div', { 'class': 'was' }, goalBox(g, function () { drawLast(); if (S.a && !$('res').hidden) drawScore(); })) : null,
      el('button', { 'class': 'link', type: 'button', text: 'Forget ' + (l && g ? 'both' : 'it'), on: { click: function () { store(null); goal(null); b.hidden = true; if (S.a && !$('res').hidden) drawScore(); toast('Forgotten'); } } })]);
  }

  function drawHow() {
    var li = function (b, t) { return el('li', {}, [el('b', { text: b + ' ' }), t]); }, src = function (t, u) { return el('a', { href: u, target: '_blank', rel: 'noopener', text: t }); };
    fill($('how'), [
      el('p', { text: 'We match each dish or product name to what is normally in it, then look at five things across all your orders. A menu name is a good clue, not a lab test.' }),
      el('ul', {}, [
        li('Vegetables and fruit, 30 points.', 'Full marks when about 8 in 10 meals have a proper serving.'),
        li('Protein foods, 20 points.', 'Dal, rajma, curd, paneer, egg, chicken, fish. Full marks at about 8 in 10 meals.'),
        li('Whole grains, 15 points.', 'Whole wheat, millets and oats count fully, rice, idli and dosa count half. Maida, or a meal with no grain at all, doesn\'t count.'),
        li('Easy on fried and rich food, 20 points.', 'No points lost for up to 1 in 5 orders. Biryani and butter, cream or cheese dishes count half as much as deep fried. Naan or puri eaten with dal and sabzi isn\'t counted here.'),
        li('Easy on sweets, sugary drinks and packets, 15 points.', 'No points lost for up to 1 in 5 orders.'),
        li('Groceries are counted item by item.', 'Full marks when about 1 in 3 is a vegetable or fruit, 1 in 5 is a protein food, and few are packets or sugary drinks.')
      ]),
      el('p', {}, ['The five things come from ', src('ICMR-NIN\'s Dietary Guidelines for Indians, 2024', 'https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf'), ': vegetables in every meal, cereals with enough dal, at least half of cereals as whole grain, and less oil, sugar and ultra-processed food. The points and cut-offs are DietAI\'s own judgement.']),
      el('p', { text: 'What we can\'t see: food you cook, how much of an order you ate, who shared it, and how much oil a kitchen used. That is why there are no calories here.' }),
      el('p', { text: 'A score needs at least 3 full meals or grocery baskets. When more than a third of your food orders are only a snack, a sweet or a drink, there is a limit to how high the score can go. The same is true when most plates are only vegetables.' }),
      el('p', { text: 'The score is an average of what you order. Leaving out a meal is not the goal.' })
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
