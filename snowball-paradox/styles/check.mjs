// node styles/check.mjs [chrome|msedge] [looks|play|help|rules|door]: every part runs when none is named.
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
/** Steers one run of a worked solution with real key events, up to its last tick, but never saves it. */
const drive = (p, n, k) => { const take = rooms[n].takes[k], at = []; let dir = 0; for (let t = 0; t < (take.end ?? 600); t++) { const c = take.at(t); if ((c.dir ?? 0) !== dir) at.push([t, "dir", (dir = c.dir ?? 0)]); if (c.jump) at.push([t, "Space"]); }
  return p.evaluate(async ([at, end]) => { const mine = (window.driver = (window.driver ?? 0) + 1), S = () => window.preview.state, key = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })), tick = () => new Promise((r) => setTimeout(r, 2)); while (S().tick || S().hold) await tick(); let q = 0, on = ""; if (at[0][0] > 0) { key("keydown", "KeyS"); key("keyup", "KeyS"); }
    while (window.driver === mine && S().state === "rolling" && !S().hold && S().tick < end) { while (q < at.length && S().tick >= at[q][0]) { const [, a, v] = at[q++]; if (a === "dir") { if (on) key("keyup", on); on = v > 0 ? "KeyD" : v < 0 ? "KeyA" : ""; if (on) key("keydown", on); } else { key("keydown", a); key("keyup", a); } } await tick(); } if (on && end < 600) key("keyup", on); }, [at, take.end ?? 600]); };
