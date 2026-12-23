import { Loop } from "./loop.ts";
import { SwingInput } from "./swing.ts";
import { HZ, LIMIT, MAX, R, ground, skillKeys, type Control, type Level, type Skill, type Track } from "./world.ts";
import { rooms, chapters, type Room } from "./campaign.ts";
import { Guide } from "./guide.ts";
import { Choir, voices } from "./choir.ts";
import { restore, keep } from "./store.ts";
import { column, move, paint, way, wrap, type Menu } from "./menus.ts";
import { W, H, enter, memo, room as board, type KeyId, type Style, type View } from "../styles/kit.ts";
import { measure } from "../styles/lettering.ts";
import { styles } from "../styles/styles.ts";

const canvas = document.querySelector("canvas")!, ctx = canvas.getContext("2d")!, say = document.querySelector("#say")!;
const save = restore(rooms.length), audio = new Choir(), swing = new SwingInput(), guides = new Map<Room, Guide>();
const held = new Set<string>(), taps = new Set<string>(), ready = new Set<string>();
let style: Style, place = save.at, room = rooms[place], guide = guideOf(room), loop = new Loop(room.level);
let menu: Menu | null = null, time = 0, clock = 0, before = performance.now(), frozen = false, speed = 1, hold = 0, wanted = 0;
let started = false, watching = false, rewinding = false, parked = false, last: Control = { dir: 0 }, marks: View["marks"] = [];
// Where the player is in the room: the step, the line of that step, and how much help is on.
let stage = 0, line = 0, lines = [0], help = 0, shown = false, missed = 0, dead = -1, why = "", note = "";
let mine: Track[] | null = null, replay: { loop: Loop; path: Track; rest: number } | null = null;

function guideOf(r: Room) { let g = guides.get(r); if (!g) guides.set(r, (g = new Guide(r))); return g; }
const mix = () => ({ sound: save.sound ? 0.65 : 0, music: save.music ? 0.5 : 0 });
const learned = (r: Room): [string, string, KeyId][] => {
  const used = new Set<string>(); for (const t of r.takes) for (let i = 0; i < LIMIT; i++) for (const [k, v] of Object.entries(t.at(i))) if (v) used.add(k);
  const all: [string, string, KeyId][] = [["Shift", "Dash", "dash"], ["Q", "Flip", "flip"], ["W", "Swing", "swing"], ["F", "Shelf", "build"], ["V", "Leap", "vault"], ["S", "Stop blue", "twin"]];
  const n = rooms.indexOf(r);
  return [["A D", "Roll", "dir"], ["Space", "Jump", "jump"], ...all.filter(([, , id]) => used.has(id)), ...(r.takes.length > 1 ? [["E", "Save echo", "save"]] as [string, string, KeyId][] : []), ...(n > 0 ? [["Z", "Rewind", "rewind"]] as [string, string, KeyId][] : []), ["H", "Help", "help"], ["Esc", "Menu", "menu"]];
};

// ---- the title: a snowy field where a few snowballs roll about on their own
const field: Level = { name: "Home", art: 0, task: "", hint: [], size: { w: W, h: H }, spawn: { x: 260, y: 900 }, goal: { x: 1700, y: 900 }, floors: [ground(0, 900, W)], sensors: [], machines: [] };
const home = new Loop(field), keepRolling = (l: Loop) => { if (l.state === "won") l.state = "rolling"; };
{
  const turns = [[150, 60, 330], [40, 90, 250, 420], [210, 30, 300, 470], [90, 400, 520]];
  for (const [i, t] of turns.entries()) { while (home.state === "rolling") { const n = home.tick, flips = t.filter((x) => x <= n).length; home.advance({ dir: n < i * 24 ? 0 : (i === 3 ? -1 : 1) * (flips % 2 ? -1 : 1) * (n > 560 ? 0 : 1), jump: n % (97 + i * 31) === 40 + i * 9 }); keepRolling(home); } home.record(); }
}
const idle = () => { if (home.state !== "rolling") home.reset(); home.advance({ dir: home.tick % 300 < 150 ? 1 : -1, jump: home.tick % 170 === 80 }); keepRolling(home); };

