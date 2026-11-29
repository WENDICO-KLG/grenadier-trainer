# Performance baseline – Grenadier Trainer

Measured 2026-11-29 on branch `perf-boost` (commit `8bec30c`), MacBook Air, Node 26.13, Next.js 16.4.2 (Turbopack),
React 19.2.8, Lighthouse 13.6.0, Chrome headless. Production build via `next start` on `localhost:3100`.
Re-measure with **`bash scripts/perf-measure.sh <label>`** (same steps, same flags; raw output goes to
`~/Projects/grenadier-trainer-wt/perf-results/<label>/`, the baseline lives in `…/perf-results/baseline/`).

**Goal:** make the app faster **without changing features, looks or behaviour.**

> Note: Next 16.4.2 prints a security advisory and aborts the *first* build after a clean `.next`
> ("SecurityFatalError … retry to continue"). The script retries once. A Next.js security upgrade is
> recommended but is **out of scope** for this perf job. It needs its own decision.

---

## 1. Baseline numbers

### 1.1 Build

| | |
|---|---|
| Clean build wall time (`rm -rf .next && npm run build`, incl. retry) | **21 s** (compile 1.3 s, TS 2.8 s) |
| Routes | 15 (`/`, `/freunde`, `/freunde/[id]`, `/profil`, `/test`, `/test/[id]`, `/uebung/[id]`, `/verlauf`, `/auth/callback` dynamic; `/login`, `/setup`, `/_not-found`, icons, manifest static) |
| `.next/static` total | **1176 kB** (chunks 940 kB, media 224 kB = 11 Geist woff2 + leaflet pngs + icons) |

Next 16 no longer prints "First Load JS". These figures come from the client-reference manifests (`scripts/perf-route-js.mjs`).
Gzip -9, as sent by `next start`:

| Route | Chunks | JS raw kB | **JS gzip kB** | CSS gzip kB |
|---|---|---|---|---|
| shared root (all routes) | 6 | 432.1 | 128.8 | – |
| `/login` | 9 | 475.9 | **143.4** | 8.4 |
| `/setup` | 8 | 473.2 | 142.1 | 8.4 |
| `/` (home) | 10 | 483.8 | **147.0** | 8.4 |
| `/test` | 9 | 482.4 | 146.1 | 8.4 |
| `/verlauf` | 10 | 483.8 | 146.9 | 8.4 |
| `/freunde` | 10 | 489.9 | 149.0 | 8.4 |
| `/freunde/[id]` | 10 | 489.9 | 149.0 | 8.4 |
| `/profil` | 10 | 490.1 | 149.2 | 8.4 |
| `/uebung/[id]` | 10 | 508.1 | **155.7** | 8.4 |
| `/test/[id]` (test runner) | 10 | 531.6 | **162.6** | 8.4 |

Largest client chunks (raw / gzip bytes):

| Chunk | raw | gzip | Content |
|---|---|---|---|
| `2gvu8dyrhibpa.js` | 229 597 | 71 731 | react-dom (root, unavoidable) |
| `1isww-nkwqy_c.js` | 148 481 | 42 440 | **leaflet**: already lazy (only loaded by the GPS march map) ✅ |
| `1s2rh7v3xx_dp.js` | 135 653 | 36 445 | Next.js app-router runtime (root) |
| `0cz1d0mv5g_q7.js` | 112 594 | 39 390 | polyfills (`nomodule`, not downloaded by modern browsers) |
| `2bzlqb104tejm.js` | 33 760 | 9 017 | Next runtime (root) |
| `1if95p__i5_hv.js` | 28 338 | 10 120 | **root-layout client chunk: `install-app.tsx` (PwaSetup + InstallAppButton + 9 lucide icons + guide UI)**, on *every* page incl. `/login` |
| `2hoi73vy1wqpo.js` | 27 819 | 8 756 | root runtime |
| `1mm9c786hrec-.js` | 24 033 | 9 703 | test runner (`/test/[id]`) |
| `0umf92h1sb77c.js` | 13 822 | 3 547 | next/image + link client (root layout) |
| CSS `13dokm-j2i693.css` | 41 720 | 8 661 | Tailwind (render-blocking, all pages) |
| CSS `0n8kzvw2z_6as.css` | 10 572 | 2 666 | leaflet.css (lazy with the map) ✅ |

