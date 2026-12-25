# dietai-events Worker: how to put it live

`worker/index.js` is the full source of the Cloudflare Worker `dietai-events`: event counts without names, optional accounts,
and Diet AI Plus (plans, renewals, gifts). It is not built or bundled: the file is pasted as it is.

The site and the Worker can go live in either order. Until the Razorpay keys are on the Worker, the page asks
`/api/health`, sees that payments are off, and offers only the old ₹99 week pack through the old payment page.
The moment the keys are there, every page shows the plans.

| # | Step | Who | Check |
|---|------|-----|-------|
| 1 | Cloudflare → Workers & Pages → `dietai-events` → **Edit code** → replace everything with `worker/index.js` → **Deploy** | Claude (with your yes, once you are signed in) or you | `https://dietai-events.sudhanshuxg.workers.dev/api/health` answers with `"renewals":false` |
| 2 | Razorpay → live mode → Account & Settings → API Keys → **Generate key**; Cloudflare → `dietai-events` → Settings → **Variables and Secrets** → add Secrets `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` | you (Claude never types keys) | health shows `"configured":true,"mode":"live"`; dietai.in shows the plans, each paid once |
| 3 | Check without spending: on dietai.in, "Already paid?" → an earlier ₹99 payment ID → Restore. Then open the real checkout and close it without paying | Claude or you | Plus opens; checkout names the right price |
| 4 | Razorpay → Account & Settings → **Customer support details**: fill in the email address customers may write to. It goes into every receipt, and the policies page sends people there. Put the same address into `tools/src/contact.txt` and rebuild, then the policies page shows it to people before they pay | you | a receipt shows the address |
| 5 | Deactivate the old payment page `pages.razorpay.com/dietai-premium` | you | nobody can buy lifetime Plus for ₹99 outside the plans |
| 6 | When you want plans to renew by themselves: Razorpay → **Subscriptions** → ask for it to be switched on. Then in Cloudflare add the plain variable `RENEWALS` = `on` | you | health shows `"renewals":true`; the yearly plan now starts with 7 free days |

Nothing has to be created in Razorpay by hand: the Worker makes the plan for each price the first time somebody
chooses it. Prices live in two places that a test keeps equal: `PLANS` in `worker/index.js` (this one decides) and
`tools/src/plans.js` (what the page and the policies show). A plan that is already running keeps its old price.

What a customer gets: `v2` unlock tokens name the payment or subscription, the plan and the last day. The ₹99 pack
sold until December 2026 has `v1` tokens and stays open for good, for one person. A renewal is confirmed by asking
Razorpay, so nothing here needs a webhook.

Key reuse: ClaimFight's Worker uses the same secret names, so one Razorpay key pair can
serve both. Razorpay shows a Key Secret only once — if you regenerate the key, put the new
secret into **both** Workers, or ClaimFight's checkout stops working.

`ADMIN_KEY` is not set (checked 15 Nov): `/funnel` answers 401 until it is added as a Secret.
Claude reads the D1 table directly, so nothing depends on it.

What the secrets do: the Key ID is public (Razorpay checkout shows it). The Key Secret
creates orders, checks Razorpay's payment signatures and signs unlock tokens. Rotating it
invalidates every unlock token; customers' pages re-issue theirs from the payment ID inside.

What is published: `_config.yml` keeps the revenue notes, this README, the Worker source and
`tools/` out of the GitHub Pages build. They stay in the repo, and the repo is public, so
anything secret still never goes in a file here — keys live only in Cloudflare.

Rollback: Cloudflare keeps previous Worker versions (Deployments → roll back). The new code
keeps `/e`, `/acct/*`, `/api/health` and `/funnel` working exactly as before. It makes its own three small tables
(`pay_meta`, `pay_gift`, `pay_use`) the first time they are needed.
