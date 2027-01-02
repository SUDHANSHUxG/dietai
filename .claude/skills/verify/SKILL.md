---
name: verify
description: Start the site from a clone, without a screen and on test data, and use the part that changed. Use before committing a change to the planner, a page, a Worker or a tool.
---

# Use the part that changed

1. After a change in `tools/`, build: `bash tools/build.sh && node tools/mcp/build.js`. Then run `bash scripts/check.sh`.

2. Start the site in the background from the root of the clone: `npx http-server -p 8099 -s .`. First see that nothing answers on port 8099, or the test reads another copy of the site. When you are done, stop the `http-server` process itself: stopping `npx` leaves it running.

3. Run the sections that cover the change, in headless Chromium on phone-sized pages:

       ONLY='Jain Gujarati|Hindi page' node tools/check.js

   `ONLY` is a pattern on the section titles (`grep "await section(" tools/check.js`). The tests of the payment Worker always run first. With `ONLY`, the lines "funnel event fires" near the end fail for the sections that were left out, and the exit code is 1: read the lines of your own sections. Without `ONLY` the whole suite runs, for several minutes: do that before a release, in the background. It needs Playwright with Chromium. The Worker runs inside the test on a made-up database, and the payment company is faked, so nothing reaches the live Worker or a real payment. Never open the live site to try a payment.

4. After a change to the ChatGPT Worker or to the food tables, run its own check. It needs one package, kept outside the clone:

       npm i --prefix /tmp/mcp-sdk @modelcontextprotocol/sdk
       NODE_PATH=/tmp/mcp-sdk/node_modules:$(npm root -g) node tools/check-mcp.js

5. If no section covers the change, write a short Playwright script outside the clone that opens the page on port 8099 at 390 pixels wide, answers the questions as a visitor would, and takes a screenshot. Look at the screenshot, in English and in Hindi (`/hi/`).

Say what you ran and what it showed.
