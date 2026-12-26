/* Who sells Diet AI, as India's e-commerce rules want it on the site: Consumer Protection (E-Commerce) Rules, 2020, rule 4(2) (name,
   address, email, phone, the person for complaints) and rule 4(15), in force from 1 January 2027 (a self-audit for dark patterns
   every year, with its certificate shown). Fill in seller.json and build again: the block "Who runs Diet AI", the line under the
   price, the certificate page and the links to it in every footer then appear by themselves. While a field is missing nothing is
   shown, so no page ever claims what nobody has confirmed. Only facts that the owner has given go in here. */
'use strict';
const fs = require('fs'), path = require('path');
const TEST = { legal: 'Test Seller Private Limited', company: true, cin: 'U00000HR2026PTC000000', gst: '', address: '1 Test Road, Test Nagar 000000, India', branches: '', email: 'help@example.com', phone: '+91 00000 00000', hours: 'Monday to Saturday, 10 to 6', person: 'Test Person', role: 'Grievance officer', role_hi: 'शिकायत अधिकारी', audit: { date: '2026-12-31', by: 'Test Person', role: 'Director', build: 'test' } };
const s = process.env.SELLER === 'test' ? TEST : JSON.parse(fs.readFileSync(path.join(__dirname, 'seller.json'), 'utf8'));
const full = (o, ks) => !!o && ks.every(k => typeof o[k] === 'string' && o[k].trim());
exports.s = s;
exports.ready = full(s, ['legal', 'address', 'email', 'phone', 'person', 'role']);
exports.audited = exports.ready && full(s.audit, ['date', 'by', 'role', 'build']) && /^\d{4}-\d\d-\d\d$/.test(s.audit.date);
const MON = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'] };
exports.day = (d, l, plus) => { const [y, m, n] = d.split('-').map(Number); return n + ' ' + MON[l || 'en'][m - 1] + ' ' + (y + (plus || 0)); };
/* {{s:legal}}, {{s:email}} and so on in a text */
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
exports.put = t => t.replace(/\{\{s:(\w+)\}\}/g, (m, k) => {
  if (k === 'mail') return `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`;
  if (k === 'tel') return `<a href="tel:${esc(s.phone.replace(/[^+\d]/g, ''))}">${esc(s.phone.replace(/ /g, '\u00a0'))}</a>`;
  if (k === 'kind') return s.company ? 'A company registered in India' + (s.cin ? ', CIN ' + esc(s.cin) : '') : 'A person, not a company';
  if (k === 'branches') return s.branches ? 'Other offices: ' + esc(s.branches) + '.' : 'There is no other office.';
  if (k === 'gst') return s.gst ? 'GST number ' + esc(s.gst) + '; the tax is inside every price.' : 'No GST is added to any price.';
  if (k === 'hours') return s.hours ? ' (' + esc(s.hours) + ')' : '';
  if (k === 'date' || k === 'date_hi') return exports.day(s.audit.date, k === 'date' ? 'en' : 'hi'); if (k === 'next' || k === 'next_hi') return exports.day(s.audit.date, k === 'next' ? 'en' : 'hi', 1);
  if (k === 'by') return esc(s.audit.by); if (k === 'byrole') return esc(s.audit.role); if (k === 'build') return esc(s.audit.build);
  if (!(k in s)) throw new Error('no seller field ' + k); return esc(s[k]);
});
