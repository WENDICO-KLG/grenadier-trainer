# Performance results – Grenadier Trainer (`perf-boost`)

Measured 2026-11-29 on the MacBook Air with the same setup as [PERF-BASELINE.md](PERF-BASELINE.md): Next.js 16.4.2, `next start`, Lighthouse 13.6.0, headless Chrome.
"Before" = baseline (`8bec30c`, identical app code to `main`). "After" = `perf-boost` with `perf-client` and `perf-data` merged.
Raw output: `~/Projects/grenadier-trainer-wt/perf-results/{baseline,after,ab-mobile,qa-shots}/`.
Reproduce with `bash scripts/perf-measure.sh <label>`.

**Status:** merged and QA'd on `perf-boost`. **Not pushed, not merged into `main`, not deployed, migration 005 not applied.**

## 1. Before / after

### 1.1 First-load JS per route (gzip -9, from the client-reference manifests)

| Route | Before kB | After kB | Δ |
|---|---|---|---|
| shared root (all routes) | 128.8 | 128.8 | 0 |
| `/login` | 143.4 | **138.8** | −4.6 |
| `/setup` | 142.1 | 137.8 | −4.3 |
| `/` (home) | 147.0 | 146.5 | −0.5 |
| `/test` | 146.1 | 143.0 | −3.1 |
| `/verlauf` | 146.9 | 143.8 | −3.1 |
| `/freunde` | 149.0 | 146.0 | −3.0 |
| `/freunde/[id]` | 149.0 | 146.0 | −3.0 |
| `/profil` | 149.2 | 148.4 | −0.8 |
| `/uebung/[id]` | 155.7 | **151.9** | −3.8 |
| `/test/[id]` (test runner) | 162.6 | **154.0** | **−8.6** |
| CSS (all pages) | 8.4 | 8.5 | ≈ |

`/` and `/profil` still load the install-app module because they show the install button. Everywhere else it's gone.

### 1.2 Build output and assets

| | Before | After | Note |
|---|---|---|---|
| `.next/static` total | 1176 kB | 1220 kB | +44 kB: GPS view, share button and share card are now **separate lazy chunks**. They're only downloaded when needed, so the first load is smaller. |
| `.next/static/chunks` | 940 kB | 984 kB | same reason |
| Clean build wall time | 21 s | 22 s | incl. the Next advisory retry |
| `public/` total | 5.6 MB | **3.75 MB** (−33 %) | lossless oxipng. Same names, dimensions and pixels. The optimized `/_next/image` output is byte-identical (marsch w=640: 86 815 B both). |
| `icon-192.png` (fetched via manifest on first visit) | 43.7 kB | **24.5 kB** | |
| `logo.png` / `icon-512.png` | 308 kB | 180 kB | |
| `/_next/image` Cache-Control | `max-age=14400` (4 h) | **`max-age=2678400` (31 d)** | `images.minimumCacheTTL` |

### 1.3 Lighthouse `/login` (performance, median of 3)

| | Score | FCP | LCP | TBT | CLS | Speed Index | TTI | Transfer |
|---|---|---|---|---|---|---|---|---|
| Mobile before | 99 | 768 ms | 768 ms | 95 ms | 0.000 | 1 360 ms | 3 028 ms | 276.6 kB |
| **Mobile after** | 98 | 763 ms | 763 ms | 165 ms* | 0.000 | **1 193 ms** | **2 633 ms** | **228.6 kB** |
| Desktop before | 100 | 217 ms | 217 ms | 7 ms | 0.000 | 305 ms | 649 ms | 276.5 kB |
| **Desktop after** | 100 | 214 ms | 214 ms | 0 ms | 0.000 | 304 ms | **214 ms** | **228.5 kB** |

