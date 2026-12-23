import { Loop } from "../src/loop.ts";
import { SwingInput } from "../src/swing.ts";
import { HZ, LIMIT, MAX, R, skillKeys, type Control, type Skill, type Track } from "../src/world.ts";
import { sampler, demo, inputAt } from "./level.ts";
import { coach, stageOf } from "./coach.ts";
import { levels } from "../src/levels.ts";
import { W, H, enter, type Style, type View } from "./kit.ts";
import { styles } from "./styles.ts";

const rooms = [sampler, ...levels];
let place = 0;
const guided = () => place === 0;
const canvas = document.querySelector("canvas")!, ctx = canvas.getContext("2d")!;
const tabs = document.querySelector("#tabs")!, show = document.querySelector<HTMLButtonElement>("#show")!, skip = document.querySelector<HTMLButtonElement>("#skip")!, slow = document.querySelector<HTMLButtonElement>("#slow")!, say = document.querySelector("#say")!;
const loop = new Loop(sampler), swing = new SwingInput();
let style: Style, take = 0, watching = false, hold = 0, clock = 0, time = 0, started = false, frozen = false, rewinding = false, last: Control = { dir: 0 };
let marks: View["marks"] = [];
// Blue starts every run parked. S frees it and parks it again.
let parked = true, dead = -1, stage = 0, line = 0, lines: number[] = [0], wasted = false, speed = 1, wanted = 0;
// The player's own echoes wait here while a step is being shown.
let mine: Track[] | null = null, solved: Track[] = [];
const held = new Set<string>(), taps = new Set<string>(), ready = new Set<string>();

