#!/usr/bin/env bash
# Grenadier Trainer – reproducible performance measurement.
# Usage (from the repo root):  bash scripts/perf-measure.sh [label]
# Needs: .env.local (NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY), Google Chrome.
# Output: $PERF_OUT/<label>/ (default ~/Projects/grenadier-trainer-wt/perf-results, outside the repo)
set -euo pipefail

LABEL="${1:-run-$(date +%Y%m%d-%H%M%S)}"
PORT="${PORT:-3100}"
RUNS="${RUNS:-3}"                     # Lighthouse runs per page/form factor (median is reported)
LH_VERSION="13.6.0"
OUT="${PERF_OUT:-$HOME/Projects/grenadier-trainer-wt/perf-results}/$LABEL"
mkdir -p "$OUT/lh"

echo "== 1) Clean install + clean production build"
npm ci --no-audit --no-fund >/dev/null
rm -rf .next
start=$(date +%s)
# Next 16.4.2 aborts the first build with a one-time "SecurityFatalError" upgrade notice
# (npm advisory check); the identical retry continues. Retry once so runs stay comparable.
npm run build >"$OUT/build.log" 2>&1 || { echo "(build retry after advisory notice)"; npm run build 2>&1 | tee "$OUT/build.log"; }
echo "build wall time: $(( $(date +%s) - start )) s" | tee -a "$OUT/build.log"

echo "== 2) Bundle sizes"
{
  echo "total .next/static: $(du -sk .next/static | cut -f1) kB"
  echo "total .next/static/chunks: $(du -sk .next/static/chunks | cut -f1) kB"
  echo "-- largest JS chunks (bytes raw / gzip)"
  for f in $(ls -S .next/static/chunks/*.js | head -12); do
    echo "$(wc -c <"$f" | tr -d ' ') / $(gzip -9c "$f" | wc -c | tr -d ' ')  $f"
  done
  echo "-- CSS"
  for f in .next/static/chunks/*.css; do
    echo "$(wc -c <"$f" | tr -d ' ') / $(gzip -9c "$f" | wc -c | tr -d ' ')  $f"
  done
  echo "-- public/ assets (bytes)"
  find public -type f -exec wc -c {} + | sort -rn
  echo "-- per-route first-load JS"
  node scripts/perf-route-js.mjs
} | tee "$OUT/bundles.txt"

echo "== 3) next start + timing"
npx next start -p "$PORT" >"$OUT/server.log" 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do curl -s -o /dev/null "http://localhost:$PORT/login" && break; sleep 0.5; done

{
  echo "-- curl timing (5x each): ttfb total size status"
  for path in /login /setup / /verlauf /test/klimmzuege; do
    for _ in 1 2 3 4 5; do
      curl -s -o /dev/null -w "$path %{time_starttransfer} %{time_total} %{size_download} %{http_code}\n" \
        "http://localhost:$PORT$path"
    done
  done
} | tee "$OUT/curl.txt"

echo "== 4) Lighthouse (performance only)"
# Only /login is reachable without an account (all app pages 307 → /login).
# Add more pages here once a test account / cookie is available.
for page in login; do
  for ff in mobile desktop; do
    for i in $(seq 1 "$RUNS"); do
      preset=(); [ "$ff" = desktop ] && preset=(--preset=desktop)
      npx --yes "lighthouse@$LH_VERSION" "http://localhost:$PORT/$page" \
        --only-categories=performance ${preset[@]+"${preset[@]}"} \
        --chrome-flags="--headless=new --no-first-run" \
        --output=json --output-path="$OUT/lh/$page-$ff-$i.json" --quiet || true
    done
  done
done

node -e '
const fs=require("fs"),p=process.argv[1];
const files=fs.readdirSync(p).filter(f=>f.endsWith(".json"));
const groups={};
for(const f of files){const k=f.replace(/-\d+\.json$/,"");(groups[k]??=[]).push(JSON.parse(fs.readFileSync(p+"/"+f)));}
const med=a=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};
const A=["first-contentful-paint","largest-contentful-paint","total-blocking-time","cumulative-layout-shift","speed-index","interactive","server-response-time","total-byte-weight"];
for(const [k,runs] of Object.entries(groups)){
  const score=med(runs.map(r=>r.categories.performance.score*100));
  const row=A.map(a=>{const v=med(runs.map(r=>r.audits[a]?.numericValue??NaN));return a+"="+(a==="cumulative-layout-shift"?v.toFixed(3):a==="total-byte-weight"?(v/1024).toFixed(1)+"kB":Math.round(v)+"ms")});
  const r0=runs[0];
  const lcpEl=r0.audits["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]?.node?.snippet??"";
  console.log(k+" (n="+runs.length+") score="+score+" "+row.join(" ")+" lcpEl="+lcpEl.slice(0,90));
}' "$OUT/lh" | tee "$OUT/lighthouse-summary.txt"

echo "Done → $OUT"