`public/` assets: **5.6 MB**. The five exercise PNGs are 800×800 and 0.83–1.03 MB each (`seitlich` 1 028 003 B, `dorsal` 988 547, `marsch` 981 962,
`klimmzuege` 942 853, `liegestuetzen` 827 463). `logo.png` and `icons/icon-512.png` are 308 052 B each (512²), `maskable-512` 206 470 B and `icon-192` 43 743 B.
They are served through `/_next/image` as WebP: w=128 → 3.7 kB, w=640 → 33.8 kB, w=1080 → 45.4 kB.
A cold optimisation takes 70–90 ms and a warm one 2 ms. The optimizer sends `Cache-Control: public, max-age=14400` (4 h, the Next 16 default `minimumCacheTTL`).
Raw `/exercises/*.png` are served with `max-age=0`.

### 1.2 Server timing (`next start`, localhost, 5 runs each, curl)

| Path | TTFB | Result |
|---|---|---|
| `/login` (static) | 5.6–7.1 ms | 200, 12 321 B (3 550 B gzip) |
| `/setup` | 4.4–14.6 ms | 307 (redirect, Supabase configured) |
| `/`, `/verlauf`, `/test/klimmzuege` (no session) | 2.7–4.5 ms | 307 → `/login` (proxy cost without session ≈ 3 ms) |

Supabase project `mwlqlhtiqxaqfqkvntgo` (eu-west-2 London). From this Mac one HTTPS round trip to Supabase takes **≈ 72–75 ms** (TTFB, warm TLS; one outlier at 126 ms).
**Every sequential Supabase query on a page adds ~70 ms+ of server time.** The DB itself is not the bottleneck:
pg_stat_statements shows a mean of 0.19–0.84 ms for all app SELECTs (e.g. user_exercises 377 calls at 0.23 ms, profiles 345 calls at 0.19 ms,
exercise_comments 64 calls at 0.82 ms). Inserts into test_results run at 20 ms mean, because they include triggers/RLS and are infrequent.
The data is tiny (3 users, 3 profiles, 8 results, 5 user_exercises, 2 friendships, 0 comments).
JWT keys are **ES256 (asymmetric)**, so `getClaims()` verifies locally. There is no auth round trip per request ✅.

### 1.3 Lighthouse (performance only, `/login`, median of 3)

| | Score | FCP | LCP | TBT | CLS | Speed Index | TTI | Server resp. | Transfer |
|---|---|---|---|---|---|---|---|---|---|
| **Mobile** (Moto G4 sim., 4× CPU, slow 4G) | **99** | 768 ms | 768 ms | 95 ms | 0.000 | 1 360 ms | **3 028 ms** | 5 ms | 276.6 kB |
| **Desktop** | **100** | 217 ms | 217 ms | 7 ms | 0.000 | 305 ms | 649 ms | 5 ms | 276.5 kB |

Mobile details: the LCP element is the login subtitle `<p>` (render delay 251 ms), bootup 330 ms, main thread 885 ms.
Flags: unused JS ≈ 50 KiB, legacy JS ≈ 14 KiB, render-blocking CSS ≈ 100 ms, max potential FID 160 ms.
Transfer breakdown for `/login`: react-dom 73.0 kB, **icon-192.png 44.7 kB** (manifest icon), Next runtime 37.6 kB,
**two preloaded fonts 30.3 kB (Geist) + 24.1 kB (Geist Mono)**, install-app chunk 11.2 kB, CSS 9.7 kB, logo 4.7 kB.

