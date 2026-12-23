// Opens the packed page from disk, one page per style: solve it live, then take over by keyboard.
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
const url = pathToFileURL("STYLE-PREVIEWS.html").href, ids = ["linocut", "knitwear", "pencil-test", "ski-poster", "toy-theatre"];
const b = await chromium.launch({ channel: process.argv[2] ?? "chrome" });
let bad = 0;
await Promise.all(ids.map(async (id) => {
  const p = await b.newPage({ viewport: { width: 1920, height: 1128 } }), errs = [];
  p.on("pageerror", (e) => errs.push(e.message)); p.on("request", (r) => /^https?:/.test(r.url()) && errs.push("network " + r.url()));
  await p.goto(url + "#" + id); await p.waitForFunction(() => window.preview?.state.style, null, { timeout: 60000 });
  // Draw every take at many moments so each part of each renderer runs.
  const won = await p.evaluate(async (i) => { let w = false; for (let t = 0; t < 6; t++) for (const at of [5, 24, 60, 125, 170, 300, 461]) { const s = await window.preview.show(i, t, at); w ||= s.state === "won"; } return w; }, id);
  const cost = await p.evaluate(async (i) => { await window.preview.show(i, 5, 100); window.preview.resume(); const t = performance.now(), n = await new Promise((ok) => { let k = 0; const f = () => (performance.now() - t > 2500 ? ok(k) : (k++, requestAnimationFrame(f))); f(); }); return Math.round(n / 2.5); }, id);
  await p.click("#watch"); const x0 = await p.evaluate(() => window.preview.state.x);
  await p.keyboard.down("a"); await p.waitForTimeout(500); await p.keyboard.up("a"); const x1 = await p.evaluate(() => window.preview.state.x);
  await p.keyboard.press("e"); await p.waitForFunction(() => window.preview.state.echoes === 1, null, { timeout: 15000 }).catch(() => errs.push("no echo saved"));
  if (!(x1 < x0 - 20)) errs.push("did not roll"); if (!won) errs.push("not won"); bad += errs.length;
  console.log(id, "won", won, "frames/s (five pages at once)", cost, "rolled", Math.round(x1 - x0), errs.length ? errs : "ok");
}));
await b.close(); process.exit(bad ? 1 : 0);