if (!part || part === "help") {
  const { p, errs, st, end } = await open("knitwear"), k = p.keyboard, is = (ok, what) => { if (!ok) errs.push(what); }, until = (f, a) => p.waitForFunction(f, a, { timeout: 25000 }).catch(() => errs.push("waited for " + f));
  is((await st()).menu === "title", "opens on the title"); await k.press("Enter"); is((await st()).menu === "chapter", "first chapter card"); await k.press("Enter"); is((await st()).told === "spikes", "spikes are explained first"); await k.press("Enter");
  let s = await st(); is(s.menu === "" && s.shown && s.words.startsWith("Hold D"), "first line " + s.words);
  // Fall in the gap, see why, and get back on the start.
  await k.down("d"); await until(() => window.preview.state.words.startsWith("You fell")); await k.up("d"); await until(() => window.preview.state.tick === 0);
  await p.evaluate(() => window.preview.go(4)); s = await st(); is(!s.shown && s.words.startsWith("One echo can clear"), "later rooms only name the goal: " + s.words);
  await k.press("h"); s = await st(); is(s.shown && s.words.startsWith("Stop on the left"), "H says the step"); await k.press("h"); is((await st()).watching, "H again shows it"); await until(() => !window.preview.state.watching); s = await st(); is(s.echoes === 0 && s.tick === 0, "own run comes back");
  // Do nothing useful until the time is up. Nothing is saved.
  await k.down("d"); await p.waitForTimeout(120); await k.up("d"); await until(() => window.preview.state.words.startsWith("Time is up. The")); is((await st()).echoes === 0, "a run that ran out is not kept");
  await until(() => window.preview.state.tick === 0 && !window.preview.state.hold); await drive(p, 4, 0); await k.press("e"); await until(() => window.preview.state.echoes === 1); s = await st(); is(s.stage === 1 && s.shown === false, "next step, path gone");
  await k.down("d"); await until(() => window.preview.state.tick > 25); await k.up("d"); await k.press("r"); s = await st(); is(s.tick === 0 && s.echoes === 1 && s.words.startsWith("This run starts again"), "R restarts the run and keeps the echo " + s.words);
  await k.press("r"); s = await st(); is(s.tick === 0 && s.echoes === 0 && s.stage === 0, "R again restarts the room"); await k.down("d"); await until(() => window.preview.state.tick > 25); await k.up("d"); await k.press("r"); s = await st(); is(s.tick === 0 && !s.words.startsWith("This run"), "without echoes R simply restarts");
  await drive(p, 4, 0); await k.press("e"); await until(() => window.preview.state.echoes === 1); await k.press("Backspace"); is((await st()).stage === 0, "Backspace drops it");
  await p.evaluate(() => window.preview.go(5)); void drive(p, 5, 1).catch(() => {}); await until(() => window.preview.state.words.startsWith("This spring is off"));
  await p.evaluate(() => window.preview.go(10)); void drive(p, 10, 1).catch(() => {}); await until(() => window.preview.state.words.startsWith("The door is shut")); is((await st()).words.includes("bells"), "says what is missing"); await k.press("d"); const was = (await st()).tick; await k.down("z"); await p.waitForTimeout(250); await k.up("z"); s = await st(); is(s.tick < 160 && s.words.startsWith("Paused"), "Z rewinds and waits " + JSON.stringify([was, s.tick, s.words]));
  await k.press("Escape"); is((await st()).menu === "pause", "Esc opens the menu"); await k.press("Escape"); is((await st()).menu === "", "Esc closes it"); await k.press("5"); await until(() => window.preview.state.style === "toy-theatre");
  await p.reload(); await until(() => window.preview?.state.style); s = await st(); is(s.place === 10, "comes back to the same room");
  await end("help, reasons, rewind, menu and saving");
}
// What was asked for after the first play: looks switch in mid run, moves are rationed, stars and swings explain themselves, the door scene plays in every look.
if (!part || part === "rules") {
  const { p, errs, st, end } = await open("knitwear"), k = p.keyboard, is = (ok, what) => { if (!ok) errs.push(what); }, until = (f, a) => p.waitForFunction(f, a, { timeout: 25000 }).catch(() => errs.push("waited for " + f)), go = (n) => p.evaluate((n) => window.preview.go(n), n);
  await go(5); await k.down("d"); await p.waitForTimeout(150);
  for (const [i, id] of ids.entries()) { const from = (await st()).tick; if (i % 2) await k.down("Shift"); await k.press("Digit" + (i + 1)); if (i % 2) await k.up("Shift"); await until((id) => window.preview.state.style === id, id); is((await st()).tick >= from || (await st()).tick < 5, "the run goes on through a switch"); }
  await k.up("d"); const at = (n) => p.evaluate((n) => { const c = document.querySelector("canvas").getBoundingClientRect(); return [c.x + ((1718 + n * 42) / 1920) * c.width, c.y + (1006 / 1080) * c.height]; }, n);
  await p.mouse.click(...(await at(1))); await until(() => window.preview.state.style === "knitwear");
  await go(0); await k.press("f"); let s = await st(); is(s.words.startsWith("Shelf does not work"), "a shelf is refused: " + s.words); is(!s.chips.some((c) => c.startsWith("F ")), "and not offered"); await k.press("e"); is((await st()).echoes === 0, "no echo in a room without one");
  await go(25); await until(() => window.preview.state.chips.includes("F  shelf  1 left+")); s = await st(); is(["Shift", "Q", "W", "E"].every((c) => s.chips.includes(c)), "what does not work here is marked: " + s.chips); is(s.chips.includes("F  shelf  1 left+"), "one shelf offered: " + s.chips); await k.down("d"); await k.press("Space"); await p.waitForTimeout(250); await k.press("f"); await until(() => window.preview.state.used.build === 1); await p.waitForTimeout(120); s = await st(); is(s.chips.includes("F  shelf  0 left"), "and then none: " + s.chips); await k.press("f"); is((await st()).words.startsWith("Shelf is used up"), "says so"); is((await st()).used.build === 1, "a second shelf never comes"); await k.up("d");
  await p.evaluate(() => { localStorage.clear(); }); await p.evaluate(() => window.preview.go(16, false)); for (let i = 0; i < 9 && !["", "star"].includes((await st()).menu); i++) await k.press("Enter"); is((await st()).scene === "Star" || (await st()).menu === "star", "the star is acted out first"); await p.waitForTimeout(1500); await k.press("Enter"); for (let i = 0; i < 9 && (await st()).menu === "meet"; i++) await k.press("Enter"); s = await st(); is(s.menu === "" && !s.scene, "and closes");
  await go(20); await p.evaluate(async () => { const S = () => window.preview.state, key = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })), at = async (n) => { while (S().tick < n && S().state === "rolling") await new Promise((r) => setTimeout(r, 2)); }; key("keydown", "KeyD"); await at(13); key("keydown", "Space"); key("keyup", "Space"); await at(61); key("keydown", "KeyW"); key("keyup", "KeyW"); key("keyup", "KeyD"); }); s = await st(); is(s.words.includes("W grabs") || s.rope, "says how to grab: " + s.words); await until(() => window.preview.state.rope); await p.waitForTimeout(700); is((await st()).rope, "holds on until told"); await k.press("w"); await until(() => !window.preview.state.rope); await k.up("d");
  await end("switching, limits, star card and swing");
}
// Learn first, then apply: whatever a room has for the first time is explained when it opens, once. The echoes are counted and run out.
if (!part || part === "learn") {
  const { p, errs, st, end } = await open("ski-poster"), k = p.keyboard, is = (ok, what) => { if (!ok) errs.push(what); }, seen = [];
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.preview?.state.style);
  for (let n = 0; n < rooms.length; n++) {
    await p.evaluate((n) => window.preview.go(n, false), n); let s = await st(), g = 0;
    while (s.menu && g++ < 9) { if (s.menu === "meet") seen.push(s.told); if (s.menu === "star") seen.push("star"); await k.press("Enter"); s = await st(); }
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); s = await st(); is(s.menu === "" && !s.scene, "room " + (n + 1) + " opens after its cards"); const lent = rooms[n].level.echoes ?? 0; if (n < 40) is(lent ? s.chips.some((c) => new RegExp("^E  echo(es)?  " + lent + "( left)?\\+$").test(c)) : n < 2 || s.chips.includes("E"), "echoes shown in room " + (n + 1) + ": " + s.chips);
    const kinds = [...rooms[n].level.sensors, ...rooms[n].level.machines].map((q) => (q.kind === "switch" ? "cog" : q.kind)).concat(rooms[n].level.twin ? ["blue"] : [], rooms[n].level.floors.map((f) => f.kind).filter((f) => f !== "snow"), (rooms[n].level.blocks ?? []).some((b) => b.glass) ? ["glass"] : []); if (n < 40) for (const q of kinds) is(seen.includes(q) || (q === "ice" && n === 16), "room " + (n + 1) + " never explained: " + q);
  }
  is(new Set(seen).size === seen.length, "nothing is explained twice: " + seen); await p.evaluate(() => window.preview.go(1)); await k.press("Escape"); await k.press("ArrowDown"); await k.press("ArrowDown"); await k.press("ArrowDown"); await k.press("Enter"); is((await st()).told, "the menu explains the room again");
  await end(seen.length + " things explained before they are needed");
}
if (!part || part === "door") await Promise.all(ids.map(async (id, i) => {
  const { p, errs, st, end } = await open(id, { width: 960, height: 540 }), plan = rooms[0].takes[0], seen = new Set(); await p.evaluate(() => window.preview.go(0));
  await p.evaluate(async (plan) => { const S = () => window.preview.state, key = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })), tick = () => new Promise((r) => setTimeout(r, 2)); for (let g = 0; g < 4 && S().state !== "won"; g++) { while (S().tick || S().hold) await tick(); let q = 0; key("keydown", "KeyD"); while (S().state === "rolling" && !S().hold) { while (q < plan.length && S().tick >= plan[q]) { key("keydown", "Space"); key("keyup", "Space"); q++; } await tick(); } key("keyup", "KeyD"); } }, Array.from({ length: 450 }, (_, t) => t).filter((t) => plan.at(t).jump));
  for (let i = 0; i < 140; i++) { const s = await st(); seen.add(s.scene); if (s.menu === "won") break; await p.waitForTimeout(60); }
  if (!seen.has("fly") || ![...seen].some((q) => q.startsWith("Porch")) || (await st()).menu !== "won") errs.push("scene " + [...seen] + " " + (await st()).menu); await p.keyboard.press("Enter"); if ((await st()).place !== 1) errs.push("next room"); await end("flies to the door, rolls in and goes on");
}));
await b.close(); process.exit(bad ? 1 : 0);