**Not measured: the app pages behind login.** There's no test account in env/docs, and creating one would write to the live DB.
They all 307 to `/login`. To measure them, Panat would need to provide or approve a test account. The script then needs
`-H "Cookie: …"` for curl and `--extra-headers` for Lighthouse.

---

## 2. Ranked improvement opportunities

Impact estimates are for a phone on mobile network unless noted. None of these changes UI, features or behaviour.

| # | Opportunity | Where | Est. impact |
|---|---|---|---|
| 1 | **Test runner re-renders on every animation frame.** The `requestAnimationFrame` loop calls `setNow()` 60–120×/s for the whole test, including the ~25–35 min GPS march. Each frame re-renders the whole `TestRunner` (761 lines), plus `GpsMarchView`, `RouteMap` and `PocketMode`. Fix: only `setNow` when something visible changes. Stopwatch/march/countdown text shows whole seconds (`formatTime` rounds) and can update when the rounded second (or countdown digit) changes. Keep per-frame updates **only** where the UI animates continuously (cadence view `within`, progress bars in cadence/countdown-reps), so visuals stay identical. Also wrap `GpsMarchView`/`RouteMap`/`PocketMode` in `React.memo` with stable callbacks (`useCallback` for onPause/onFinish) so GPS-only updates don't re-render the timer and vice versa. Stage transitions/auto-finish keep checking each frame inside the loop (no state). | `test-runner.tsx`, `gps-march-view.tsx`, `route-map.tsx`, `pocket-mode.tsx` | **High** for CPU/battery/heat during tests (≈ −95 % renders in march/stopwatch mode). Smoother on low-end phones and longer GPS battery life. |
| 2 | **Sequential Supabase round trips** (≈ 70 ms+ each from the server). `/profil`: `getUserData()` then `getDiscoverable()` → run in parallel (`Promise.all`) = **−1 RTT**. `/freunde`: `getFriendships()` makes 2 sequential queries (friendships → profiles), then `getExercisesFor()` = 3 sequential RTTs. Fold them into one `security definer` RPC (friendships + profile columns + records) or at least start `getExercisesFor` with a sub-select = **−1…2 RTT**. `/uebung/[id]`: `getComments()` = comments → `comment_authors` RPC, sequential. One RPC returning comments with author name/avatar = **−1 RTT**. `saveTestResult`: the insert and the old-record select are independent → `Promise.all` = **−1 RTT per saved test**. `removeOldAvatars` list → remove stays sequential (dependent). | `src/lib/data.ts`, `src/app/(app)/profil/page.tsx`, `src/app/(app)/freunde/page.tsx`, `src/app/actions.ts`, new migration | **Medium-high**: 70–150 ms less TTFB on `/profil`, `/freunde`, `/uebung/[id]` and faster "save result". |
| 3 | **Root layout ships the whole install-app module to every page.** `PwaSetup` (only registers `/sw.js`) is imported from `install-app.tsx`, which also contains `InstallAppButton`, the install guide and 9 lucide icons (28.3 kB raw / 10.1 kB gz). Move `PwaSetup` into its own tiny client file. It must keep `import "@/lib/install"` so the `beforeinstallprompt` listener is still registered on first load, which preserves behaviour. Then `install-app.tsx` only loads on `/` and `/profil`, where the button is shown. | `src/components/install-app.tsx`, new `src/components/pwa-setup.tsx`, `src/app/layout.tsx` | **Medium**: about −10 kB gz JS on `/login`, `/setup`, `/test`, `/verlauf`, `/freunde*`, `/uebung`, `/test/[id]`, plus less parse/hydration work (part of the 50 KiB "unused JS"). |
| 4 | **Geist Mono is preloaded on every page** (24.1 kB woff2) but only used for the friend code on `/freunde` (`font-mono`). Set `preload: false` on `Geist_Mono`. The font still loads on demand when `/freunde` renders; `display: swap` stays and it looks the same once loaded. | `src/app/layout.tsx` | **Medium** on first load: −24 kB of high-priority bytes competing with JS/CSS on slow 4G. |
| 5 | **Lazy-load rarely used parts of the test runner.** `/test/[id]` is the heaviest route (162.6 kB gz). `GpsMarchView` + `PocketMode` are only needed for `marsch` with GPS. `ShareRecordButton` + `lib/share-card.ts` (canvas drawing) are only needed after a new record. Use `next/dynamic` or `import()` on demand. Same for `share-card.ts` inside `share-record.tsx`: import it on click/open. That also helps `/uebung/[id]` (155.7 kB gz). | `test-runner.tsx`, `share-record.tsx` | **Low-medium**: about −5…10 kB gz on `/test/[id]` and `/uebung/[id]`. |
| 6 | **RLS policies call `auth.uid()` per row** (`auth.uid() = user_id`, `auth.uid() in (requester, addressee)`). The Supabase performance advisor recommends `(select auth.uid())` (initplan, evaluated once). There are also several permissive SELECT policies per table (own + friends) that are OR-ed for every row. Write a migration that recreates the same policies with `(select auth.uid())` (identical semantics). | `supabase/migrations/005_performance.sql` (new) | **Low today** (tiny tables, queries < 1 ms) but grows linearly with data. Free future-proofing. |
| 7 | **Missing indexes for real filters/orders:** `test_results` is queried by `user_id` + `order by created_at desc` *without* `exercise` (`/verlauf`, limit 200). The existing index `(user_id, exercise, created_at desc)` can't serve that ordering, so add `(user_id, created_at desc)`. `friendships` is filtered by `requester` / `addressee` (RLS + `are_friends`/`is_connected`) but only has the expression index on `least/greatest`, so add `(requester)` and `(addressee)`. | same migration | **Low today**, prevents seq scans as data grows. |
| 8 | **Image delivery.** Exercise PNGs are 0.8–1 MB sources (800²) and logo/icon-512 are 308 kB. Users get optimized WebP anyway, but cold optimisation costs 70–90 ms per size (paid again after each deploy/cache expiry), and the optimizer cache TTL is only 4 h. Set `images.minimumCacheTTL` to e.g. 30 days (assets are static; changing a file needs a new filename or a deploy). Recompress the sources **losslessly** (oxipng/zopfli) at the same file names and dimensions, so there's no visual change. `icon-192.png` (44.7 kB, fetched on every first visit via the manifest) can also be losslessly recompressed. `Avatar` uses `sizes={size*2}px` together with `fill`, so on 3× phones the browser picks a ~2× bigger variant than needed. Use `sizes={`${size}px`}`, which looks identical because srcset already accounts for DPR. | `next.config.ts` (images only), `public/exercises/*.png`, `public/logo.png`, `public/icons/*.png`, `src/components/avatar.tsx` | **Low-medium**: faster first image paint after deploys, fewer bytes for avatars on `/freunde`. |
| 9 | **Login page is entirely `"use client"`** (logo, headings, texts hydrate). Only the mode toggle + form need the client. Split it into a server `page.tsx` plus a client `login-form.tsx`. | `src/app/login/page.tsx`, new `src/app/login/login-form.tsx` | **Low**: a little less hydration/TBT on mobile login (TBT 95 ms today). |
| 10 | **RouteMap polyline** is rebuilt from the full route on each GPS fix (`route.map(...)` + `setLatLngs`). Use `addLatLng` for appended points and fall back to `setLatLngs` when the route got shorter (reset). | `route-map.tsx` | **Low**: O(1) instead of O(n) per fix on long marches. |
| 11 | Render-blocking Tailwind CSS (8.7 kB gz, est. 100 ms) could be inlined (`experimental.inlineCss`). It's experimental, so **optional and only if the re-measure shows a gain.** | `next.config.ts` | Low |