// ---- playing
function reset() { marks = []; hold = 0; started = false; parked = room.parked; line = 0; lines = [0]; last = { dir: 0 }; dead = -1; why = ""; swing.reset(); }
function use(tracks: Track[]) {
  loop.tracks = tracks.slice(); loop.reset();
  const next = guide.stage(loop.tracks); if (next !== stage) { missed = 0; if (help < 2 && room.help < 2) shown = false; }
  stage = next; reset();
}
function go(n: number, quiet = false) {
  place = n; room = rooms[n]; guide = guideOf(room); loop = new Loop(room.level); mine = null; watching = false; replay = null; note = ""; stage = 0; missed = 0;
  help = room.help; shown = help === 2; enter(room.level, false, learned(room)); use([]); save.at = n; keep(save); held.clear(); taps.clear();
  const c = chapters[room.chapter]; menu = null;
  if (!quiet && c.rooms[0][0] === room.name) {
    const rows = wrap(c.about, 25, 860), y = 330;
    menu = { id: "chapter", card: [460, y, 1000, 300 + rows.length * 44], pick: 0, back: shut,
      words: [{ text: room.chapter < 8 ? "Chapter " + (room.chapter + 1) : "The last room", x: W / 2, y: y + 62, size: 22, align: 0.5 }, { text: c.name, x: W / 2, y: y + 138, size: 50, align: 0.5 }, ...rows.map((text, i) => ({ text, x: W / 2, y: y + 200 + i * 44, size: 25, align: 0.5 }))],
      items: [{ text: "Start", act: shut, box: [W / 2 - 130, y + 200 + rows.length * 44, 260, 62] }] };
  }
}
const shut = () => { menu = null; held.clear(); taps.clear(); };
function askHelp() {
  if (watching) return endShow();
  if (hold || loop.state !== "rolling") return;
  if (!shown) { shown = true; help = Math.max(help, 1); return; }
  mine = loop.tracks.slice(); watching = true; loop.tracks = guide.tracks.slice(0, stage); loop.reset(); reset();
}
function endShow() { const m = mine ?? []; mine = null; watching = false; use(m); }
function saveRun(auto = false) {
  const was = stage, tracks = [...loop.tracks, loop.path];
  const good = guide.stage(tracks) > was;
  // Running out of time is not a decision to save. Keep such a run only when it finished the step.
  if (auto && !good) { note = "Ten seconds are up. The clock turns back."; missed++; loop.retry(); return reset(); }
  if (!good && room.help === 2) { note = "That run did not finish the step, so it was not kept."; missed++; loop.retry(); return reset(); }
  if (tracks.length > MAX) { note = "No room for more echoes. Backspace drops the last one."; loop.retry(); return reset(); }
  note = good || stage >= room.takes.length - 1 ? "" : "Saved, but the step is not done. Backspace drops that echo."; if (!good) missed++;
  audio.tone(74, 0, 0.5, 0.08); audio.tone(81, 0.09, 0.6, 0.07); use(tracks);
}
function control(): Control {
  const dir = (held.has("KeyD") || held.has("ArrowRight") ? 1 : 0) - (held.has("KeyA") || held.has("ArrowLeft") ? 1 : 0);
  const c: Control = { dir, jump: taps.has("Space") || taps.has("ArrowUp") };
  for (const [code, skill] of skillKeys) if (taps.has(code)) c[skill as Skill] = true;
  if (taps.has("KeyS")) parked = !parked;
  c.twin = parked;
  if (c.swing) swing.start(loop);
  Object.assign(c, swing.input(loop, dir, held.has("KeyW") || held.has("MouseLeft")));
  taps.clear(); return c;
}
/** Says what a shut door is still waiting for. */
function missing() {
  const L = room.level, off = L.sensors.filter((s, i) => !loop.net.active[i] && !L.chord?.ids.includes(i)), k = off[0]?.kind;
  if (k === "plate") return off.length > 1 ? off.length + " plates are empty." : "A plate is empty.";
  if (k === "nest") return off.length > 1 ? off.length + " baskets are empty." : "A basket is empty.";
  if (k === "star") return off.length > 1 ? off.length + " stars are dark." : "A star is dark.";
  if (k === "switch") return "The cog has run down.";
  return L.sensors[L.chord?.ids[0] ?? 0]?.kind === "switch" ? "The cogs were not touched in time." : "The bells did not ring in time.";
}
function step() {
  if (replay) { const r = replay; if (r.rest > 0) { if (!--r.rest) r.loop.reset(); } else { r.loop.advance({ dir: 0 }, r.path); if (r.loop.state !== "rolling") r.rest = 70; } return; }
  if (menu) return;
  if (rewinding) { loop.seek(loop.tick - 4); hold = 0; marks = []; swing.reset(); why = ""; parked = loop.inputs.at(-1)?.twin ?? room.parked; line = lines[loop.tick] ?? 0; lines.length = loop.tick + 1; return; }
  if (hold > 0) { if (!--hold) after(); return; }
  if (!watching && !started) { if (!taps.size && ![...held].some((k) => k !== "MouseLeft")) return; started = true; note = ""; }
  if (loop.state !== "rolling") return;
  const take = room.takes[stage];
  if (watching && loop.tick === take.end) { loop.finish(); hold = 50; return; }
  last = watching ? take.at(loop.tick) : control();
  const now = () => loop.state as Loop["state"];
  loop.advance(last);
  while (room.lines[stage][line][1]?.(loop, watching ? !!last.twin : parked)) line++; lines[loop.tick] = line;
  for (const m of marks) m.age++;
  for (const e of loop.events) { audio.pulse(e, e.kind === "trip" && room.level.sensors[e.id!]?.kind === "bell"); if (e.kind !== "tick") marks.unshift({ kind: e.kind, id: e.id, x: e.at.x, y: e.at.y, age: 0 }); }
  // Rolling over a machine with no power gets an answer: it rattles, its lights blink and the caption says why.
  const h = loop.hero, cold = h.ground < 0 ? -1 : room.level.machines.findIndex((m) => m.kind !== "wind" && !loop.net.powered(m.power) && Math.abs(h.x - m.x) < 34 && Math.abs(h.y + R - m.y) < 6);
  if (cold >= 0 && cold !== dead) { const m = room.level.machines[cold]; marks.unshift({ kind: "dead", id: m.power, x: m.x, y: m.y, age: 0 }); }
  dead = cold; marks = marks.filter((m) => m.age < 400).slice(0, 60);
  if (now() === "lost") why = h.dead || loop.twin?.dead ? "The red spikes got you." : loop.twin && loop.twin.y > (room.level.size?.h ?? 720) ? "Blue fell." : "You fell.";
  if (now() !== "rolling") hold = now() === "won" ? 80 : 55;
}
function after() {
  if (watching) return endShow();
  if (loop.state === "won") return won();
  if (loop.state === "end") { const own = saving; saving = false; return saveRun(!own); }
  missed++; loop.retry(); reset();
}
let saving = false;
function won() {
  const n = loop.tracks.length, best = save.done[room.name], end = place === rooms.length - 1;
  save.done[room.name] = Math.min(best ?? 99, n); save.at = Math.min(rooms.length - 1, place + 1); keep(save);
  replay = { loop: loop.performance(), path: loop.path.slice(), rest: 0 }; note = "";
  const next = () => (end ? finish() : go(place + 1));
  menu = { id: "won", card: [430, 946, 1060, 100], pick: 0, back: next, words: [{ text: n ? "Solved with " + n + (n > 1 ? " echoes" : " echo") : "Solved", x: 480, y: 1008, size: 26 }],
    items: [{ text: end ? "Finish" : "Next room", act: next, box: [1160, 968, 290, 56] }, { text: "Again", act: () => go(place, true), box: [950, 968, 180, 56] }] };
}
function finish() {
  title(); const n = Object.keys(save.done).length;
  menu = column("end", "Everyone is home.", [["Pick a room", () => list()], ["Title", () => title()]], title, W / 2, 330, 760);
  menu.words.push({ text: n === rooms.length ? "You solved all " + n + " rooms. Thank you for playing." : n + " of " + rooms.length + " rooms solved. Thank you for playing.", x: W / 2, y: 442, size: 22, align: 0.5 });
  menu.card[3] += 60; for (const i of menu.items) i.box[1] += 60;
}

