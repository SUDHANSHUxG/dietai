# Working in this repository

README.md says where things are, how to build, and which rules must not be loosened. Read its last section before you touch the planner.

- Check: `bash scripts/check.sh`, about ten seconds, needs only Node. It also runs on every pull request.
- It does not open a browser and does not run the payment tests. For those, follow `.claude/skills/verify/SKILL.md`.
- A merge to `main` is on the public website within minutes. The two Workers in `worker/` do not go live with it; `worker/README.md` has their steps.

Where the code misleads:

- Nearly every page in the root is built: `index.html`, `hi/`, `foods.js`, `my-orders/`, `policies/`, the guide folders, `sitemap.xml`, `llms.txt`, and `worker/chatgpt.js`. Change the source in `tools/`, then run `bash tools/build.sh && node tools/mcp/build.js` and commit both. The check fails on a page edited by hand.
- The build writes today's date in the sitemap and this year in the footers, so a build changes many files even when you changed nothing. The check ignores both. `tools/check.js` compares the footers, so from each 1 January its line "building again from tools/src" fails until the site is built and committed again.
- `node tools/audit-foods.js` exits 0 even when it finds broken rules. Read its first line, or run the check.
- A new file in the root is served to the public unless `_config.yml` excludes it.
- A release needs a new cache name in `sw.js`; README.md says when the picture cache needs one too.
