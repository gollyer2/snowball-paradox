import { Loop } from "./loop.ts";
import { SwingInput, flight, inReach } from "./swing.ts";
import { homecoming, starLesson, type Act } from "./scenes.ts";
import { pick, quips } from "./gags.ts";
import { HZ, LIMIT, MAX, R, ground, skillKeys, supports, type Control, type Level, type Skill, type Track } from "./world.ts";
import { rooms, chapters, type Room } from "./campaign.ts";
import { Guide } from "./guide.ts";
import { Choir } from "./choir.ts";
import { POWERS, things, type Thing } from "./things.ts";
import { restore, keep } from "./store.ts";
import { arc, bubble, column, dots, move, paint, signs, wrap, type Menu } from "./menus.ts";
import { W, H, clockOf, enter, memo, room as board, type Box, type Ctx, type KeyId, type Style, type View } from "../styles/kit.ts";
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
let mine: Track[] | null = null, act: Act | null = null, tip = { text: "", until: 0 }, ahead = 0;
// On a win the picture is kept and the camera flies into the door on it.
let snap: HTMLCanvasElement | null = null, fly = 0, next: Act | null = null; const FLY = 24, FADE = 12;

function guideOf(r: Room) { let g = guides.get(r); if (!g) guides.set(r, (g = new Guide(r))); return g; }
const mix = () => ({ sound: save.sound ? 0.65 : 0, music: save.music ? 0.5 : 0 });
const learned = (r: Room): [string, string, KeyId][] => {
  const used = new Set<string>(); for (const t of r.takes) for (let i = 0; i < (t.end ?? LIMIT); i++) for (const [k, v] of Object.entries(t.at(i))) if (v) used.add(k);
  const all: [string, string, KeyId][] = [["Shift", "Dash", "dash"], ["Q", "Flip", "flip"], ["W", "Swing", "swing"], ["F", "Shelf", "build"], ["V", "Leap", "vault"], ["S", "Stop blue", "twin"]];
  const n = rooms.indexOf(r);
  return [["A D", "Roll", "dir"], ["Space", "Jump", "jump"], ...all.filter(([, , id]) => used.has(id)), ...(r.takes.length > 1 ? [["E", "Save echo", "save"]] as [string, string, KeyId][] : []), ...(n > 0 ? [["Z", "Rewind", "rewind"]] as [string, string, KeyId][] : []), ["R", "Restart", "restart"], ["H", "Help", "help"], ["Esc", "Menu", "menu"]];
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
function reset() { marks = []; hold = 0; started = false; parked = room.parked; line = 0; lines = [0]; last = { dir: 0 }; dead = -1; why = ""; ahead = 0; swing.reset(); }
/** R plays this run again and keeps the echoes. A second R, before anything has moved, clears the echoes too. */
const fresh = "This run starts again. R once more clears your echoes too.";
function restart() {
  if (loop.state === "won") return; if (watching) endShow(); const all = note === fresh && !loop.tick && !started; saving = false; rewinding = false; held.clear(); taps.clear(); tip.until = 0;
  audio.rewind(); if (all) { use([]); note = "The whole room starts again."; return; }
  note = loop.tracks.length ? fresh : ""; loop.retry(); reset();
}
function use(tracks: Track[]) {
  loop.tracks = tracks.slice(); loop.reset();
  const next = guide.stage(loop.tracks); if (next !== stage) { missed = 0; if (help < 2 && room.help < 2) shown = false; }
  stage = next; reset();
}
function go(n: number, quiet = false) {
  place = n; room = rooms[n]; guide = guideOf(room); loop = new Loop(room.level); mine = null; watching = false; act = null; fly = 0; snap = null; tip.until = 0; note = ""; stage = 0; missed = 0;
  help = room.help; shown = help === 2; enter(room.level, false, learned(room)); use([]); save.at = n; keep(save); held.clear(); taps.clear();
  const c = chapters[room.chapter]; menu = null;
  if (!quiet && c.rooms[0][0] === room.name) {
    const rows = wrap(c.about, 25, 860), y = 330;
    menu = { id: "chapter", card: [460, y, 1000, 300 + rows.length * 44], pick: 0, back: shut,
      words: [{ text: room.chapter < 8 ? "Chapter " + (room.chapter + 1) : "The last room", x: W / 2, y: y + 62, size: 22, align: 0.5 }, { text: c.name, x: W / 2, y: y + 138, size: 50, align: 0.5 }, ...rows.map((text, i) => ({ text, x: W / 2, y: y + 200 + i * 44, size: 25, align: 0.5 }))],
      items: [{ text: "Start", act: () => { shut(); meet(news(), true); }, box: [W / 2 - 130, y + 200 + rows.length * 44, 260, 62] }] };
  } else if (!quiet) meet(news(), true);
}
/** Moves the player has met in this or an earlier room, but that do nothing here. */
const blocked = () => { const known = new Set(rooms.slice(0, place).flatMap((r) => Object.keys(r.level.only ?? {}))); return powers.filter(([k]) => known.has(k) && !supports(room.level, k)).map(([, key]) => key).concat(place > 1 && !lent() ? ["E"] : []); };
const news = () => (place === rooms.length - 1 ? [] : things(room.level, blocked()).filter((t) => !save.met.includes(t.key)));
let told: Thing | null = null;
/** Explains things one by one. The rest of the room goes dark and the thing itself is ringed. */
function meet(list: Thing[], first = false, then: () => void = () => {}) {
  told = null; if (!list.length) return then();
  const [t, ...rest] = list, next = () => { if (!save.met.includes(t.key)) { save.met.push(t.key); keep(save); } told = null; shut(); meet(rest, first, then); };
  if (t.key === "star") return meetStar(next);
  told = t; const top = t.at.some((p) => (p.y + p.r) * board.z > 860) ? 120 : 880, rows = wrap(t.text, 26, 960);
  menu = { id: "meet", card: [310, top, 1300, 172], pick: 0, back: () => { for (const q of list) if (!save.met.includes(q.key)) save.met.push(q.key); keep(save); told = null; shut(); then(); },
    words: [{ text: t.title, x: 360, y: top + 60, size: 36 }, ...rows.map((text, i) => ({ text, x: 360, y: top + 108 + i * 38, size: 25 }))], items: [{ text: rest.length ? "Next" : "Got it", act: next, box: [1370, top + 54, 200, 62] }] };
}
const starWords = () => [{ text: "The star", x: 360, y: 940, size: 36 }, ...wrap(act!.hint, 26, 960).map((text, i) => ({ text, x: 360, y: 990 + i * 38, size: 25 }))];
/** The star's rule is acted out close up. */
function meetStar(then: () => void = () => {}) {
  act = starLesson(); enter(act.level, false, []); const back = () => { act = null; enter(room.level, false, learned(room)); shut(); then(); };
  menu = { id: "star", card: [310, 880, 1300, 172], pick: 0, back, words: starWords(), items: [{ text: "Got it", act: back, box: [1370, 934, 200, 62] }] };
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
  if (auto && !good) { note = unmet() || "Time is up. The clock turns back."; missed++; loop.retry(); return reset(); }
  if (!good && room.help === 2) { note = "That run did not finish the step, so it was not kept."; missed++; loop.retry(); return reset(); }
  if (tracks.length > lent()) { note = spent; loop.retry(); return reset(); }
  note = good || stage >= room.takes.length - 1 ? "" : "Saved, but the step is not done. Backspace drops that echo."; if (!good) missed++;
  audio.tone(74, 0, 0.5, 0.08); audio.tone(81, 0.09, 0.6, 0.07); use(tracks);
}
/** In a room with blue in it, says which ball was not at its door when the time ran out. */
function unmet() {
  const T = room.level.twin, f = loop.hero, b = f.twin ?? loop.path[loop.tick]?.twin; if (!T || !b || stage < room.takes.length - 1) return "";
  const near = (p: { x: number; y: number }, g: { x: number; y: number }) => Math.abs(p.x - g.x) <= 38 && Math.abs(p.y + R - g.y) < 24, red = near(f, room.level.goal), blue = near(b, T.goal);
  return red && !blue ? "Red is home but blue is not. Press S when blue is at the blue door." : blue && !red ? "Blue is home but red is not. Both must be at their doors before time is up." : "Time is up. Blue goes to the blue door, red to the red door.";
}
/** Blue stopped in the wrong place, or it rolled too far. */
function stray() {
  const T = room.level.twin, b = loop.path[loop.tick]?.twin; if (!T || !b || room.help < 2 || room.takes.length > 1 || !started) return "";
  const over = (b.x - T.goal.x) * (Math.sign(T.goal.x - T.spawn.x) || 1); return over > 46 ? "Blue rolled past its door. Hold Z to go back." : parked && over < -38 ? "Blue stopped too early. Press S again to let it roll." : "";
}
const lent = () => room.level.echoes ?? MAX, spent = "No echoes left. Backspace takes the last one back.";
const powers = POWERS;
const uses = (k: Skill) => (room.level.only?.[k] ?? 0) - (loop.hero.used[k] ?? 0);
const warn = (text: string) => { tip = { text, until: time + 2.6 }; audio.tone(45, 0, 0.16, 0.08, "triangle", -3); };
/** Says why a key did nothing: the room does not have that move, or it is used up. */
function refuse(k: Skill) { const name = powers.find((p) => p[0] === k)![2]; if (!supports(room.level, k)) warn(name + " does not work in this room. The top row shows what does."); else if (k !== "swing" && uses(k) <= 0) warn(name + " is used up in this run. R starts the run again."); }
function control(): Control {
  const dir = (held.has("KeyD") || held.has("ArrowRight") ? 1 : 0) - (held.has("KeyA") || held.has("ArrowLeft") ? 1 : 0);
  const c: Control = { dir, jump: taps.has("Space") || taps.has("ArrowUp") };
  const tap = taps.has("KeyW") || taps.has("MouseLeft");
  for (const [code, skill] of skillKeys) if (taps.has(code) && skill !== "swing") c[skill as Skill] = true;
  if (taps.has("KeyS")) parked = !parked;
  c.twin = parked;
  c.swing = swing.input(loop, tap, held.has("KeyW") || held.has("MouseLeft"), !!c.jump);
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
  if (fly > 0) { fly++; if (fly > FLY) { fly = 0; act = next; next = null; enter(act!.level, false, []); } return; }
  if (act) { for (const [cue, i] of act.step()) audio.cue(cue, i); if (menu?.id === "star") menu.words = starWords(); else if (act.done && !menu) result(); return; }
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
  const way = guide.path(stage).line; if (shown) { let best = 90; const from = ahead; for (let i = from; i < Math.min(way.length, from + 40); i++) { const d = Math.hypot(way[i].x - loop.hero.x, way[i].y - loop.hero.y); if (d <= best) { best = d; ahead = i; } } }
  while (room.lines[stage][line][1]?.(loop, watching ? !!last.twin : parked)) line++; lines[loop.tick] = line;
  for (const m of marks) m.age++;
  for (const e of loop.events) { audio.pulse(e, e.kind === "trip" && room.level.sensors[e.id!]?.kind === "bell"); if (e.kind !== "tick") marks.unshift({ kind: e.kind, id: e.id, x: e.at.x, y: e.at.y, age: 0 }); }
  // Rolling over a machine with no power gets an answer: it rattles, its lights blink and the caption says why.
  const h = loop.hero, cold = h.ground < 0 ? -1 : room.level.machines.findIndex((m) => m.kind !== "wind" && !loop.net.powered(m.power) && Math.abs(h.x - m.x) < 34 && Math.abs(h.y + R - m.y) < 6);
  if (cold >= 0 && cold !== dead) { const m = room.level.machines[cold]; marks.unshift({ kind: "dead", id: m.power, x: m.x, y: m.y, age: 0 }); }
  dead = cold; marks = marks.filter((m) => m.age < 400).slice(0, 60);
  if (now() === "lost") why = h.dead || loop.twin?.dead ? "The red spikes got you." : loop.twin && loop.twin.y > (room.level.size?.h ?? 720) ? "Blue fell." : "You fell.";
  if (now() !== "rolling") hold = now() === "won" ? 7 : 55;
}
function after() {
  if (watching) return endShow();
  if (loop.state === "won") return won();
  if (loop.state === "end") { const own = saving; saving = false; return saveRun(!own); }
  missed++; loop.retry(); reset();
}
let saving = false;
/** Every room ends with a joke of its own. */
let film: { k: number; ending?: string } | null = null; function ending() { return film?.ending ?? pick(place, loop.tracks.length); }
function won() {
  const n = loop.tracks.length, best = save.done[room.name];
  save.done[room.name] = Math.min(best ?? 99, n); save.at = Math.min(rooms.length - 1, place + 1); keep(save);
  note = "";
  // Keep this frame, find the door in it and fly there. The next scene starts exactly where the camera stops. With two doors the picture parts and each half finds its own.
  snap = document.createElement("canvas"); snap.width = canvas.width; snap.height = canvas.height; snap.getContext("2d")!.drawImage(canvas, 0, 0); next = homecoming(loop, ending()); fly = 1; audio.brush(700, 0.5, 0.3);
}
function result() {
  const n = loop.tracks.length, end = place === rooms.length - 1;
  const next = () => (end ? finish() : go(place + 1));
  menu = { id: "won", card: [430, 878, 1060, 168], pick: 0, back: next, words: [{ text: quips[place], x: W / 2, y: 932, size: 30, align: 0.5 }, { text: (n ? "Solved with " + n + (n > 1 ? " echoes" : " echo") : "Solved") + (n < lent() ? ". Nice trick!" : ""), x: 480, y: 1008, size: 26 }],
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
  if (board.level !== field) enter(field, true, []); act = null; fly = 0; watching = false; mine = null; screen = title;
  const begun = save.at > 0 || Object.keys(save.done).length > 0;
  show(looks(column("title", "", [[begun ? "Continue: " + (save.at + 1) + "  " + rooms[save.at].name : "Play", () => { screen = null; go(save.at); }], ["Levels", () => list()], [flag("Sound", save.sound), () => toggle("sound")], [flag("Music", save.music), () => toggle("music")]], undefined, W / 2, 420, 940)));
  menu!.words.push({ text: "Five looks, one game. Switch whenever you like with 1 to 5.", x: W / 2, y: 402, size: 22, align: 0.5 });
  menu!.card[1] = 356; menu!.card[3] += 64;
}
function pause() {
  if (watching) endShow(); started = false; rewinding = false; screen = pause;
  show(looks(column("pause", place + 1 + "  " + room.name, [["Back to the room", resume], ["Restart this room", () => { resume(); go(place, true); }], ["Skip this room", () => { resume(); go(Math.min(rooms.length - 1, place + 1)); }], ["What is in this room?", () => { resume(); meet(things(room.level, blocked())); }], ["Levels", () => list()], [speed < 1 ? "Speed: half" : "Speed: normal", () => { speed = speed < 1 ? 1 : 0.5; pause(); }], [flag("Sound", save.sound), () => toggle("sound")], [flag("Music", save.music), () => toggle("music")], ["Title", () => title()]], resume, W / 2, 130)));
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
  if (n !== wanted) return; style = s; say.textContent = ""; save.look = s.id; keep(save);
  if (menu && (menu.id === "title" || menu.id === "pause")) screen?.();
}
function words() {
  const cold = loop.state === "rolling" && started && marks.find((m) => m.kind === "dead" && m.age < 170), h = loop.hero, g = room.level.goal;
  if (loop.state === "won") return "The door is open.";
  if (tip.until > time) return tip.text;
  if (why) return why + " Your echoes stay. Hold Z to rewind instead.";
  if (loop.state === "end") return saving ? "Saved. The clock turns back." : "Time is up.";
  if (cold && !loop.net.powered(cold.id)) return "This spring is off. " + (room.level.sensors[cold.id!].kind === "plate" ? "A ball on the plate switches it on." : "Touch the cog to switch it on.");
  if (watching) return "Watch. " + room.lines[stage][line][0];
  if (started && !loop.net.open && Math.abs(h.x - g.x) < 80 && Math.abs(h.y + R - g.y) < 60) return "The door is shut. " + missing();
  const half = started && room.level.sensors.map((q, i) => ({ q, i })).filter(({ q, i }) => q.kind === "star" && !loop.net.active[i]).map(({ q }) => { const on = loop.actors.filter((f) => f.ground >= 0 && Math.abs(f.x - q.x) <= 68), low = on.some((f) => !f.flipped && f.y > q.y), high = on.some((f) => f.flipped && f.y < q.y); return Math.abs(h.x - q.x) < 90 && low !== high ? (low ? "Half lit. The star also needs a ball on the ceiling above it." : "Half lit. The star also needs a ball on the floor below it.") : ""; }).find(Boolean);
  if (half && !(help > 0 && loop.net.seen.some((n) => n === loop.tick))) return half;
  if (loop.hero.rope && help < 2) return "W or Space lets go. The dots show where you would fly.";
  if (!started && loop.tick) return "Paused. Press any key to go on.";
  if (!started && note) return note;
  if (stray()) return stray();
  if (help > 0) return room.lines[stage][line][0];
  return room.goal + (missed > 2 && !started ? " H helps." : "");
}
/** Something in this room hangs in front of the sun or the moon, where two of the looks keep the clock. */
const covered = () => { const L = room.level, z = board.z, near = (x: number, y0: number, y1: number) => Math.abs(x * z - 1465) < 130 && y0 * z < 270 && y1 * z > 60; return [L.goal, ...(L.twin ? [L.twin.goal] : []), ...L.sensors].some((p) => near(p.x, p.y - 110, p.y)) || !!L.blocks?.some((b) => near(b.x, b.top, b.bottom)); };
type Chip = { box: Box; text: string; on: boolean; no?: boolean; tap?: () => void };
let chips: Chip[] = [];
/** The top row: the room, the echoes still to give, every move that works here with how many are left, and crossed out the ones that do not. */
function row(tag: string): Chip[] {
  const out: Chip[] = []; let x = 30; const put = (text: string, on: boolean, size = 21, no = false) => { const w = measure(text, size) + (no ? 34 : 30); out.push({ box: [x, 30, w, 48], text, on, ...(no ? { no } : {}) }); x += w + 8; };
  put(tag, false, 23); x += 12; if (!act) {
    const n = lent() - loop.tracks.length, all = powers.filter(([k]) => supports(room.level, k)), brief = all.length > 3, tell = (k: string, name: string, left: number, one: boolean) => k + (brief ? "" : "  " + name) + "  " + left + (one ? " left" : "");
    if (lent()) put(tell("E", n === 1 ? "echo" : "echoes", n, all.length < 2), n > 0);
    for (const [k, key, name] of all) { const left = Math.max(0, uses(k)); if (k === "twin") put(key + (brief ? "" : "  " + name), true); else put(tell(key, name.toLowerCase(), left, all.length < 2), left > 0); }
    const no = blocked(); if (no.length) x += 14; for (const key of no) put(key, false, 19, true);
  }
  return out;
}
const lookChips = (): Chip[] => styles.map((s, i) => ({ box: [1700 + i * 42, 986, 36, 40], text: String(i + 1), on: s === style, tap: () => void choose(s) }));
/** Knocks and leans the finished picture, which costs next to nothing. It grows a little with each knock, so no edge shows. */
let bent = ""; function lens(cam?: ReturnType<NonNullable<Act["cam"]>>, size = { w: 480, h: 270 }) {
  let now = ""; if (cam) {
    const px = (v: number) => (v / W) * 100, k = Math.max(cam.k, 1 + Math.hypot(cam.x, cam.y) / 200), ox = cam.at.x / size.w, oy = cam.at.y / size.h, x = px(cam.x), y = (cam.y / H) * 100, cut = (v: number) => Math.max(0, v * 100).toFixed(2) + "%";
    if (k > 1.001) now = `translate(${x.toFixed(3)}%, ${y.toFixed(3)}%) scale(${k.toFixed(4)})|${(ox * 100).toFixed(2)}% ${(oy * 100).toFixed(2)}%|inset(${cut(oy * (1 - 1 / k) - y / 100 / k)} ${cut((1 - ox) * (1 - 1 / k) + x / 100 / k)} ${cut((1 - oy) * (1 - 1 / k) + y / 100 / k)} ${cut(ox * (1 - 1 / k) - x / 100 / k)})`;
  }
  if (now === bent) return; bent = now; [canvas.style.transform, canvas.style.transformOrigin, canvas.style.clipPath] = now ? now.split("|") : ["", "", ""];
}
/** The last frame of the room, swollen until its doors stand where the doors of the closing scene are. */
function dive(to: Act, z: number, u: number) {
  const goal = W / to.level.size!.w; to.doors!.forEach((d, i, all) => {
    const k = 1 + (goal / z - 1) * u, x = d.from.x * z, y = d.from.y * z, cut = (to.part ?? 0) * goal; ctx.save(); if (all.length > 1) { ctx.beginPath(); ctx.rect(0, i ? cut : 0, W, i ? H - cut : cut); ctx.clip(); }
    ctx.translate(x + (d.to.x * goal - x) * u, y + (d.to.y * goal - y) * u); ctx.scale(k, k); ctx.translate(-x, -y); const s = snap!, e = s.width - 2; ctx.drawImage(s, 0, 0, 2, s.height, -W, 0, W + 1, H); ctx.drawImage(s, e, 0, 2, s.height, W - 1, 0, W, H); ctx.drawImage(s, 0, 0, W, H); ctx.restore(); // Beyond the edge the room simply goes on.
  });
}
function draw(s: Style) {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  if (snap && fly) return dive(next!, board.z, (fly / FLY) ** 2);
  const on = board.level === field ? home : act?.loop ?? loop, f = on.path[on.tick], scene = !!act, quiet = scene || (!!menu && menu.id !== "chapter"), tag = place + 1 + "  " + room.name + (covered() && ["linocut", "ski-poster"].includes(s.id) ? "   " + (Math.max(0, on.limit - on.tick) / 60).toFixed(1) : "");
  const live = !menu && !scene && board.level !== field, path = live && shown && loop.state === "rolling" ? guide.path(stage) : null, rope = live && loop.hero.rope ? flight(loop, last.dir) : null;
  lens(act?.cam?.(), act?.level.size);
  s.draw(ctx, { loop: on, tick: on.tick, clock: Math.min(LIMIT, clockOf(on, on.tick)), time, hero: f, echoes: on.tracks.map((t) => t[Math.min(on.tick, t.length - 1)]), caption: words(), keys: { ...last, twin: watching ? last.twin : parked, ...({ help: shown, rewind: rewinding } as object) }, saved: loop.state === "end" && saving, watching, take: stage, marks: act ? act.marks : marks, menu: quiet, close: scene,
    under(c) { if (act) act.under(c, s.ui, time); if (path) dots(c, s.ui, path, ahead + 6); if (rope) arc(c, s.ui, rope.line, rope.lands); } });
  if (act?.doors && !act.done && !menu && !film && act.loop.tick > 60) { const hint = "Keys 1 to 5 change the look. Any other key skips.", long = measure(hint, 17) + 40; memo(ctx, "skip", s.id, [1880 - long, 1016, long + 30, 52], (c) => { s.ui.key(c, [1896 - long, 1026, long, 32], false); s.ui.text(c, hint, 1896 - long / 2, 1049, 17, 0.5, "key"); }); }
  if (act?.over) { ctx.save(); ctx.scale(board.z, board.z); act.over(ctx, s.ui); ctx.restore(); }
  if (snap && act?.doors) { if (act.loop.tick < FADE) { ctx.save(); ctx.globalAlpha = 1 - act.loop.tick / FADE; dive(act, W / (room.level.size?.w ?? 1280), 1); ctx.restore(); } else snap = null; }
  if (live) {
    ctx.save(); ctx.scale(board.z, board.z); if (path) signs(ctx, s.ui, s.id + place + "." + stage, path);
    const ring = supports(room.level, "swing") && uses("swing") > 0 && loop.state === "rolling" ? inReach(loop) : undefined; if (ring) bubble(ctx, s.ui, s.id, "W", ring.x, ring.y - 50); ctx.restore();
  }
  chips = []; if (board.level !== field && (!quiet || menu?.id === "meet")) { chips = [...row(tag), ...lookChips()]; paintChips(ctx, s, chips); }
  if (told && menu?.id === "meet") spotlight(ctx, s.ui, told);
  if (menu) paint(ctx, s.ui, { ...menu, id: s.id + menu.id });
}
const paintChips = (c: Ctx, s: Style, all: Chip[]) => { for (const [name, list, box] of [["top", all.filter((q) => !q.tap), [10, 10, 1300, 100]], ["looks", all.filter((q) => q.tap), [1640, 966, 280, 80]]] as [string, Chip[], Box][]) memo(c, "chips-" + name, s.id + JSON.stringify(list.map((q) => [q.text, q.on, q.box[0]])), box, (c) => { if (name === "looks") { s.ui.key(c, [1652, 986, 42, 40], false); swatch(c, 1673, 1006); } for (const { box: [x, y, w, h], text, on, no } of list) {
    c.save(); if (no) c.globalAlpha = 0.75; s.ui.key(c, [x, y, w, h], on); s.ui.text(c, text, x + w / 2, y + h / 2 + 10, no ? 19 : name === "top" ? 21 : 20, 0.5, on ? "lit" : "key"); c.restore();
    if (no) { c.lineCap = "round"; const bx = x + w - 5, by = y + h - 5; c.fillStyle = "#c4303a"; c.strokeStyle = "#fffaf0"; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, 12, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(bx - 4.5, by - 4.5); c.lineTo(bx + 4.5, by + 4.5); c.moveTo(bx + 4.5, by - 4.5); c.lineTo(bx - 4.5, by + 4.5); c.stroke(); }
  } }); };
/** Darkens the room and leaves holes where the thing is, each with a ring and an arrow that bobs above it. */
function spotlight(c: Ctx, ui: Style["ui"], t: Thing) {
  const chip = t.chip && chips.find((q) => !q.tap && (q.text === t.chip || q.text.startsWith(t.chip + "  "))), z = board.z, holes: { x: number; y: number; r: number; w?: number }[] = chip ? [{ x: chip.box[0] + chip.box[2] / 2, y: chip.box[1] + chip.box[3] / 2, r: 38, w: chip.box[2] / 2 + 14 }] : t.at.map((p) => ({ x: p.x * z, y: p.y * z, r: p.r * z }));
  const shape = (p: (typeof holes)[number], more = 0) => { if (p.w) c.roundRect(p.x - p.w - more, p.y - p.r - more, (p.w + more) * 2, (p.r + more) * 2, 30); else { c.moveTo(p.x + p.r + more, p.y); c.arc(p.x, p.y, p.r + more, 0, Math.PI * 2); } };
  c.save(); c.fillStyle = "rgba(10,14,32,.5)"; c.beginPath(); c.rect(0, 0, W, H); for (const p of holes) shape(p); c.fill("evenodd");
  const beat = Math.sin(time * 5) * 4; for (const p of holes) {
    const up = p.y - p.r > 150 ? -1 : 1, y = p.y + up * (p.r + 26 + beat); c.lineJoin = "round";
    for (const [color, wide] of [["#1b2036", 11], [ui.dot, 6]] as const) { c.strokeStyle = color; c.lineWidth = wide; c.beginPath(); shape(p, 4); c.stroke(); }
    c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x - 17, y + up * 24); c.lineTo(p.x + 17, y + up * 24); c.closePath(); c.strokeStyle = "#1b2036"; c.lineWidth = 8; c.stroke(); c.fillStyle = ui.dot; c.fill();
  }
  c.restore();
}
/** A little brush: these buttons change the look. */
function swatch(c: Ctx, x: number, y: number) { c.save(); c.translate(x, y); c.rotate(0.7); c.fillStyle = "#23304f"; c.fillRect(-2.6, -15, 5.2, 14); c.fillStyle = "#c9a23e"; c.fillRect(-4.4, -2, 8.8, 5); c.fillStyle = "#c4303a"; c.beginPath(); c.moveTo(-4.4, 3); c.lineTo(4.4, 3); c.quadraticCurveTo(4, 11, 0, 15); c.quadraticCurveTo(-4, 11, -4.4, 3); c.fill(); c.restore(); }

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
  // By the key itself, not by what it types: with Shift held a 1 is a "!".
  const n = Number(/^(?:Digit|Numpad)([1-5])$/.exec(e.code)?.[1]); if (n) return void choose(styles[n - 1]);
  if (fly) return; if (act && !menu) { if (act.loop.tick > 20) { while (!act.done) act.step(); snap = null; result(); } return; }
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
  if (e.code === "KeyR") return restart();
  if (watching) return endShow();
  if (e.code === "KeyE") { if (loop.state === "rolling" && !hold && lent() && loop.tracks.length >= lent()) return warn(spent); if (loop.state === "rolling" && !hold && room.takes.length > 1) { started = true; saving = true; loop.finish(); hold = 34; } return; }
  if (e.code === "Backspace") { if (!hold) { note = ""; use(loop.tracks.slice(0, -1)); } return; }
  if (e.code === "KeyZ") { if (loop.state !== "won" && loop.tick) { hold = 0; rewinding = true; audio.rewind(); } return; }
  if (hold || !playKeys.has(e.code)) return;
  const power = skillKeys.get(e.code); if (power) refuse(power);
  saving = false; held.add(e.code); taps.add(e.code);
});
addEventListener("keyup", (e) => { held.delete(e.code); if (e.code === "KeyZ") { rewinding = false; started = false; } });
const spot = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(), x = ((e.clientX - b.x) / b.width) * W, y = ((e.clientY - b.y) / b.height) * H; const hit = ({ box: [a, c, w, h] }: { box: Box }) => x >= a && x <= a + w && y >= c && y <= c + h; return menu ? menu.items.findIndex(hit) : chips.findIndex((q) => q.tap && hit(q)); };
canvas.addEventListener("pointermove", (e) => { const i = spot(e); canvas.style.cursor = i >= 0 ? "pointer" : ""; if (menu && i >= 0) menu.pick = i; });
canvas.addEventListener("pointerdown", (e) => {
  audio.unlock(mix()); const i = spot(e); if (menu) { if (i >= 0) { blip(); menu.items[i].act(); } return; }
  if (i >= 0) { blip(); return chips[i].tap!(); } if (fly || act) return;
  if (!watching && !hold && room.level.sockets) { saving = false; held.add("MouseLeft"); taps.add("MouseLeft"); }
});
addEventListener("pointerup", () => held.delete("MouseLeft"));

