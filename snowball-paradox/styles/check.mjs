// node styles/check.mjs [chrome|msedge] [looks|play]: both halves run when none is named.
// Opens the packed page from disk, one page per style: solve it live, then take over by keyboard.
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { Loop } from "../src/loop.ts";
import { sampler, demo, inputAt } from "./level.ts";
const url = pathToFileURL("STYLE-PREVIEWS.html").href, ids = ["linocut", "knitwear", "pencil-test", "ski-poster", "toy-theatre"];
const b = await chromium.launch({ channel: process.argv[2] ?? "chrome" });
let bad = 0;
// The moment the demonstration wins, worked out from the rules so that retiming it cannot leave this check behind.
const run = new Loop(sampler); for (const [i, take] of demo.entries()) { while (run.state === "rolling") { if (run.tick === take.end) { run.finish(); break; } run.advance(inputAt(take, run.tick)); } if (i < demo.length - 1) run.record(); }
const end = run.tick; if (run.state !== "won") { bad++; console.log("the demonstration does not win"); }
const part = process.argv[3] ?? "";
if (part !== "play") await Promise.all(ids.map(async (id) => {
  const p = await b.newPage({ viewport: { width: 1920, height: 1128 } }), errs = [];
  p.on("pageerror", (e) => errs.push(e.message)); p.on("request", (r) => /^https?:/.test(r.url()) && errs.push("network " + r.url()));
  await p.goto(url + "#" + id); await p.waitForFunction(() => window.preview?.state.ready === 5, null, { timeout: 60000 });
  // Draw every take at many moments so each part of each renderer runs.
  const won = await p.evaluate(async ([i, end]) => { let w = false; for (let t = 0; t < 6; t++) for (const at of [5, 24, 60, 125, 170, 300, end]) { const s = await window.preview.show(i, t, at); w ||= s.state === "won"; } return w; }, [id, end]);
  const cost = await p.evaluate(async (i) => { await window.preview.show(i, 5, 100); window.preview.resume(); const t = performance.now(), n = await new Promise((ok) => { let k = 0; const f = () => (performance.now() - t > 2500 ? ok(k) : (k++, requestAnimationFrame(f))); f(); }); return Math.round(n / 2.5); }, id);
  await p.evaluate(() => window.preview.play()); const x0 = await p.evaluate(() => window.preview.state.x);
  await p.keyboard.down("a"); await p.waitForTimeout(500); await p.keyboard.up("a"); const x1 = await p.evaluate(() => window.preview.state.x);
  await p.keyboard.press("e"); await p.waitForFunction(() => window.preview.state.echoes === 1, null, { timeout: 15000 }).catch(() => errs.push("no echo saved"));
  if (!(x1 < x0 - 20)) errs.push("did not roll"); if (!won) errs.push("not won"); bad += errs.length;
  console.log(id, "won", won, "frames/s (five pages at once)", cost, "rolled", Math.round(x1 - x0), errs.length ? errs : "ok");
}));

// One real game by keyboard, changing the style about twice a second all the way through.
if (part !== "looks") {
  const c = await b.newContext({ viewport: { width: 1920, height: 1128 }, ...(process.env.FILM ? { recordVideo: { dir: process.env.FILM, size: { width: 1280, height: 752 } } } : {}) });
  const p = await c.newPage(), errs = [], k = p.keyboard, st = () => p.evaluate(() => window.preview.state);
  p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.dismiss());
  await p.goto(url); await p.waitForFunction(() => window.preview?.state.ready === 5, null, { timeout: 60000 });
  const t0 = await st(); if (t0.watching || t0.started) errs.push("did not open ready to play");
  await p.evaluate(() => { let a = performance.now(); window.gaps = []; const f = () => { const n = performance.now(); window.gaps.push(n - a); a = n; requestAnimationFrame(f); }; f(); });
  // Per line: which way to hold, what to tap, where to stop or jump.
  const plan = [
    [[-1, "Shift"], [-1, 0, { stop: 90 }], [0, "e"]], [[-1, "q"], [-1], [1], [0, "q"], [0, "e"]],
    [[1, "s"], [1, "s"], [1], [1, 0, { hop: 975 }], [0, "e"]],
    [[1, 0, { hop: 638 }], [0], [1, 0, { hop: 1290 }], [1, 0, { stop: 1595 }], [1], [0], [0, "e"]], [[0], [1, "v"], [0, "e"]],
    [[1, "s"], [1, "s"], [1, "w"], [1], [1, "Shift"], [0], [-1], [-1, "Space"], [-1, "f"], [-1, 0, { hop: 1165, stop: 1100 }], [0]],
  ];
  let key = "", at = "", hop = 0, style = 0, swap = Date.now(), used = new Set(), swaps = 0, tries = 0, won = false, jumped = 0, before = t0;
  const hold = async (n) => { if (n === key) return; if (key) await k.up(key); if (n) await k.down(n); key = n; };
  for (const stop = Date.now() + 60000; Date.now() < stop && !won; ) {
    const s = await st();
    if (s.state === "won") { won = true; break; }
    if (Date.now() - swap > 450) { swap = Date.now(); style = (style + 1) % 5; swaps++; used.add(s.style); await k.press(String(style + 1)); const n = await st(); if (n.stage === s.stage && s.state === "rolling" && (n.tick < s.tick || n.echoes !== s.echoes)) { if (n.tick < s.tick && n.tick > 0) jumped++; } }
    if (s.state !== "rolling") { await hold(""); at = ""; before = s; await p.waitForTimeout(20); continue; }
    const [dir, tap, more = {}] = plan[s.stage][s.line], id = s.stage + "." + s.line;
    if (id !== at || (s.tick < before.tick)) {
      if (s.line === 0) tries++; at = id; hop = more.hop ?? 0;
      if (s.stage === 4 && !s.started) await k.press("ArrowUp");
      if (tap === "e") { await hold(""); await k.press("e"); await p.waitForTimeout(700); before = { tick: 0 }; at = ""; continue; }
      if (tap) await k.press(tap);
    }
    before = s;
    if (hop && s.ground >= 0 && (s.x - hop) * dir > 0) { hop = 0; await k.press("Space"); }
    await hold(!dir || (more.stop && (s.x - more.stop) * dir > -14) ? "" : dir > 0 ? "d" : "a");
  }
  const gaps = (await p.evaluate(() => window.gaps)).sort((a, b) => a - b);
  if (!won) errs.push("keyboard game not won, stuck at " + JSON.stringify(await st())); if (used.size < 5) errs.push("styles used " + [...used]); if (jumped) errs.push("a switch moved the clock back " + jumped);
  bad += errs.length;
  console.log("keyboard game", won ? "won" : "NOT won", "tries", tries, "switches", swaps, "styles", used.size, "frame ms p99", Math.round(gaps[Math.floor(gaps.length * 0.99)]), "worst", Math.round(gaps.at(-1)), errs.length ? errs : "ok");
  await c.close();
}
await b.close(); process.exit(bad ? 1 : 0);
