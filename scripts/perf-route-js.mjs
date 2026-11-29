// Per-route client JS/CSS (raw + gzip) from a Next.js 16 (Turbopack) build.
// Usage: node scripts/perf-route-js.mjs   (run after `npm run build`)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import vm from "node:vm";

const root = path.resolve(".next");
const bm = JSON.parse(fs.readFileSync(path.join(root, "build-manifest.json"), "utf8"));
const rootMain = new Set(bm.rootMainFiles.map((f) => f.replace(/^static\//, "/_next/static/")));
const size = (f) => {
  const p = path.join(root, f.replace(/^\/?_next\//, ""));
  const b = fs.readFileSync(p);
  return { raw: b.length, gz: zlib.gzipSync(b, { level: 9 }).length };
};
const kb = (n) => (n / 1024).toFixed(1);

const manifests = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith("page_client-reference-manifest.js")) manifests.push(p);
  }
})(path.join(root, "server/app"));

const rows = [];
for (const m of manifests) {
  const ctx = { globalThis: {} };
  ctx.self = ctx.globalThis;
  vm.runInNewContext(fs.readFileSync(m, "utf8"), ctx);
  const all = ctx.globalThis.__RSC_MANIFEST || {};
  for (const [route, man] of Object.entries(all)) {
    const files = new Set([...rootMain]);
    const css = new Set();
    for (const [, list] of Object.entries(man.entryJSFiles || {})) list.forEach((f) => files.add("/_next/" + f.replace(/^\/?(_next\/)?/, "")));
    for (const [, list] of Object.entries(man.entryCSSFiles || {})) list.forEach((f) => css.add("/_next/" + (f.path || f).replace(/^\/?(_next\/)?/, "")));
    let raw = 0, gz = 0, cr = 0, cg = 0;
    for (const f of files) { try { const s = size(f); raw += s.raw; gz += s.gz; } catch {} }
    for (const f of css) { try { const s = size(f); cr += s.raw; cg += s.gz; } catch {} }
    rows.push({ route, chunks: files.size, jsRaw: raw, jsGz: gz, cssRaw: cr, cssGz: cg });
  }
}
rows.sort((a, b) => a.route.localeCompare(b.route));
let shared = { raw: 0, gz: 0 };
for (const f of rootMain) { const s = size(f); shared.raw += s.raw; shared.gz += s.gz; }
console.log(`Shared root JS (all routes): ${kb(shared.raw)} kB raw / ${kb(shared.gz)} kB gzip (${rootMain.size} files)`);
console.log("route | chunks | JS raw kB | JS gzip kB | CSS raw kB | CSS gzip kB");
for (const r of rows) console.log(`${r.route} | ${r.chunks} | ${kb(r.jsRaw)} | ${kb(r.jsGz)} | ${kb(r.cssRaw)} | ${kb(r.cssGz)}`);