\* **Mobile TBT is noise, not a regression.** In an interleaved A/B (5 mobile runs each, `main` vs `perf-boost` alternating, `perf-results/ab-mobile/`),
TTI was 2 908–3 047 ms on `main` vs 2 577–2 787 ms after (**≈ −400 ms**), and transfer was 276.6 vs 228.6 kB (−48 kB).
TBT swung from 74 to 201 ms in *both* builds. In both, the only long task is the same React-DOM hydration task
(`2gvu8dyrhibpa.js`, ~190–220 ms). After the changes it starts ~300 ms earlier, but its length is just run-to-run CPU variance.
Other agents were running on the machine. The −48 kB comes from Geist Mono no longer being preloaded (−24 kB), the smaller icon-192 (−20 kB) and the install-app chunk being removed from `/login`.

### 1.4 Server: TTFB and Supabase round trips

Localhost `next start`, curl 5×. Without a session, every app page redirects to `/login`:

| Path | Before TTFB | After TTFB |
|---|---|---|
| `/login` (static) | 5.6–7.1 ms | 3.8–5.1 ms |
| `/setup` | 4.4–14.6 ms | 3.5–8.1 ms |
| `/`, `/verlauf`, `/test/klimmzuege` (307 → /login) | 2.7–4.5 ms | 1.9–2.9 ms |

Sequential Supabase round trips on the server (each ≈ 70–75 ms from here to eu-west-2). Counted by code review,
because logged-in pages can't be measured without a test account:

| Page / action | Before | After, 005 **not** applied (today) | After, 005 applied |
|---|---|---|---|
| `/profil` | 2 | **1** | 1 |
| `/freunde` | 3 (friendships → profiles → records) | **2** (records now run in parallel) | **1** (RPC `my_friendships`) |
| `/freunde/[id]` | 2 | 2 | **1** |
| `/uebung/[id]` | 2 (comments → comment_authors) | 2 | **1** (RPC `exercise_comments_with_authors`) |
| Save test result (`saveTestResult`) | insert → read old record, sequential | **in parallel (−1 RTT)** | same |
| `/`, `/verlauf`, `/test`, `/test/[id]` | 1 | 1 | 1 |

**RPC fallback checked against the live DB (read-only):** both RPCs return `PGRST202` (not in schema cache) today.
`data.ts` recognises exactly this code, falls back to the old queries (started in parallel, so no extra wait) and re-checks every 5 min.
The live `pg_policies` (16 policies in `public` + `storage`) were compared with migration 005: same names, commands, roles and conditions.
Only `auth.uid()` becomes `(select auth.uid())`.

### 1.5 Test runner: React renders per second

Headless Chrome via CDP, render counter temporarily added to the components on both builds (not committed), 10 s window.
Headless Chrome only runs ~10–30 animation frames/s. A real phone runs 60–120, so the old numbers are worse on a device.

| Mode | Before (main) | After |
|---|---|---|
| Countdown (3-2-1), all exercises | 10–19 /s | **0.8–3.6 /s** |
| Klimmzüge (open reps, stopwatch) | 18.6 /s | **1 /s** |
| Marsch, stopwatch without GPS | 24.1 /s | **1 /s** |
| Marsch, stopwatch, paused | 12.8 /s | **0 /s** |
| Marsch with GPS: TestRunner / GpsMarchView | 12.2 /s | **2.8 /s** (≈ 1/s timer + GPS fixes) |
| Marsch with GPS: RouteMap (Leaflet) | 12.2 /s | **0.9 /s** (only on new GPS fix, now `addLatLng` instead of a full redraw) |
| Marsch with GPS, 45 s run (totals) | 852 renders | **133 renders (−84 %)** |
| Pocket mode (PocketMode overlay) | 15.9 /s | **3 /s** |
| Liegestützen (countdown + progress bar) | per frame | per frame (intended: the bar animates continuously) |
| Dorsal / seitlich (cadence dot animation) | per frame | per frame (intended) |

The 45 s GPS run (simulated walking) showed **identical** values on both builds: distance 0.08 km, time 0:46, pace 7:46, 4.92 km remaining.

## 2. QA (step 3/4)

