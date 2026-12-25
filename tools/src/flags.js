/* What is open. The pages, the policies, the search markup and the guides only speak of what is; build again after a change.
   plans:   yearly, monthly, one-time, family and gift plans (needs the new Worker, live keys, seller, contact and a run on test keys)
   account: the optional passkey account (needs the new Worker)
   plugin:  the ChatGPT plugin
   vrat:    fasting days in the planner and their guide page (wait for a dietitian's reading) */
module.exports = { plans: false, account: false, plugin: false, vrat: false };
/* OPEN=plans,account node tools/build-site.js: the same pages with those switched on, to look at or to test, never to publish by itself */
(process.env.OPEN || '').split(',').forEach((k) => { if (k in module.exports) module.exports[k] = true; });
/* keeps <!--plans-->...<!--/plans--> when plans is on, and <!--no-plans-->...<!--/no-plans--> when it is off */
module.exports.blocks = (s, f = module.exports) => s.replace(/<!--(no-)?(plans|account|plugin|vrat)-->([\s\S]*?)<!--\/\1?\2-->/g, (m, no, k, t) => (Boolean(f[k]) !== Boolean(no) ? t : ''));