// ---- menus
const looks = (m: Menu) => { styles.forEach((s, i) => m.items.push({ text: i + 1 + "  " + s.name, act: () => void choose(s), box: [130 + i * 336, 972, 316, 58], size: 22, lit: s === style })); return m; };
const flag = (name: string, on: boolean) => name + (on ? ": on" : ": off");
let screen: (() => void) | null = null;
function show(m: Menu) { const keepPick = menu?.id === m.id ? menu.pick : 0; menu = m; m.pick = Math.min(keepPick, m.items.length - 1); }
function title() {
  if (board.level !== field) enter(field, true, []); replay = null; watching = false; mine = null; screen = title;
  const begun = save.at > 0 || Object.keys(save.done).length > 0;
  show(looks(column("title", "", [[begun ? "Continue: " + (save.at + 1) + "  " + rooms[save.at].name : "Play", () => { screen = null; go(save.at); }], ["Levels", () => list()], [flag("Sound", save.sound), () => toggle("sound")], [flag("Music", save.music), () => toggle("music")]], undefined, W / 2, 420, 940)));
  menu!.words.push({ text: "Five looks, one game. Switch whenever you like with 1 to 5.", x: W / 2, y: 402, size: 22, align: 0.5 });
  menu!.card[1] = 356; menu!.card[3] += 64;
}
function pause() {
  if (watching) endShow(); started = false; rewinding = false; screen = pause;
  show(looks(column("pause", place + 1 + "  " + room.name, [["Back to the room", resume], ["Start this room again", () => { resume(); go(place, true); }], ["Skip this room", () => { resume(); go(Math.min(rooms.length - 1, place + 1)); }], ["Levels", () => list()], [speed < 1 ? "Speed: half" : "Speed: normal", () => { speed = speed < 1 ? 1 : 0.5; pause(); }], [flag("Sound", save.sound), () => toggle("sound")], [flag("Music", save.music), () => toggle("music")], ["Title", () => title()]], resume, W / 2, 130)));
}
const resume = () => { screen = null; shut(); };
function toggle(k: "sound" | "music") { save[k] = !save[k]; keep(save); audio.volume(mix()); screen?.(); }
function list() {
  const from = screen, back = () => { (from ?? title)(); }, m: Menu = { id: "list", card: [90, 40, 1740, 1000], pick: 0, back, words: [], items: [] };
  let i = 0; chapters.forEach((c, row) => {
    const y = 74 + row * 106; m.words.push({ text: c.name, x: 140, y: y + 47, size: 25 });
    for (const [name] of c.rooms) { const n = i++, col = n - (row * 5); m.items.push({ text: n + 1 + "  " + name, act: () => { screen = null; go(n); }, box: [430 + col * 276, y, 262, 74], size: measureFit(n + 1 + "  " + name), done: name in save.done }); if (n === save.at) m.pick = n; }
  });
  m.items.push({ text: "Back", act: back, box: [1534, 74 + 8 * 106, 262, 74], size: 22 }); menu = m;
}
const measureFit = (s: string) => (s.length > 21 ? 14.5 : s.length > 18 ? 15.5 : 18);