function fit() {
  const k = Math.min(innerWidth / W, (innerHeight - 48) / H), d = devicePixelRatio || 1;
  canvas.style.width = W * k + "px"; canvas.style.height = H * k + "px";
  canvas.width = Math.round(W * k * d); canvas.height = Math.round(H * k * d);
}
function reset() { marks = []; hold = 0; started = false; parked = true; line = 0; lines = [0]; last = { dir: 0 }; swing.reset(); }
function solution() {
  if (solved.length) return solved;
  const l = new Loop(sampler);
  for (const t of demo.slice(0, -1)) {
    while (l.state === "rolling") { if (l.tick === t.end) l.finish(); else l.advance(inputAt(t, l.tick)); }
    l.record();
  }
  return (solved = l.tracks.slice());
}
function use(tracks: Track[]) { loop.tracks = tracks.slice(); loop.reset(); stage = guided() ? stageOf(loop.tracks) : 0; reset(); label(); }
/** Same rules, another room. The style stays as it is. */
function go(n: number) {
  place = (n + rooms.length) % rooms.length; mine = null; watching = false; wasted = false; hold = 0;
  loop.level = rooms[place]; enter(loop.level); use([]); picker.value = String(place);
}
function label() {
  show.textContent = watching ? "Back to playing (H)" : "Show me this step (H)";
  show.disabled = !guided();
  skip.disabled = !guided() || watching || stage >= demo.length - 1;
}
function endShow() { const m = mine ?? []; mine = null; watching = false; wasted = false; use(m); }
function showStep() {
  if (!guided()) return;
  if (watching) return endShow();
  mine = loop.tracks.slice(); watching = true; take = stage;
  loop.tracks = solution().slice(0, stage); loop.reset(); reset(); label();
}
function skipStep() {
  if (skip.disabled) return;
  wasted = false; use(solution().slice(0, stage + 1));
}
function setSpeed() { speed = speed === 1 ? 0.5 : 1; slow.setAttribute("aria-pressed", String(speed < 1)); }
function control(): Control {
  const dir = (held.has("KeyD") || held.has("ArrowRight") ? 1 : 0) - (held.has("KeyA") || held.has("ArrowLeft") ? 1 : 0);
  const c: Control = { dir, jump: taps.has("Space") || taps.has("ArrowUp") };
  for (const [code, skill] of skillKeys) if (taps.has(code)) c[skill as Skill] = true;
  if (taps.has("KeyS")) parked = !parked;
  c.twin = parked;
  if (c.swing) swing.start(loop);
  Object.assign(c, swing.input(loop, dir, held.has("KeyW") || held.has("MouseLeft")));
  taps.clear();
  return c;
}
function step() {
  if (hold > 0) { hold--; if (!hold) after(); return; }
  if (rewinding) {
    loop.seek(loop.tick - 4); marks = []; swing.reset();
    parked = loop.inputs.at(-1)?.twin ?? true; line = lines[loop.tick] ?? 0; lines.length = loop.tick + 1;
    return;
  }
  if (!watching && !started) { if (!taps.size && !held.size) return; started = true; }
  if (loop.state !== "rolling") return;
  const plan = demo[take];
  if (watching && loop.tick === plan.end) { loop.finish(); hold = 34; return; }
  last = watching ? inputAt(plan, loop.tick) : control();
  loop.advance(last);
  if (!watching && guided()) { while (coach[stage][line][1]?.(loop, parked)) line++; lines[loop.tick] = line; }
  for (const m of marks) m.age++;
  for (const e of loop.events) if (e.kind !== "tick") marks.unshift({ kind: e.kind, id: e.id, x: e.at.x, y: e.at.y, age: 0 });
  // Rolling over a machine with no power gets an answer: it rattles, its lights blink and the caption says why.
  const h = loop.hero, cold = h.ground < 0 ? -1 : loop.level.machines.findIndex((m) => m.kind !== "wind" && !loop.net.powered(m.power) && Math.abs(h.x - m.x) < 34 && Math.abs(h.y + R - m.y) < 6);
  if (cold >= 0 && cold !== dead) { const m = loop.level.machines[cold]; marks.unshift({ kind: "dead", id: m.power, x: m.x, y: m.y, age: 0 }); }
  dead = cold;
  marks = marks.filter((m) => m.age < 400).slice(0, 60);
  if (loop.state !== "rolling") hold = loop.state === "won" ? 170 : 40;
}
function after() {
  const s = loop.state;
  if (mine) return endShow();
  if (s === "won") { take = 0; wasted = false; if (guided()) use([]); else go(place + 1); return; }
  if (s === "end" && loop.tracks.length < MAX) {
    loop.record();
    if (watching) take = Math.min(take + 1, demo.length - 1);
    else if (guided()) { const next = stageOf(loop.tracks); wasted = next <= stage; stage = next; }
  } else loop.retry();
  reset(); label();
}
const words = () => {
  if (loop.state === "won") return "Everyone is home.";
  if (!guided() && loop.state === "rolling" && !marks.some((m) => m.kind === "dead" && m.age < 170)) return !started && loop.tick ? "Paused. Press any key to go on." : loop.level.hint[Math.min(loop.tracks.length, loop.level.hint.length - 1)].replaceAll("\u2019", "'");
  if (watching) return "Watch. " + demo[take].title;
  const cold = loop.state === "rolling" && started && marks.find((m) => m.kind === "dead" && m.age < 170);
  if (cold && !loop.net.powered(cold.id)) return "This spring is off. " + (loop.level.sensors[cold.id!].kind === "plate" ? "A ball on the plate switches it on." : "Touch the cog to switch it on.");
  if (loop.state === "lost") return "Missed. Your echoes stay. Z rewinds instead.";
  if (loop.state === "end") return "Saved. The clock turns back.";
  if (!started && loop.tick) return "Paused. Press any key to go on.";
  if (!started && loop.tracks.length === MAX && stage < demo.length - 1) return "No echoes left. Backspace drops the last one.";
  if (!started && wasted) return "That echo did not finish the step. Backspace drops it.";
  return "Step " + (stage + 1) + " of " + demo.length + ". " + coach[stage][line][0];
};
function draw(style: Style) {
  const f = loop.path[loop.tick];
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  style.draw(ctx, { loop, tick: loop.tick, time, hero: f, echoes: loop.tracks.map((t) => t[loop.tick]), caption: words(), keys: watching ? last : { ...last, twin: parked }, saved: loop.state === "end", watching, take, marks });
}
const loading = new Map<string, Promise<void>>();
const prepare = (s: Style) => {
  if (!loading.has(s.id)) loading.set(s.id, s.load().then(() => void ready.add(s.id)));
  return loading.get(s.id)!;
};
/** Swaps only the drawing. The run, the echoes and any held keys carry on. */
async function choose(s: Style) {
  const n = ++wanted;
  if (!ready.has(s.id)) { say.textContent = "Setting up " + s.name; await prepare(s); }
  if (n !== wanted) return;
  style = s; say.textContent = "";
  tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === s.id)));
  try { history.replaceState(null, "", "#" + s.id); } catch {}
}
function setWatch(on: boolean) { if (!guided()) go(0); mine = null; watching = on; take = 0; wasted = false; use([]); }
const picker = document.querySelector<HTMLSelectElement>("#room")!;
rooms.forEach((l, i) => picker.add(new Option(i ? i + "  " + l.name : "Test room with everything", String(i))));
picker.onchange = () => { go(Number(picker.value)); picker.blur(); };
styles.forEach((s, i) => {
  const b = document.createElement("button");
  b.dataset.id = s.id; b.textContent = i + 1 + "  " + s.name; b.onclick = () => { void choose(s); b.blur(); };
  tabs.append(b);
});
for (const [b, f] of [[show, showStep], [skip, skipStep], [slow, setSpeed]] as const) b.onclick = () => { f(); b.blur(); };
addEventListener("resize", fit);
addEventListener("blur", () => { held.clear(); rewinding = false; if (!watching) started = false; });
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key);
  if (n >= 1 && n <= styles.length) return void choose(styles[n - 1]);
  if (e.code === "Tab" || (e.target as HTMLElement).tagName === "BUTTON" && (e.code === "Enter" || e.code === "Space")) return;
  if (["Space", "ArrowUp", "ArrowDown", "Backspace"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === "BracketRight") return go(place + 1);
  if (e.code === "BracketLeft") return go(place - 1);
  if (e.code === "KeyH") return showStep();
  if (e.code === "KeyT") return setSpeed();
  if (watching) return;
  if (e.code === "KeyN") return skipStep();
  if (e.code === "KeyE" && started && loop.state === "rolling") { loop.finish(); hold = 34; return; }
  if (e.code === "KeyR") { loop.retry(); return reset(); }
  if (e.code === "Backspace") { if (!hold) { wasted = false; use(loop.tracks.slice(0, -1)); } return; }
  if (e.code === "KeyZ") { if (loop.state !== "won") { hold = 0; rewinding = true; } return; }
  if (hold) return;
  if (!playKeys.has(e.code)) return;
  held.add(e.code); taps.add(e.code);
});
addEventListener("keyup", (e) => { held.delete(e.code); if (e.code === "KeyZ") { rewinding = false; started = false; } });
canvas.addEventListener("pointerdown", () => { if (!watching && !hold) { held.add("MouseLeft"); taps.add("MouseLeft"); } });
addEventListener("pointerup", () => held.delete("MouseLeft"));
const playKeys = new Set(["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "Space", ...skillKeys.keys()]);
let before = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  if (!style || frozen) return;
  const dt = Math.max(0, Math.min(0.1, (now - before) / 1000)); before = now; time += dt; clock += dt * speed;
  while (clock >= 1 / HZ) { clock -= 1 / HZ; step(); }
  draw(style);
}
// Lets the test and the still pictures stop on an exact moment.
(window as any).preview = {
  ids: styles.map((s) => s.id),
  async show(id: string, n: number, at: number) {
    frozen = true; await choose(styles.find((s) => s.id === id)!); setWatch(true);
    for (let guard = 0; guard < 9000 && !(take === n && loop.tick >= Math.min(at, LIMIT)); guard++) step();
    time = 3.2; draw(style);
    return { take, tick: loop.tick, state: loop.state };
  },
  async room(id: string, n: number, tick = 0, dir = 1) { frozen = true; await choose(styles.find((s) => s.id === id)!); go(n); while (loop.tick < tick && loop.state === "rolling") loop.advance({ dir, twin: true }); time = 6; draw(style); return { name: loop.level.name, tick: loop.tick }; },
  play() { frozen = false; before = performance.now(); setWatch(false); },
  resume() { frozen = false; before = performance.now(); },
  get state() { return { style: style?.id, take, tick: loop.tick, state: loop.state, echoes: loop.tracks.length, watching, stage, line, parked, started, speed, ready: ready.size, ground: loop.hero.ground, y: loop.hero.y, vy: loop.hero.vy, x: loop.hero.x }; },
};
fit();
label();
void choose(styles.find((s) => "#" + s.id === location.hash) ?? styles[0]).then(async () => {
  requestAnimationFrame(frame);
  // Get the other looks ready one by one, so every later switch is instant.
  for (const s of styles) { await new Promise((r) => setTimeout(r, 60)); await prepare(s); if (s !== style && !frozen) { draw(s); draw(style); } }
});