Already good (keep): Leaflet + leaflet.css lazy via `dynamic(..., { ssr:false })` + `import("leaflet")`. `getClaims()` with ES256, so there's no auth network call in proxy/pages.
`React.cache` on `getAuthUser`/`getUserData`/`getFriendships`. `staleTimes.dynamic = 30`. `loading.tsx` boundaries. next/image everywhere it matters. `next/font` (self-hosted).
Service worker without a fetch handler. lucide-react imports are per icon (tree-shaken). The proxy without a session costs ~3 ms per request, and its matcher already excludes static files.

---

## 3. Work split (no file owned by two parts)

Both parts start from `perf-boost` in their own worktree. Do not change visuals or behaviour, then run `npm run build` + `npm run lint`.
Re-measure with `scripts/perf-measure.sh` afterwards.

### Part A: `perf-client` (bundles, lazy loading, re-renders, fonts, images)
Owns exactly these files:
- `src/components/test-runner.tsx` (#1, #5)
- `src/components/gps-march-view.tsx` (#1 memo)
- `src/components/route-map.tsx` (#1 memo, #10)
- `src/components/pocket-mode.tsx` (#1 memo)
- `src/components/share-record.tsx` (#5, lazy `share-card`)
- `src/components/install-app.tsx` (#3, remove `PwaSetup`)
- `src/components/pwa-setup.tsx` (**new**, #3)
- `src/app/layout.tsx` (#3 import, #4 `preload:false` on Geist Mono)
- `src/app/login/page.tsx` + `src/app/login/login-form.tsx` (**new**) (#9). Do **not** touch `src/app/login/actions.ts`.
- `src/components/avatar.tsx` (#8 sizes)
- `next.config.ts` (#8 `images.minimumCacheTTL` only, #11 optional; keep all security headers/CSP unchanged)
- `public/exercises/*.png`, `public/logo.png`, `public/icons/*.png` (#8 **lossless** recompression only, same names and dimensions)

### Part B: `perf-data` (Supabase queries, round trips, DB migration)
Owns exactly these files:
- `src/lib/data.ts` (#2: friendships/comments via RPC or fewer round trips, helpers for parallel fetches)
- `src/app/(app)/profil/page.tsx`, `src/app/(app)/freunde/page.tsx`, `src/app/(app)/freunde/[id]/page.tsx`, `src/app/(app)/uebung/[id]/page.tsx`, `src/app/(app)/verlauf/page.tsx`, `src/app/(app)/page.tsx`, `src/app/(app)/test/page.tsx`, `src/app/test/[id]/page.tsx` (only data-fetching lines, no markup changes)
- `src/app/actions.ts` (#2 `saveTestResult` Promise.all)
- `src/proxy.ts`, `src/lib/supabase/*` (only if a measurable win is found; currently fine)
- `supabase/migrations/005_performance.sql` (**new**: #6 RLS `(select auth.uid())`, #7 indexes, RPCs for #2) and the README setup list line for it
- **The migration is NOT applied to the live DB by the builder.** New RPCs must be optional: the code falls back to the current queries if the RPC doesn't exist (same pattern as `available: false` today), so the app keeps working until Panat approves running 005.

Shared/untouched: `src/components/ui.tsx`, `src/lib/*` except `data.ts`, all other components, `package.json`/lockfile
(no new dependencies are needed; the bundle analyzer wasn't committed).

### Re-measure targets
- `/login` mobile: transfer ≤ 245 kB (−30 kB: Geist Mono + install chunk), TBT ≤ 80 ms, score ≥ 99.
- JS gzip per route: `/login` ≤ 134 kB, `/test/[id]` ≤ 152 kB, `/uebung/[id]` ≤ 147 kB.
- Test runner: React renders per second in march/stopwatch mode ≤ 2, measured via React DevTools Profiler or a temporary render counter (not committed).
- Server: `/profil` −1 Supabase RTT, `/freunde` −1…2 RTT, `/uebung/[id]` −1 RTT (count queries via the Supabase logs or pg_stat_statements call deltas).
