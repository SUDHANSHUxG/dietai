# Diet AI (dietai.in)

A free Indian diet planner: a day of home food from 31 states and territories, sized to one person or to
everybody at home, with the home's food rules kept. Static pages on GitHub Pages; a small Cloudflare Worker for payments, event counts without names
and optional accounts; a second Worker for the ChatGPT plugin.

## Where things are

| What | Where |
|---|---|
| Food tables and portion maths | `tools/src/foods-data-1..5.js`, `tools/src/foods-engine.js` (built into `foods.js`) |
| The planner page, English and Hindi | `tools/src/page.html` (Hindi beside every line in `data-hi`), `style.css`, `app1..3.js`, `plate.js`, `pay.js`, `account.js`, `faq.json` |
| Prices of Plus | `tools/src/plans.js` (what is shown, everywhere) and `PLANS` in `worker/index.js` (what is charged); a test compares them |
| Pictures of the food | `food/*.webp` and the small ones in `food/s/`, made with Blender from `tools/render/`; which food uses which picture, and where it lies on the plate: `plate.js` |
| Guide pages, calorie chart, policies, llms.txt, sitemap | `tools/build-guides.js`, words in `tools/guide-text.js`, `tools/policies.html`, `tools/llms-head.txt` |
| Payments, counts, accounts | `worker/index.js` (steps in `worker/README.md`) |
| ChatGPT plugin | `tools/mcp/` (built into `worker/chatgpt.js`), package in `tools/mcp/package/` |

Never edit `index.html`, `hi/index.html`, `foods.js` or a guide page by hand: the next build writes over it.

## Build and check

    tools/build.sh                 # pages, guides, sitemap
    node tools/mcp/build.js        # the ChatGPT Worker
    npx http-server -p 8099 -s . &
    node tools/check.js            # the whole site with the real Worker code, about 3 minutes
    node tools/check-mcp.js        # the ChatGPT plugin

Both checks need Playwright with Chromium; `check-mcp.js` also needs `@modelcontextprotocol/sdk`.
Going live is a push to `main`. Change the cache name in `sw.js` with every release, and the number in
`dietai-food-1` (in `sw.js` and `app3.js`) when a picture changes.

To make a new food picture: `pip install bpy`, describe the food in `tools/render/specs.py`, then
`python final.py NAME && python post.py final ../../food NAME`, and add the name in `plate.js`.

## Rules that must not be loosened

- No plan under 1,200 kcal for women or 1,500 for men, none for under 18s, no calories cut below BMI 20.
- No plan with a day under 0.83 g of protein per kg (fasting days say it instead). The planner refuses and names the food to let back in.
- Age, height, weight, state and food rule never leave the phone in a form we can read. `check.js` tests it.
- No countdowns, no hidden renewals: the offer says what is charged, when, and how to stop. `check.js` reads it.
- No calories for anybody but the person whose phone it is. No plate is sized for a child or a teenager.
- Nothing about money that Razorpay has not confirmed: not "no money was taken", not "stopped", not "it comes back".
- No reward for eating less: plates, kitchens and the week fill up by eating what was planned.