// ---- looks
const loading = new Map<string, Promise<void>>();
const prepare = (s: Style) => { if (!loading.has(s.id)) loading.set(s.id, s.load().then(() => void ready.add(s.id))); return loading.get(s.id)!; };
/** Swaps only the drawing. The run, the echoes and any held keys carry on. */
async function choose(s: Style) {
  const n = ++wanted; if (!ready.has(s.id)) { say.textContent = "Setting up " + s.name; await prepare(s); }
  if (n !== wanted) return; style = s; say.textContent = ""; audio.voice = voices[s.id]; save.look = s.id; keep(save);
  if (menu && (menu.id === "title" || menu.id === "pause")) screen?.();
}
function words() {
  const cold = loop.state === "rolling" && started && marks.find((m) => m.kind === "dead" && m.age < 170), h = loop.hero, g = room.level.goal;
  if (loop.state === "won") return "The door is open.";
  if (why) return why + " Your echoes stay. Hold Z to rewind instead.";
  if (loop.state === "end") return saving ? "Saved. The clock turns back." : "Ten seconds are up.";
  if (cold && !loop.net.powered(cold.id)) return "This spring is off. " + (room.level.sensors[cold.id!].kind === "plate" ? "A ball on the plate switches it on." : "Touch the cog to switch it on.");
  if (watching) return "Watch. " + room.lines[stage][line][0];
  if (started && !loop.net.open && Math.abs(h.x - g.x) < 80 && Math.abs(h.y + R - g.y) < 60) return "The door is shut. " + missing();
  if (!started && loop.tick) return "Paused. Press any key to go on.";
  if (!started && note) return note;
  if (help > 0) return room.lines[stage][line][0];
  return room.goal + (missed > 2 && !started ? " H helps." : "");
}
/** Something in this room hangs in front of the sun or the moon, where two of the looks keep the clock. */
const covered = () => { const L = room.level, z = board.z, near = (x: number, y0: number, y1: number) => Math.abs(x * z - 1465) < 130 && y0 * z < 270 && y1 * z > 60; return [L.goal, ...(L.twin ? [L.twin.goal] : []), ...L.sensors].some((p) => near(p.x, p.y - 110, p.y)) || !!L.blocks?.some((b) => near(b.x, b.top, b.bottom)); };
function draw(s: Style) {
  const on = board.level === field ? home : replay?.loop ?? loop, f = on.path[on.tick], quiet = !!menu && menu.id !== "chapter", tag = place + 1 + "  " + room.name + (covered() && ["linocut", "ski-poster"].includes(s.id) ? "   " + (Math.max(0, LIMIT - on.tick) / 60).toFixed(1) : "");
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  s.draw(ctx, { loop: on, tick: on.tick, time, hero: f, echoes: on.tracks.map((t) => t[on.tick]), caption: words(), keys: { ...last, twin: watching ? last.twin : parked, ...({ help: shown, rewind: rewinding } as object) }, saved: loop.state === "end" && saving, watching, take: stage, marks: replay ? [] : marks, menu: quiet });
  if (board.level !== field) {
    ctx.save(); ctx.scale(board.z, board.z); if (!menu && shown && loop.state === "rolling") way(ctx, s.ui, s.id + place + "." + stage, guide.path(stage)); ctx.restore();
    if (!quiet) paintTag(ctx, s, tag);
  }
  if (menu) paint(ctx, s.ui, { ...menu, id: s.id + menu.id });
}
const paintTag = (c: CanvasRenderingContext2D, s: Style, tag: string) => memo(c, "tag", s.id + tag, [10, 10, measure(tag, 24) + 100, 96], (c) => { const w = measure(tag, 24) + 52; s.ui.key(c, [30, 28, w, 52], false); s.ui.text(c, tag, 56, 66, 24, 0, "key"); });

