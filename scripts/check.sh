#!/bin/bash
# prove-it: end-of-turn check
# The one check for this repository. It runs at the end of a turn and on every pull request, so it stays under two minutes. Exit 0 is a pass.
cd "$(dirname "$0")/.." || exit 1
failed=()
step() { local name=$1 out; shift; out=$("$@" 2>&1) || { failed+=("$name"); echo "FAILED $name:"; tail -n 40 <<<"$out"; }; }

# Only the file and line are printed, never the key, because this output ends up in a chat.
# shortcut: known key shapes only, use a real scanner if a repository holds many services
shapes='(^|[^A-Za-z0-9])((sk|rk)_live_[A-Za-z0-9]{16,}|sk-(ant|proj|svcacct|admin)-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}|AKIA[0-9A-Z]{16}|AIza[A-Za-z0-9_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|shp(at|ss|ca|pa)_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{16,}|xox[abprs]-[A-Za-z0-9-]{10,})|-----BEGIN [A-Z ]*PRIVATE KEY-----'
pushed="If this was already pushed, taking it out does not take it back: the key must be replaced. Say so in the last message."
keys() { local hits; hits=$(git grep --untracked -nIE -e "$shapes" -- . ':!scripts/check.sh' | cut -d: -f1,2); [ -z "$hits" ] || { echo "$hits"; echo "$pushed"; return 1; }; }
env_files() { local f; f=$(git ls-files | grep -E '(^|/)\.env(\.[^/]*)?$' | grep -vE '\.(example|sample|template)$'); [ -z "$f" ] || { echo "$f"; echo "$pushed"; return 1; }; }
step "no key in the files" keys
step "no .env file in git" env_files

# This project's own commands, each run once from a fresh clone. check.js and check-mcp.js need Chromium or an extra package: see .claude/skills/verify/SKILL.md.
worker_syntax() { node --input-type=module --check < worker/index.js && node --input-type=module --check < worker/chatgpt.js; }
# The audit prints its findings and always exits 0, so they are read here with the three limits check.js uses.
engine() {
  local out; out=$(node tools/audit-foods.js) || return 1
  grep -qE '^days [1-9][0-9]* errors 0 .*violations 0 ' <<<"$out" || { echo "a day is broken or breaks a food rule:"; head -n 2 <<<"$out" | cut -c1-600; return 1; }
  node -e 'const m = require("fs").readFileSync(0, "utf8").match(/close to target (\{.*?\})/); if (!m) process.exit(1); const d = JSON.parse(m[1]), n = Object.values(d).reduce((a, b) => a + b, 0); process.exit((d["3%"] + (d["5%"] || 0)) / n > 0.985 ? 0 : 1)' <<<"$out" || { echo "calories are not within 5% of the target on more than 98.5% of days:"; grep -o 'close to target {[^}]*}' <<<"$out"; return 1; }
  grep -q 'under RDA 0%' <<<"$out" && ! grep -E 'under RDA [1-9]' <<<"$out"
}
# Builds in a copy, so the working files stay as they are. The year and the sitemap dates change by themselves and are not compared.
undated() { sed -E 's/&copy; 20[0-9]{2}/\&copy; YEAR/g; s/<lastmod>[0-9-]+/<lastmod>DATE/' "$1"; }
built_pages() {
  local tmp f bad=0; tmp=$(mktemp -d) || return 1
  tar --exclude=./.git --exclude=node_modules -cf - . | tar -xf - -C "$tmp"
  bash "$tmp/tools/build.sh" && node "$tmp/tools/mcp/build.js" || bad=1
  while IFS= read -r f; do
    [ -f "$f" ] && cmp -s <(undated "$f") <(undated "$tmp/$f") || { echo "$f is not what the build makes: change its source in tools/, then build again"; bad=1; }
  done < <(cd "$tmp" && find . -type f \( -name '*.html' -o -name '*.js' -o -name '*.json' -o -name '*.txt' -o -name '*.xml' \) | sort)
  rm -rf "$tmp"; return $bad
}
step "worker code parses" worker_syntax
step "order score tests" node tools/check-orders.js
step "food rules, calories and protein minimum for every home" engine
step "built pages match their source" built_pages

[ ${#failed[@]} -eq 0 ] && { echo "check passed"; exit 0; }
echo "FAILED: ${failed[*]}"; exit 1