function frame(now: number) {
  requestAnimationFrame(frame); if (!style || frozen) return;
  const dt = Math.max(0, Math.min(0.1, (now - before) / 1000)); before = now; time += dt; clock += dt * (watching ? 0.75 : speed);
  while (clock >= 1 / HZ) { clock -= 1 / HZ; if (board.level === field) idle(); else step(); }
  audio.update(menu || act ? 0 : Math.abs(loop.hero.vx) * +(loop.hero.ground >= 0), false, document.hidden);
  if (audio.ctx && audio.band && !document.hidden) audio.band.play(audio.ctx.currentTime + 0.16, { echoes: loop.tracks.length, soft: !!menu && menu.id !== "won", rush: started && !menu && !act && !fly && loop.state === "rolling" ? Math.max(0, Math.min(1, 1 - (loop.limit - loop.tick) / 180)) : 0, look: style.id, chapter: room.chapter }); draw(style);
}
// Lets the checks and the still pictures stop on an exact moment.
(window as any).preview = {
  ids: styles.map((s) => s.id), rooms: rooms.map((r) => ({ name: r.name, steps: r.takes.length, chapter: r.chapter })),
  async still(id: string, n: number, k: number, tick: number, o: { path?: boolean; play?: boolean; menu?: string; ending?: string } = {}) {
    frozen = true; await choose(styles.find((s) => s.id === id)!); time = 6;
    if (o.menu === "title") { title(); while (home.tick !== tick) idle(); } else { go(n, o.menu !== "chapter"); if (o.menu?.startsWith("meet")) { menu = null; } screen = null; use(guide.tracks.slice(0, k)); shown = !!o.path; started = true; while (loop.tick < tick && loop.state === "rolling" && loop.tick !== room.takes[k].end) { const c = room.takes[k].at(loop.tick); parked = !!c.twin; last = c; loop.advance(c); while (room.lines[k][line][1]?.(loop, parked)) line++; for (const m of marks) m.age++; for (const e of loop.events) if (e.kind !== "tick") marks.unshift({ kind: e.kind, id: e.id, x: e.at.x, y: e.at.y, age: 0 }); } }
    if (o.menu === "pause") pause(); if (o.menu === "list") list(); const leave = () => { while (loop.state === "rolling") loop.advance(room.takes[k].at(loop.tick)); act = homecoming(loop, o.ending ?? pick(n, k)); enter(act.level, false, []); }; if (o.menu === "won") { leave(); while (!act!.done) act!.step(); result(); }
    film = null; if (o.menu === "film") { while (loop.state === "rolling") loop.advance(room.takes[k].at(loop.tick)); const end = loop.tick; use(guide.tracks.slice(0, k)); started = true; while (loop.tick < end - tick) loop.advance(room.takes[k].at(loop.tick)); shown = false; film = { k, ending: o.ending }; } if (o.menu === "door") { leave(); while (act!.loop.tick < tick) act!.step(); } if (o.menu?.startsWith("meet")) { const all = things(room.level, blocked()), at = all.findIndex((t) => t.key === o.menu!.slice(5)); meet(all.slice(Math.max(0, at))); } if (o.menu === "star") { meetStar(); while (act!.loop.tick < tick) step(); } draw(style); return { state: loop.state, tick: loop.tick, line };
  },
  get act() { return act; }, /** One tick on from a still picture, for filming. */ roll() { if (film && !act && !fly) { if (loop.state === "rolling") { last = room.takes[film.k].at(loop.tick); parked = !!last.twin; loop.advance(last); } else won(); } else step(); time += 1 / HZ; draw(style); return fly > 0 || !act || !act.done; }, audio,
  resume() { frozen = false; before = performance.now(); }, go(n: number, quiet = true) { screen = null; go(n, quiet); }, title() { title(); },
  get state() { return { style: style?.id, ready: ready.size, place, name: room.name, tick: loop.tick, state: loop.state, echoes: loop.tracks.length, stage, line, steps: room.takes.length, started, watching, shown, menu: menu?.id ?? "", told: told?.key ?? "", scene: fly ? "fly" : act ? act.level.name : "", chips: chips.map((q) => q.text + (q.on ? "+" : "")), used: loop.hero.used, rope: !!loop.hero.rope, hold, parked, x: loop.hero.x, y: loop.hero.y, ground: loop.hero.ground, words: words() }; },
};
fit(); title();
void choose(styles.find((s) => "#" + s.id === location.hash) ?? styles.find((s) => s.id === save.look) ?? styles[1]).then(async () => {
  before = performance.now(); requestAnimationFrame(frame);
  // Get the other looks ready one by one, so every later switch is instant.
  for (const s of styles) { await new Promise((r) => setTimeout(r, 60)); await prepare(s); if (s !== style && !frozen) { draw(s); draw(style); } }
});