- `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm run build` all pass. The build needs the known one-time retry after the Next 16.4.2 advisory notice. `tsc` needs the build or `next typegen` first, for the `PageProps`/`LayoutProps` types.
- **Routes (main vs after, no session):** all 21 checked URLs return identical status codes and redirect targets. That covers `/login` 200, `/setup` 307→/, all app pages 307→/login, `/?code=x`→`/auth/callback`, manifest, icons, `sw.js` and images.
  The `beforeinstallprompt` listener (`@/lib/install`) still loads on every page via the new `pwa-setup.tsx`.
- **Test runner, all timer modes** (temporary harness route, not committed, on both builds): countdown-reps (Liegestützen), cadence (Dorsal, Seitlich), open reps with stopwatch (Klimmzüge), stopwatch march without GPS, with pause, GPS march with simulated geolocation, GPS pause, pocket mode, finish → result view, and the share dialog (share card now lazy-loaded).
  Same screen text in every mode, and the auto-finish/stage changes work.
- **Screenshots, desktop 1440 + mobile 390 (3×), main vs after, pixel diff (ImageMagick AE):** `/login`, setup screen of all 5 exercises, result view, share button and **open share dialog with rendered card**.
  **18 pairs, all 0 differing pixels.** Stored in `perf-results/qa-shots/` (`main-*`, `perf-*`, `diff-*`).
- **Not testable without a test account:** the logged-in server pages (`/`, `/verlauf`, `/freunde`, `/profil`, `/uebung`) and real saving.
  I reviewed these by code: only data-fetching lines changed, the markup is untouched, and the data shapes are identical (RPC rows are mapped to the same `Friendship`/`ExerciseComment` objects).
  `getVisibleExercises()` relies on RLS returning own rows plus accepted friends. That matches the live policies `own exercises` + `friends exercises readable` (`private.are_friends`).
  No users were created and nothing was written to the live DB.
- **Regressions found: none.** No fixes were needed.

## 3. Changes per branch

**`perf-client`** (3 commits)
- Test runner renders only when something visible changes (second, countdown digit, grade, pace/projection, pocket-mode shift). Bars and the cadence dot still update per frame. Pause, km lap and new GPS distance refresh the clock immediately. Finish and lap read the time directly from the clock.
- `GpsMarchView`, `RouteMap` and `PocketMode` use `React.memo` with stable callbacks. RouteMap appends points (`addLatLng`).
- GPS view and pocket mode are preloaded via `import()` as soon as GPS is selected. The share button loads with the result view, and `share-card` (canvas) loads when the dialog opens.
- `PwaSetup` moved to its own file, so the install-app UI only ships on `/` and `/profil`.
- `/login` is now a server component, with only `login-form.tsx` on the client.
- Geist Mono `preload: false` (only used for the friend code).
- Avatar `sizes` now equals the display size.
- `images.minimumCacheTTL` set to 31 days (security headers/CSP unchanged).
- PNGs recompressed losslessly (−33 %).

**`perf-data`** (2 commits)
- `/profil`: profile and visibility load in parallel. `/freunde`: records load in parallel with the friendships.
- `saveTestResult`: insert and old-record read run in parallel.
- `getFriendships` / `getComments` use the new RPCs if they exist, with automatic fallback.
- `supabase/migrations/005_performance.sql` (**not applied**): RLS with `(select auth.uid())` (same rules), indexes `test_results(user_id, created_at desc)`, `friendships(requester)` and `friendships(addressee)`, and RPCs `my_friendships()` and `exercise_comments_with_authors(text)` (security definer, `search_path ''`, execute for `authenticated` only).

## 4. Needs Panat's approval

1. **Push `perf-boost` / merge into `main`.** Nothing has been pushed yet.
2. **Deploy** (Netlify preview and then production). Nothing has been deployed yet.
3. **Apply migration 005** to the live Supabase DB (Supabase SQL editor, after 004). It's optional: the app works without it, and with it `/freunde`, `/freunde/[id]` and `/uebung/[id]` save one more round trip (~70 ms) each.
4. Separate decision, out of scope: upgrade Next.js. 16.4.2 prints a security advisory on every build.
5. Optional: a test account would allow Lighthouse/TTFB measurements of the logged-in pages.
