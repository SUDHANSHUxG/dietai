# Diet AI (dietai.in)

A free Indian diet planner: a day of home food from 31 states and territories, sized to one person, with the
home's food rules kept. Static pages on GitHub Pages; a small Cloudflare Worker for payments, anonymous counts
and optional accounts; a second Worker for the ChatGPT plugin.

## Where things are

| What | Where |
|---|---|
| Food tables and portion maths | `tools/src/foods-data-1..4.js`, `tools/src/foods-engine.js` (built into `foods.js`) |
| The planner page, English and Hindi | `tools/src/page.html` (Hindi beside every line in `data-hi`), `style.css`, `app1..3.js`, `plate.js`, `pay.js`, `account.js`, `faq.json` |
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
Going live is a push to `main`. Change the cache name in `sw.js` with every release.

## Rules that must not be loosened

- No plan under 1,200 kcal for women or 1,500 for men, none for under 18s, no fat-loss plan below BMI 18.5.
- Age, height, weight, state and food rule never leave the phone in a form we can read. `check.js` tests it.
- No reward for eating less: plates, kitchens and the week fill up by eating what was planned.
