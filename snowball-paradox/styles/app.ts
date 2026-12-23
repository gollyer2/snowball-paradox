import { Loop } from "../src/loop.ts";
import { SwingInput } from "../src/swing.ts";
import { HZ, LIMIT, MAX, skillKeys, type Control, type Skill } from "../src/world.ts";
import { sampler, demo, inputAt } from "./level.ts";
import { W, H, type Style, type View } from "./kit.ts";
import { styles } from "./styles.ts";

const canvas = document.querySelector("canvas")!, ctx = canvas.getContext("2d")!;
const tabs = document.querySelector("#tabs")!, watch = document.querySelector<HTMLButtonElement>("#watch")!, say = document.querySelector("#say")!;
const loop = new Loop(sampler), swing = new SwingInput();
let style: Style, take = 0, watching = true, hold = 0, clock = 0, time = 0, started = false, frozen = false, rewinding = false, last: Control = { dir: 0 };
let marks: View["marks"] = [];
const held = new Set<string>(), taps = new Set<string>(), ready = new Set<string>();

function fit() {
  const k = Math.min(innerWidth / W, (innerHeight - 48) / H), d = devicePixelRatio || 1;
  canvas.style.width = W * k + "px"; canvas.style.height = H * k + "px";
  canvas.width = Math.round(W * k * d); canvas.height = Math.round(H * k * d);
}
function reset() { marks = []; hold = 0; started = false; swing.reset(); }
function control(): Control {
  const dir = (held.has("KeyD") || held.has("ArrowRight") ? 1 : 0) - (held.has("KeyA") || held.has("ArrowLeft") ? 1 : 0);
  const c: Control = { dir, jump: taps.has("Space") || taps.has("ArrowUp") };
  for (const [code, skill] of skillKeys) if (taps.has(code) || (skill === "twin" && held.has(code))) c[skill as Skill] = true;
  if (c.swing) swing.start(loop);
  Object.assign(c, swing.input(loop, dir, held.has("KeyW") || held.has("MouseLeft")));
  taps.clear();
  return c;
}
function step() {
  if (hold > 0) { hold--; if (!hold) after(); return; }
  if (rewinding) { loop.seek(loop.tick - 4); marks = []; return; }
  if (!watching && !started) { if (!taps.size && !held.size) return; started = true; }
  if (loop.state !== "rolling") return;
  const plan = demo[take];
  if (watching && loop.tick === plan.end) { loop.finish(); hold = 34; return; }
  last = watching ? inputAt(plan, loop.tick) : control();
  loop.advance(last);
  for (const m of marks) m.age++;
  for (const e of loop.events) if (e.kind !== "tick") marks.unshift({ kind: e.kind, id: e.id, x: e.at.x, y: e.at.y, age: 0 });
  marks = marks.filter((m) => m.age < 400).slice(0, 60);
  if (loop.state !== "rolling") hold = loop.state === "won" ? 170 : 40;
}
function after() {
  const s = loop.state;
  if (s === "won") { loop.clear(); take = 0; }
  else if (s === "end" && loop.tracks.length < MAX) { loop.record(); if (watching) take = Math.min(take + 1, demo.length - 1); }
  else loop.retry();
  reset();
}
const words = () => {
  if (loop.state === "won") return "Everyone is home.";
  if (watching) return demo[take].title;
  if (loop.state === "lost") return "Missed. Your echoes stay.";
  if (!started) return loop.tracks.length ? "Go again. Your echoes will repeat what they did." : "Roll left with A, dash with Shift, save with E.";
  return loop.net.open ? "The clock is open." : "Press E to save this run as an echo.";
};
function draw() {
  const f = loop.path[loop.tick];
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  style.draw(ctx, { loop, tick: loop.tick, time, hero: f, echoes: loop.tracks.map((t) => t[loop.tick]), caption: words(), keys: last, saved: loop.state === "end", watching, take, marks });
}
async function choose(s: Style) {
  document.body.dataset.busy = "1"; say.textContent = "Setting up " + s.name + "…";
  await new Promise((r) => setTimeout(r, 30));
  if (!ready.has(s.id)) { await s.load(); ready.add(s.id); }
  style = s; say.textContent = ""; delete document.body.dataset.busy;
  tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === s.id)));
  history.replaceState(null, "", "#" + s.id);
}
function setWatch(on: boolean) {
  watching = on; take = 0; loop.clear(); reset(); last = { dir: 0 };
  watch.textContent = on ? "Play it yourself" : "Watch it solved";
}
styles.forEach((s, i) => {
  const b = document.createElement("button");
  b.dataset.id = s.id; b.textContent = i + 1 + "  " + s.name; b.onclick = () => { void choose(s); b.blur(); };
  tabs.append(b);
});
watch.onclick = () => { setWatch(!watching); watch.blur(); };
addEventListener("resize", fit);
addEventListener("blur", () => held.clear());
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key);
  if (n >= 1 && n <= styles.length) return void choose(styles[n - 1]);
  if (e.code === "Tab" || (e.target as HTMLElement).tagName === "BUTTON" && (e.code === "Enter" || e.code === "Space")) return;
  if (["Space", "ArrowUp", "ArrowDown", "Backspace"].includes(e.code)) e.preventDefault();
  if (e.repeat || watching) return;
  if (e.code === "KeyE" && started && loop.state === "rolling") { loop.finish(); hold = 34; return; }
  if (e.code === "KeyR") { loop.retry(); return reset(); }
  if (e.code === "Backspace") { loop.undo(); return reset(); }
  if (e.code === "KeyZ") { if (loop.state !== "won") { hold = 0; rewinding = true; } return; }
  if (hold) return;
  held.add(e.code); taps.add(e.code);
});
addEventListener("keyup", (e) => { held.delete(e.code); if (e.code === "KeyZ") { rewinding = false; started = false; } });
canvas.addEventListener("pointerdown", () => { if (!watching && !hold) { held.add("MouseLeft"); taps.add("MouseLeft"); } });
addEventListener("pointerup", () => held.delete("MouseLeft"));
let before = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  if (!style || frozen) return;
  const dt = Math.min(0.1, (now - before) / 1000); before = now; time += dt; clock += dt;
  while (clock >= 1 / HZ) { clock -= 1 / HZ; step(); }
  draw();
}
// Lets the test and the still pictures stop on an exact moment.
(window as any).preview = {
  ids: styles.map((s) => s.id),
  async show(id: string, n: number, at: number) {
    frozen = true; await choose(styles.find((s) => s.id === id)!); setWatch(true);
    for (let guard = 0; guard < 9000 && !(take === n && loop.tick >= Math.min(at, LIMIT)); guard++) step();
    time = 3.2; draw();
    return { take, tick: loop.tick, state: loop.state };
  },
  resume() { frozen = false; before = performance.now(); },
  get state() { return { style: style?.id, take, tick: loop.tick, state: loop.state, echoes: loop.tracks.length, watching, x: loop.hero.x }; },
};
fit();
void choose(styles.find((s) => "#" + s.id === location.hash) ?? styles[0]).then(() => requestAnimationFrame(frame));
