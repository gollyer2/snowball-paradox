// node styles/check.mjs [chrome|msedge] [looks|play|help]: every part runs when none is named.
// Opens the packed game from disk. looks draws every room in every look, play solves them all with real keys, help tries what a lost player would.
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { rooms } from "../src/campaign.ts";
const url = pathToFileURL("SNOWBALL-PARADOX.html").href, ids = ["linocut", "knitwear", "pencil-test", "ski-poster", "toy-theatre"], part = process.argv[3];
const b = await chromium.launch({ channel: process.argv[2] ?? "chrome" }); let bad = 0;
const open = async (id, size = { width: 1280, height: 720 }) => {
  const c = await b.newContext({ viewport: size }), p = await c.newPage(), errs = [];
  p.on("pageerror", (e) => errs.push(e.message)); p.on("request", (r) => /^https?:/.test(r.url()) && errs.push("network " + r.url()));
  await p.goto(url + "#" + id); await p.waitForFunction(() => window.preview?.state.ready === 5, null, { timeout: 60000 });
  return { p, errs, st: () => p.evaluate(() => window.preview.state), end: async (what) => { bad += errs.length; console.log(id, what, errs.length ? errs : "ok"); await c.close(); } };
};
if (!part || part === "looks") await Promise.all(ids.map(async (id) => {
  const { p, errs, end } = await open(id, { width: 1920, height: 1080 });
  const won = await p.evaluate(async (id) => { let won = 0; for (const [n, r] of window.preview.rooms.entries()) for (let k = 0; k < r.steps; k++) for (const t of [0, 70, 160, 599]) { const s = await window.preview.still(id, n, k, t, { path: t < 100 }); if (t === 599 && s.state === "won") won++; } for (const menu of ["title", "chapter", "list", "pause", "won"]) await window.preview.still(id, 0, 0, 200, { menu }); return won; }, id);
  if (won !== 41) errs.push("won " + won); await end("draws every room, " + won + " of 41 doors reached");
}));
if (!part || part === "play") await Promise.all([...ids, ...ids].map(async (id, lane) => {
  const { p, errs, st, end } = await open(id, { width: 640, height: 360 }); let tries = 0, solved = 0;
  // Works inside the page: watches the clock and presses the keys of the worked solution when they are due.
  for (let n = lane; n < rooms.length; n += 10) {
    const plan = rooms[n].takes.map((t, i) => { const at = []; let dir = 0, twin = rooms[n].parked, swing = false; for (let x = 0; x < (t.end ?? 600); x++) { const c = t.at(x), keys = []; if ((c.dir ?? 0) !== dir) { keys.push(["dir", c.dir]); dir = c.dir; } for (const [a, code] of [["jump", "Space"], ["dash", "ShiftLeft"], ["flip", "KeyQ"], ["build", "KeyF"], ["vault", "KeyV"]]) if (c[a]) keys.push(["tap", code]); if (!!c.twin !== twin && rooms[n].level.twin) { twin = !!c.twin; keys.push(["tap", "KeyS"]); } if (!!c.swing !== swing) { swing = !!c.swing; keys.push([swing ? "down" : "up", "KeyW"]); } if (keys.length) at.push([x, keys]); } return { at, end: t.end }; });
    let ok = false;
    for (let go = 0; go < 4 && !ok; go++) {
      tries++; if (go === 3) break;
      ok = await p.evaluate(async ([n, plan]) => {
        const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code === "Space" ? " " : code, bubbles: true })), tap = (c) => { key("keydown", c); key("keyup", c); }, S = () => window.preview.state, tick = () => new Promise(requestAnimationFrame);
        window.preview.go(n); await tick(); const from = performance.now();
        for (const [i, take] of plan.entries()) {
          while (S().stage !== i || S().hold || S().tick) { await tick(); if (S().stage > i) return false; if (performance.now() - from > 80000) return false; }
          let dir = 0, q = 0; const steer = (d) => { if (dir) key("keyup", dir > 0 ? "KeyD" : "KeyA"); dir = d; if (d) key("keydown", d > 0 ? "KeyD" : "KeyA"); };
          if (!take.at.length) { tap("KeyE"); } else if (take.at[0][0] > 0) { key("keydown", "KeyS"); key("keyup", "KeyS"); }
          while (true) {
            const s = S(); if (s.state === "won") { steer(0); return true; } if (s.state === "lost" || s.echoes > i) { steer(0); if (s.state === "lost") return false; break; }
            while (q < take.at.length && s.tick >= take.at[q][0]) for (const [a, v] of take.at[q++][1]) a === "dir" ? steer(v) : a === "tap" ? tap(v) : key("key" + a, v);
            if (take.end && s.tick >= take.end && s.state === "rolling") { steer(0); key("keyup", "KeyW"); tap("KeyE"); while (S().echoes === i && S().state !== "lost") await tick(); break; }
            if (s.state === "end" && !take.end) return false;
            await tick();
          }
        }
        for (let t = 0; t < 30; t++) { if (S().state === "won") return true; await tick(); } return false;
      }, [n, plan]);
    }
    if (ok) solved++; else errs.push("not solved: " + (n + 1) + " " + rooms[n].name + " " + JSON.stringify(await st()));
  }
  await end(`played ${solved} rooms with real keys in ${tries} tries`);
}));
if (!part || part === "help") {
  const { p, errs, st, end } = await open("knitwear"), k = p.keyboard, is = (ok, what) => { if (!ok) errs.push(what); }, until = (f, a) => p.waitForFunction(f, a, { timeout: 25000 }).catch(() => errs.push("waited for " + f));
  is((await st()).menu === "title", "opens on the title"); await k.press("Enter"); is((await st()).menu === "chapter", "first chapter card"); await k.press("Enter");
  let s = await st(); is(s.menu === "" && s.shown && s.words.startsWith("Hold D"), "first line " + s.words);
  // Fall in the gap, see why, and get back on the start.
  await k.down("d"); await until(() => window.preview.state.words.startsWith("You fell")); await k.up("d"); await until(() => window.preview.state.tick === 0);
  await p.evaluate(() => window.preview.go(4)); s = await st(); is(!s.shown && s.words.startsWith("One echo can clear"), "later rooms only name the goal: " + s.words);
  await k.press("h"); s = await st(); is(s.shown && s.words.startsWith("Stop on the left"), "H says the step"); await k.press("h"); is((await st()).watching, "H again shows it"); await until(() => !window.preview.state.watching); s = await st(); is(s.echoes === 0 && s.tick === 0, "own run comes back");
  // Do nothing useful until the time is up. Nothing is saved.
  await k.down("d"); await p.waitForTimeout(120); await k.up("d"); await until(() => window.preview.state.words.startsWith("Ten seconds are up. The")); is((await st()).echoes === 0, "a run that ran out is not kept");
  await k.down("a"); await p.waitForTimeout(1300); await k.up("a"); await k.press("e"); await until(() => window.preview.state.echoes === 1); s = await st(); is(s.stage === 1 && s.shown === false, "next step, path gone"); await k.press("Backspace"); is((await st()).stage === 0, "Backspace drops it");
  await p.evaluate(() => window.preview.go(5)); await k.down("d"); await until(() => window.preview.state.words.startsWith("This spring is off")); await k.up("d");
  await p.evaluate(() => window.preview.go(10)); await k.down("d"); await until(() => window.preview.state.words.startsWith("The door is shut")); is((await st()).words.includes("bells"), "says what is missing"); await k.up("d"); const was = (await st()).tick; await k.down("z"); await p.waitForTimeout(250); await k.up("z"); s = await st(); is(s.tick < 160 && s.words.startsWith("Paused"), "Z rewinds and waits " + JSON.stringify([was, s.tick, s.words]));
  await k.press("Escape"); is((await st()).menu === "pause", "Esc opens the menu"); await k.press("Escape"); is((await st()).menu === "", "Esc closes it"); await k.press("5"); await until(() => window.preview.state.style === "toy-theatre");
  await p.reload(); await until(() => window.preview?.state.style); s = await st(); is(s.place === 10, "comes back to the same room");
  await end("help, reasons, rewind, menu and saving");
}
await b.close(); process.exit(bad ? 1 : 0);