// ---- input
function fit() { const k = Math.min(innerWidth / W, innerHeight / H), d = devicePixelRatio || 1; canvas.style.width = W * k + "px"; canvas.style.height = H * k + "px"; canvas.width = Math.round(W * k * d); canvas.height = Math.round(H * k * d); }
const playKeys = new Set(["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "Space", ...skillKeys.keys()]);
const blip = () => audio.tone(76, 0, 0.12, 0.04);
addEventListener("resize", fit);
addEventListener("blur", () => { held.clear(); rewinding = false; if (!watching && !menu && !frozen) started = false; });
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Backspace", "Tab", "Enter"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  audio.unlock(mix());
  const n = Number(e.key); if (n >= 1 && n <= styles.length) return void choose(styles[n - 1]);
  if (menu) {
    const dirs: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
    if (menu.id === "won" && e.code === "KeyR") return go(place, true);
    if (dirs[e.code] && menu.items.length > 1) { if (move(menu, ...dirs[e.code])) blip(); return; }
    if (e.code === "Enter" || e.code === "Space" || (menu.id === "chapter" && playKeys.has(e.code))) { blip(); return menu.items[menu.pick].act(); }
    if (e.code === "Escape" || e.code === "Backspace") menu.back?.();
    return;
  }
  if (e.code === "Escape" || e.code === "KeyP") return pause();
  if (e.code === "KeyH") return askHelp();
  if (watching) return endShow();
  if (e.code === "KeyE") { if (loop.state === "rolling" && !hold && room.takes.length > 1) { started = true; saving = true; loop.finish(); hold = 34; } return; }
  if (e.code === "KeyR") { if (loop.state !== "won") { note = ""; loop.retry(); reset(); } return; }
  if (e.code === "Backspace") { if (!hold) { note = ""; use(loop.tracks.slice(0, -1)); } return; }
  if (e.code === "KeyZ") { if (loop.state !== "won" && loop.tick) { hold = 0; rewinding = true; audio.rewind(); } return; }
  if (hold || !playKeys.has(e.code)) return;
  saving = false; held.add(e.code); taps.add(e.code);
});
addEventListener("keyup", (e) => { held.delete(e.code); if (e.code === "KeyZ") { rewinding = false; started = false; } });
const spot = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(), x = ((e.clientX - b.x) / b.width) * W, y = ((e.clientY - b.y) / b.height) * H; return menu ? menu.items.findIndex(({ box: [a, c, w, h] }) => x >= a && x <= a + w && y >= c && y <= c + h) : -1; };
canvas.addEventListener("pointermove", (e) => { const i = spot(e); canvas.style.cursor = i >= 0 ? "pointer" : ""; if (menu && i >= 0) menu.pick = i; });
canvas.addEventListener("pointerdown", (e) => {
  audio.unlock(mix()); if (menu) { const i = spot(e); if (i >= 0) { blip(); menu.items[i].act(); } return; }
  if (!watching && !hold && room.level.sockets) { saving = false; held.add("MouseLeft"); taps.add("MouseLeft"); }
});
addEventListener("pointerup", () => held.delete("MouseLeft"));

