# Diet AI (dietai.in)

A free Indian diet planner: a day of home food from 31 states and territories, sized to one person or to
everybody at home, with the home's food rules kept. Static pages on GitHub Pages; a small Cloudflare Worker for payments, event counts without names
and optional accounts; a second Worker for the ChatGPT plugin.

## Where things are

| What | Where |
|---|---|
| Food tables and portion maths | `tools/src/foods-data-1..5.js`, `tools/src/foods-engine.js` (built into `foods.js`) |
| The planner page, English and Hindi | `tools/src/page.html` (Hindi beside every line in `data-hi`), `style.css`, `app1..3.js`, `plate.js`, `pay.js`, `account.js`, `faq.json` |
| What is open and what is shut | `tools/src/flags.js`: plans, account, ChatGPT plugin, fasting days. Every page, the policies and the search markup only speak of what is on |
| Who gets amounts for their own body | `LIM`, `stopFor`, `fit` and `work` in `tools/src/app1.js` |
| Prices of Plus | `tools/src/plans.js` (what is shown, everywhere) and `PLANS` in `worker/index.js` (what is charged); a test compares them |
| Pictures of the food | `food/*.webp` and the small ones in `food/s/`, made with Blender from `tools/render/`; which food uses which picture, and where it lies on the plate: `plate.js` |
| Guide pages, calorie chart, policies, llms.txt, sitemap | `tools/build-guides.js`, words in `tools/guide-text.js`, `tools/policies.html`, `tools/llms-head.txt` |
| What diet plans cost, home food abroad, the guides in Hindi | `tools/guides-more.js`. Every price was read on the seller's own page, and `SEEN` says on which day; `check.js` fails once that is more than 125 days ago |
| Food order score, `/my-orders/` | `tools/src/orders-engine.js` (reads the list, scores it), `orders-page.js`, `orders.css`, `tools/build-orders.js`. What is tapped or pasted never leaves the phone; `check.js` tests it with marker words |
| Who sells, and the yearly self-audit | `tools/src/seller.json` (only facts the owner has given), `seller.js`, `tools/self-audit.html`. Empty: no page speaks of them. Filled in: the block in the policies, the line under the price, the certificate and the links in every footer appear by themselves |
| Payments, counts, accounts | `worker/index.js` (steps in `worker/README.md`) |
| ChatGPT plugin | `tools/mcp/` (built into `worker/chatgpt.js`), package in `tools/mcp/package/` |

Never edit `index.html`, `hi/index.html`, `foods.js` or a guide page by hand: the next build writes over it.

## Build and check

    tools/build.sh                 # pages, guides, sitemap
    node tools/mcp/build.js        # the ChatGPT Worker
    npx http-server -p 8099 -s . &
    node tools/check.js            # the whole site with the real Worker code, about 6 minutes
    node tools/check-mcp.js        # the ChatGPT plugin
    node tools/check-orders.js     # the order score's reader alone (check.js runs it too)

Both checks need Playwright with Chromium; `check-mcp.js` also needs `@modelcontextprotocol/sdk`.
Going live is a push to `main`. Change the cache name in `sw.js` with every release, and the number in
`dietai-food-1` (in `sw.js` and `app3.js`) when a picture changes.

To make a new food picture: `pip install bpy`, describe the food in `tools/render/specs.py`, then
`python final.py NAME && python post.py final ../../food NAME`, and add the name in `plate.js`.

## Rules that must not be loosened

The lines in the first six points may be made tighter by anybody, and looser only after a registered dietitian has read the plans
they would let through.

- Amounts for a person's own body only for adults with a BMI from 18.5 to under 40 who have ticked the health line. Everybody else sees
  ordinary home plates: three adult sizes, no calories on the screen.
- A calorie cut only from 18 to 64 years and a BMI from 23 to under 40, at most 500 kcal and a quarter of what the person uses. Extra
  calories only at a BMI from 20 to under 30. No plan under 1,200 kcal for women or 1,500 for men.
- No cut, and nothing under 1,500 kcal, in a Jain or vegan kitchen or one that leaves out two everyday sources of protein.
- No fasting days (`vrat` in `flags.js`).
- No day under 0.83 g of protein per kg, or 1 g from the age of 65, also after a swap. If that can't be done, no plan is made.
- Nobody is ever asked to bring back a food they leave out or to drop a food rule. When a food left out and a goal don't go together,
  the goal goes.
- The numbers of a plan are never read from storage, a link or an account. They are worked out from the body answers on that phone.
- Age, height, weight, state and food rule never leave the phone in a form we can read. `check.js` tests it.
- Amounts are estimates and are called that.
- No countdowns, no hidden renewals: the offer says what is charged, when, and how to stop. `check.js` reads it.
- The self-audit for dark patterns (rule 4(15) of the e-commerce rules, from 1 January 2027) is done again every year and before every
  change in how we sell. Its certificate is signed by a person, and says no more than what was checked.
- No free days that need a payment method or an autopay agreement: the guidelines call that a subscription trap. The 7 free days in
  `plans.js` and `worker/index.js` have to go before RENEWALS is ever switched on.
- No calories for anybody but the person whose phone it is. No plate is sized for a child or a teenager.
- Nothing about money that Razorpay has not confirmed: not "no money was taken", not "stopped", not "it comes back".
- No reward for eating less: plates, kitchens and the week fill up by eating what was planned.
