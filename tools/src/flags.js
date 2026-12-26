/* What is open. The pages, the policies, the search markup and the guides only speak of what is; build again after a change.
   plans:   yearly, monthly, one-time, family and gift plans (needs the new Worker, live keys, seller, contact and a run on test keys)
   account: the optional passkey account (needs the new Worker)
   plugin:  the ChatGPT plugin
   vrat:    fasting days in the planner and their guide page (wait for a dietitian's reading)
   seller, audit: on by themselves once seller.json holds the seller's facts, and the signed self-audit */
const SELLER = require('./seller.js');
module.exports = { plans: false, account: false, plugin: false, vrat: false, seller: SELLER.ready, audit: SELLER.audited };
/* OPEN=plans,account node tools/build-site.js: the same pages with those switched on, to look at or to test, never to publish by itself */
(process.env.OPEN || '').split(',').forEach((k) => { if (k in module.exports) module.exports[k] = true; });
/* keeps <!--plans-->...<!--/plans--> when plans is on, and <!--no-plans-->...<!--/no-plans--> when it is off */
const once = (s, f) => s.replace(/<!--(no-)?(plans|account|plugin|vrat|seller|audit)-->([\s\S]*?)<!--\/\1?\2-->/g, (m, no, k, t) => (Boolean(f[k]) !== Boolean(no) ? t : ''));
/* a block may stand inside another one */
module.exports.blocks = (s, f = module.exports) => { let p; do { p = s; s = once(s, f); } while (s !== p); return s; };