function frame(now: number) {
  requestAnimationFrame(frame); if (!style || frozen) return;
  const dt = Math.max(0, Math.min(0.1, (now - before) / 1000)); before = now; time += dt; clock += dt * (watching ? 0.75 : speed);
  while (clock >= 1 / HZ) { clock -= 1 / HZ; if (board.level === field) idle(); else step(); }
  audio.update(replay?.loop.tracks.length ?? loop.tracks.length, menu ? 0 : Math.abs(loop.hero.vx) * +(loop.hero.ground >= 0), false, document.hidden); draw(style);
}
// Lets the checks and the still pictures stop on an exact moment.
(window as any).preview = {
  ids: styles.map((s) => s.id), rooms: rooms.map((r) => ({ name: r.name, steps: r.takes.length, chapter: r.chapter })),
  async still(id: string, n: number, k: number, tick: number, o: { path?: boolean; play?: boolean; menu?: string } = {}) {
    frozen = true; await choose(styles.find((s) => s.id === id)!); time = 6;
    if (o.menu === "title") { title(); while (home.tick !== tick) idle(); } else { go(n, o.menu !== "chapter"); screen = null; use(guide.tracks.slice(0, k)); shown = !!o.path; started = true; while (loop.tick < tick && loop.state === "rolling" && loop.tick !== room.takes[k].end) { const c = room.takes[k].at(loop.tick); parked = !!c.twin; last = c; loop.advance(c); while (room.lines[k][line][1]?.(loop, parked)) line++; for (const m of marks) m.age++; for (const e of loop.events) if (e.kind !== "tick") marks.unshift({ kind: e.kind, id: e.id, x: e.at.x, y: e.at.y, age: 0 }); } }
    if (o.menu === "pause") pause(); if (o.menu === "list") list(); if (o.menu === "won") won(); draw(style); return { state: loop.state, tick: loop.tick, line };
  },
  resume() { frozen = false; before = performance.now(); }, go(n: number) { screen = null; go(n, true); }, title() { title(); },
  get state() { return { style: style?.id, ready: ready.size, place, name: room.name, tick: loop.tick, state: loop.state, echoes: loop.tracks.length, stage, line, steps: room.takes.length, started, watching, shown, menu: menu?.id ?? "", hold, parked, x: loop.hero.x, y: loop.hero.y, ground: loop.hero.ground, words: words() }; },
};
fit(); title();
void choose(styles.find((s) => "#" + s.id === location.hash) ?? styles.find((s) => s.id === save.look) ?? styles[1]).then(async () => {
  before = performance.now(); requestAnimationFrame(frame);
  // Get the other looks ready one by one, so every later switch is instant.
  for (const s of styles) { await new Promise((r) => setTimeout(r, 60)); await prepare(s); if (s !== style && !frozen) { draw(s); draw(style); } }
});
