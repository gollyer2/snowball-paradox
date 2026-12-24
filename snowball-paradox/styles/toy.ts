// Toy theatre. Birch, milk paint, brass and wadding, modelled and lit in Blender (toy.py), then played as a puppet stage.
import { around, routes, lightBox, W, H, R, path, scene, memo, takes, footing, FULL, FOOT, ALL, room, cliffs, ledges, roofs, spikes, hung, adrift, cloth, goggles, collar, halves, sized, powder, hillside, launchPad, racing, ribbon, layer, put, SCALE, script, type Ctx, type Pt, type Pad, type Style, type Ui, type Scene, type View, type Frame, type Ball, type Box } from "./kit.ts";
import { measure } from "./lettering.ts";
import stageUrl from "./art/toy-stage.webp";
import frontUrl from "./art/toy-front.webp";
import partsUrl from "./art/toy-parts.webp";
import groundUrl from "./art/toy-ground.webp";
let stage: HTMLImageElement, front: HTMLImageElement, parts: HTMLImageElement, sheet: HTMLImageElement;
const image = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
type Cell = [number, number, number, number, number, number]; // x, y, w, h on the sheet, then the pivot
const C: Record<string, Cell> = {
  door: [28, 212, 104, 142, 80, 340], doorOpen: [158, 212, 112, 142, 210, 340], blueDoor: [288, 212, 104, 142, 340, 340], blueDoorOpen: [418, 212, 112, 142, 470, 340],
  bell: [605, 240, 70, 88, 640, 252], cog: [704, 254, 72, 72, 740, 290], cogOn: [794, 254, 72, 72, 830, 290], star: [896, 246, 88, 84, 940, 290], starOn: [996, 246, 88, 84, 1040, 290],
  ring: [1112, 244, 76, 82, 1150, 290], tram: [1504, 232, 222, 76, 1520, 250], pulley: [1768, 252, 44, 46, 1790, 275],
  liftOn: [52, 406, 162, 50, 60, 420], lift: [232, 406, 162, 50, 240, 420], plankA: [414, 408, 33, 38, 420, 420], plankB: [454, 408, 33, 38, 460, 420], shelf: [510, 406, 240, 48, 520, 420], glass: [792, 408, 38, 226, 811, 625], arrow: [1124, 414, 38, 34, 1143, 432],
};
// Pieces on the scenery sheet.
const G: Record<string, Cell> = {
  organ: [930, 700, 150, 60, 1005, 716], bracket: [1096, 704, 28, 58, 1110, 670], clamp: [1140, 700, 34, 78, 1157, 710],
  spike: [1580, 712, 40, 92, 1600, 790], post: [1784, 710, 68, 130, 1800, 830], title: [16, 840, 424, 210, 0, 820],
  push: [23, 720, 114, 62, 80, 760], pushBlue: [163, 720, 114, 62, 220, 760], pushOn: [303, 720, 114, 62, 360, 760],
  lap: [464, 706, 132, 78, 530, 750], lapBlue: [609, 706, 132, 78, 675, 750], lapOn: [754, 706, 132, 78, 820, 750],
  back: [464, 912, 132, 78, 530, 960], backBlue: [609, 912, 132, 78, 675, 960], backOn: [754, 912, 132, 78, 820, 960],
  chest: [931, 932, 108, 76, 985, 940], chestOn: [1066, 932, 138, 78, 1135, 940], lid: [1234, 934, 112, 38, 1290, 950], lidOn: [1364, 934, 112, 38, 1420, 950], coil: [1509, 932, 72, 62, 1545, 987],
  arrow: [1609, 940, 42, 40, 1630, 958], dart: [1676, 946, 28, 26, 1690, 959], bulb: [1738, 942, 24, 32, 1750, 948], bulbOn: [1788, 942, 24, 32, 1800, 948],
};
type Opt = { from?: HTMLImageElement; turn?: number; sx?: number; sy?: number; alpha?: number; lift?: number };
/** Place a part, dropping its shadow on whatever is behind: farther from the backdrop, softer and lower. */
function part(c: Ctx, cell: Cell, x: number, y: number, o: Opt = {}) {
  const from = o.from ?? parts, k = from.naturalWidth / W, [a, b, w, h, px, py] = cell, d = c.getTransform().a, up = o.lift ?? 1; c.save(); c.translate(x, y); if (o.turn) c.rotate(o.turn); c.scale(o.sx ?? 1, o.sy ?? 1); c.globalAlpha = o.alpha ?? 1;
  if (up) { c.shadowColor = "rgba(48,18,24,.5)"; c.shadowBlur = 11 * d * up; c.shadowOffsetX = 9 * d * up; c.shadowOffsetY = 14 * d * up; }
  c.drawImage(from, a * k, b * k, w * k, h * k, a - px, b - py, w, h); c.restore();
}
const prop = (c: Ctx, name: string, x: number, y: number, o: Opt = {}) => part(c, G[name], x, y, { from: sheet, ...o });
/** Cuts a length of scenery to size: left end, a run of middle, right end, joints feathered. */
function run(c: Ctx, top: number, h: number, pivot: number, x: number, y: number, w: number) {
  const k = sheet.naturalWidth / W, cap = Math.min(44, w / 3), L = w + 20, mid = L - cap * 2, n = Math.round(Math.min(60, w / 5));
  const lay = (sx: number, dx: number, len: number, soft: boolean) => {
    if (soft) for (let i = 0; i < n; i++) { c.globalAlpha = (i + 1) / (n + 1); c.drawImage(sheet, (sx + (i - n) * 4) * k, top * k, 4 * k, h * k, dx + (i - n) * 4, y + top - pivot, 4.05, h); } c.globalAlpha = 1;
    c.drawImage(sheet, sx * k, top * k, len * k, h * k, dx, y + top - pivot, len, h);
  };
  lay(cap, x - 10 + cap, mid, false); lay(0, x - 10, cap + 0.5, false); lay(1920 - cap, x - 10 + L - cap, cap, true);
}
function ground(out: Ctx, s: Scene) {
  const c = layer(room.w, room.h, SCALE * 1.5 * room.z), under = (x: number, y: number, w: number) => { const g = c.createLinearGradient(0, y + 26, 0, y + 58); g.addColorStop(0, "rgba(58,20,24,.55)"); g.addColorStop(1, "rgba(58,20,24,0)"); c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(x, y + 26, w, 32); c.restore(); };
  for (const f of ledges) for (const x of f.w < 90 ? [f.x + f.w / 2] : f.w < 300 ? [f.x + 34, f.x + f.w - 34] : [f.x + 40, f.x + f.w / 2, f.x + f.w - 40]) prop(c, "bracket", x, f.y, { lift: 0 });
  for (const f of ledges) { run(c, 88, 48, 82, f.x, f.y, f.w); if (f.ice) run(c, 136, 52, 150, f.x, f.y, f.w); else run(c, 2, 74, 30, f.x, f.y, f.w); }
  for (const f of cliffs) { for (let y = f.y + 392 * Math.floor((room.h - f.y) / 392); y >= f.y; y -= 392) run(c, y > f.y ? 290 : 280, y > f.y ? 392 : 402, 268, f.x, y, f.w); under(f.x - 8, f.y, f.w + 16); if (f.ice) run(c, 136, 52, 150, f.x, f.y, f.w); else run(c, 2, 74, 30, f.x, f.y, f.w); }
  for (const f of roofs) { run(c, 194, 60, 244, f.x, f.y, f.w); for (const x of [f.x + 26, f.x + f.w - 26]) prop(c, "clamp", x, f.y - 46, { lift: 0 }); }
  const d = out.getTransform().a; out.save(); out.shadowColor = "rgba(48,18,24,.5)"; out.shadowBlur = 16 * d; out.shadowOffsetX = 11 * d; out.shadowOffsetY = 18 * d; put(out, c, 0, 0, room.w, room.h); out.restore();
  fixed(out, s);
}
/** Everything screwed down: painted once with the scenery. */
function fixed(c: Ctx, s: Scene) {
  for (const b of s.bells) prop(c, "post", b.x, b.y, { lift: 0.5 });
  for (const w of s.winds) prop(c, "organ", w.x, w.y - 8, { lift: 0.4 });
  // The speed strip is a brass-edged tray let into the scenery: both ends as they are, the middle cut to length.
  for (const b of s.belts) for (const [sx, x, w, l] of [[496, b.x - 4, 44, 44], [540, b.x + 40, 140, b.w - 80], [680, b.x + b.w - 40, 44, 44]]) part(c, [sx, 1024, w, 38, sx, 1030], x, b.y, { from: sheet, sx: l / w, lift: 0 });
  // Turned red cones with ivory points. In the air they are pegged round a post.
  for (const b of s.thorns) if (!b.sway) cones(c, b);
}
function cones(c: Ctx, b: Scene["thorns"][number]) {
  c.save(); if (hung(b)) { c.translate(0, b.top + b.bottom); c.scale(1, -1); }
  for (const q of spikes(b)) {
    if (q.length === 3) { const p = hung(b) ? q.map(([x, y]) => [x, b.top + b.bottom - y] as Pt) : q; prop(c, "spike", (p[0][0] + p[2][0]) / 2, b.bottom, { sx: 0.95, sy: (b.bottom - p[1][1]) / 72, turn: (p[1][0] - (p[0][0] + p[2][0]) / 2) * 0.02, lift: 0.4 }); continue; }
    const n = Math.max(2, Math.round((b.bottom - b.top - 44) / 30)), step = (b.bottom - b.top - 44) / n; thread(c, [[b.x, b.top + 20], [b.x, b.bottom - 20]], "#8c1a20", 13);
    for (let i = 0; i < n; i++) for (const q of [-1, 1]) prop(c, "spike", b.x + q * 4, b.top + 22 + step * (i + (q > 0 ? 0.35 : 0.65)), { turn: (q * Math.PI) / 2, sx: 0.8, sy: 0.32, lift: 0.4 });
    prop(c, "spike", b.x, b.top + 24, { sy: 0.42, lift: 0.4 }); prop(c, "spike", b.x, b.bottom - 24, { turn: Math.PI, sy: 0.42, lift: 0.4 });
  }
  c.restore();
}
/** A strip of red felt for a scarf, and goggles with a brass rim and amber glass. */
function dressed(c: Ctx, f: Ball, color: string, plain: boolean, paint: () => void) {
  const d = c.getTransform().a, cast = () => { c.shadowColor = "rgba(48,18,24,.45)"; c.shadowBlur = 6 * d; c.shadowOffsetX = 5 * d; c.shadowOffsetY = 8 * d; };
  if (!f.snug) for (const t of f.tails ?? []) { const p = cloth(t, 8); c.save(); cast(); c.fillStyle = color; path(c, p); c.fill(); c.restore(); c.save(); path(c, p); c.clip(); c.lineJoin = "round"; c.strokeStyle = "rgba(40,10,16,.35)"; c.lineWidth = 5; path(c, p.map(([x, y]) => [x - 1, y - 2] as Pt)); c.stroke(); c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 2; path(c, t.map(([x, y]) => [x, y - 2] as Pt), false); c.stroke(); c.restore(); }
  paint(); c.save(); c.translate(f.x, f.y); c.save(); c.beginPath(); c.arc(0, 0, R + 1, 0, 7); c.clip(); for (const [w, col, dy] of [[10, "rgba(40,10,16,.45)", 2], [8, color, 0], [2, "rgba(255,255,255,.45)", -2]] as const) { c.strokeStyle = col; c.lineWidth = w; path(c, collar(f, dy), false); c.stroke(); } c.restore();
  if (plain) { const g = goggles(f), paintIn = (p: Pt[], col: string | CanvasGradient) => { c.fillStyle = col; path(c, p); c.fill(); }, rim = c.createLinearGradient(0, -16, 0, 6), glass = c.createLinearGradient(0, -14, 0, 4); rim.addColorStop(0, "#fff0b8"); rim.addColorStop(0.4, "#d3a03e"); rim.addColorStop(1, "#7c5316"); glass.addColorStop(0, "#5a1a10"); glass.addColorStop(0.5, "#d8621f"); glass.addColorStop(1, "#ffd070"); paintIn(g.strap, "#4a2a1c"); c.save(); c.shadowColor = "rgba(48,18,24,.5)"; c.shadowBlur = 3 * d; c.shadowOffsetY = 2 * d; paintIn(g.frame, rim); c.restore(); paintIn(g.lens, glass); c.save(); path(c, g.lens); c.clip(); paintIn(g.glint, "rgba(255,255,255,.72)"); c.restore(); }
  c.restore();
}
function thread(c: Ctx, p: Pt[], color: string, w: number, lift = true) { c.save(); const d = c.getTransform().a; c.lineCap = c.lineJoin = "round"; if (lift) c.shadowColor = "rgba(48,18,24,.45)"; c.shadowBlur = 6 * d; c.shadowOffsetX = 7 * d; c.shadowOffsetY = 11 * d; c.strokeStyle = color; c.lineWidth = w; path(c, p, false); c.stroke(); c.shadowColor = "transparent"; c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = w * 0.3; c.translate(-w * 0.15, -w * 0.2); path(c, p, false); c.stroke(); c.restore(); }
const TAU = Math.PI * 2, turn24 = (a: number) => ((Math.round((a / TAU) * 24) % 24) + 24) % 24;
function ball(c: Ctx, f: Frame, row: number, col: number, n: number, alpha = 1) {
  if (f.ground >= 0) { c.save(); c.translate(f.x + 7, f.y + (f.flipped ? -R + 3 : R + 1)); c.scale(1, 0.28); const g = c.createRadialGradient(0, 0, 5, 0, 0, 24); g.addColorStop(0, "rgba(40,16,24,.5)"); g.addColorStop(1, "rgba(40,16,24,0)"); c.fillStyle = g; c.fillRect(-24, -24, 48, 48); c.restore(); }
  const x = 40 + col * 78, y = [40, 100, 170][row]; part(c, [x - 23, y - 23, 46, 46, x, y], f.x, f.y, { alpha, lift: 0.85 });
  if (n) { c.fillStyle = ENAMEL[(n - 1) % 5]; c.beginPath(); c.arc(f.x, f.y + 1, 9.5, 0, 7); c.fill(); script(c, String(n), f.x + 0.8, f.y + 8, 15, 4, "rgba(60,20,20,.45)", 0.5); script(c, String(n), f.x, f.y + 7, 15, 3.4, "#fbf4e4", 0.5); }
}
const ENAMEL = ["#c9584a", "#d9a23c", "#6f9a72", "#8b6aa0", "#e07f35"];
const lane = (name: string, q: { lane?: number; on: boolean }) => name + (q.on ? "On" : q.lane === 2 ? "Blue" : "");
/** Lamplight falling on whatever is behind it. */
function shine(c: Ctx, x: number, y: number, r: number, a: number) { c.save(); c.globalCompositeOperation = "screen"; const g = c.createRadialGradient(x, y, r * 0.06, x, y, r); g.addColorStop(0, `rgba(255,190,84,${a})`); g.addColorStop(1, "rgba(255,160,50,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
/** Enamel beads turning in a ring show where a ball belongs. They flash when a dead machine needs one there. */
function wanted(c: Ctx, x: number, y: number, blue: boolean, time: number, call: number) {
  const hot = call < 84 && Math.floor(call / 14) % 2 === 0, z = hot ? 4.8 : 3.9; for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + time * 0.35, u = x + Math.cos(a) * 22, w = y + Math.sin(a) * 22; for (const [dx, dy, r, col] of [[3, 4.4, z, "rgba(50,18,28,.4)"], [0, 0, z, hot ? "#f3a41c" : blue ? "#2f6ea8" : "#b9281f"], [-0.5, -0.6, z * 0.74, hot ? "#ffcb5c" : blue ? "#5b9bd2" : "#e04a3c"], [-z * 0.34, -z * 0.4, z * 0.3, "rgba(255,250,240,.95)"]] as [number, number, number, string][]) { c.fillStyle = col; c.beginPath(); c.arc(u + dx, w + dy, r, 0, 7); c.fill(); } }
}
/** Jack-in-the-box: shut and grey until its plate is held, then its doors stand open on a brass coil that throws the lid up. */
function spring(c: Ctx, m: Pad, time: number) {
  const { top, jolt, arrows } = launchPad(m, time), { x, y } = m; prop(c, m.on ? "chestOn" : "chest", x, y, { lift: 0.35 });
  if (m.on) { shine(c, x, y + 34, 62, 0.4); prop(c, "coil", x, y + 51, { sx: 1.02, sy: (y + 51 - top - 9) / 45, lift: 0.25 }); }
  prop(c, m.on ? "lidOn" : "lid", x, top + jolt, { turn: jolt * 0.006, lift: 0.3 });
  for (const a of arrows) prop(c, "arrow", a.x, a.y, { turn: a.turn, sx: a.k * 1.1, sy: a.k * 1.1, alpha: a.a, lift: 0.6 * a.a });
}
/** Glass bulbs on a brass wire, from a plate to what it switches on. */
function bulbs(c: Ctx, g: Scene["garlands"][number]) {
  thread(c, g.wire, "#b9862f", 2.8); for (const [x, y] of g.hooks) { c.fillStyle = "#e2b45a"; c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); }
  for (const b of g.bulbs) { const lit = g.lit(b.u) > 0.4; prop(c, lit ? "bulbOn" : "bulb", b.x, b.y, { lift: 0.3 }); if (lit) shine(c, b.x, b.y + 11, 26, 0.75); }
}
function engrave(c: Ctx, s: string, x: number, y: number, size: number, w: number, align = 0, ink = "#3a1f16") { script(c, s, x + 0.7, y + 1.1, size, w, "rgba(255,226,186,.4)", align); script(c, s, x, y, size, w, ink, align); }
function tile(c: Ctx, x: number, y: number, w: number, hh: number, on: boolean) { const d = c.getTransform().a; c.save(); c.shadowColor = "rgba(40,14,8,.7)"; c.shadowBlur = 5 * d; c.shadowOffsetX = 1.5 * d; c.shadowOffsetY = 3 * d; const z = c.createLinearGradient(0, y, 0, y + hh); z.addColorStop(0, on ? "#f0bd5a" : "#f8efdd"); z.addColorStop(1, on ? "#c98a2c" : "#dfcfb3"); c.fillStyle = z; c.beginPath(); c.roundRect(x, y, w, hh, 4); c.fill(); c.restore(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 4, y + 1); c.lineTo(x + w - 4, y + 1); c.stroke(); }
function draw(c: Ctx, v: View) {
  // Whatever stands still is lit once and copied. What moves drops its own shadow as it goes.
  const cel = (name: string, key: unknown, box: Box, paint: (c: Ctx) => void, moving = false) => (moving ? paint(c) : memo(c, "toy-" + name, String(key), box, paint));
  const s = scene(v); memo(c, "toy", 0, FULL, (c) => { c.drawImage(stage, 0, 0, W, H); if (room.title) { for (const x of [36, 416]) thread(c, [[x, -20], [x, 208]], "#c99a44", 2.4); prop(c, "title", 0, 0); } });
  for (const b of hillside(v.time, (x) => 841 + Math.sin(x * 0.0061) * 34 + Math.sin(x * 0.0143 + 1) * 14, s.hero)) sized(c, b, () => { const n = ((Math.round((b.spin / TAU) * 12) % 12) + 12) % 12, x = 500 + n * 60; part(c, [x - 23, 837, 46, 46, x, 860], b.x, b.y, { from: sheet, lift: 0.5, alpha: b.dim }); });
  memo(c, "toy-front", 0, [720, 620, 1000, 400], (c) => c.drawImage(front, 0, 0, W, H));
  // Abacus: a bead slides across for every second played.
  const slid = Array.from({ length: 10 }, (_, i) => Math.max(0, Math.min(1, (v.clock / 60 - (i + 1) + 0.25) * 4))), bead = (c: Ctx, i: number, still: boolean) => { const go = slid[i], e = go * go * (3 - 2 * go), home = 1294 + (9 - i) * 23, away = 1858 - i * 23, j = i % 3; if (still === (go > 0 && go < 1)) return; part(c, [560 + j * 60 - 14, 146, 28, 48, 560 + j * 60, 170], home + (away - home) * e, 61, { lift: 0.7 }); };
  cel("beads", slid.map((q) => (q > 0 && q < 1 ? "-" : q)).join(""), [1240, 14, 680, 100], (c) => { for (let i = 0; i < 10; i++) bead(c, i, true); }); for (let i = 0; i < 10; i++) bead(c, i, false);
  const time = (Math.max(0, 600 - v.clock) / 60).toFixed(1); if (!v.menu) script(c, time, 1577 + 1, 138, 34, 6.4, "rgba(60,20,30,.4)", 0.5); if (!v.menu) script(c, time, 1576, 135, 34, 5.4, "#f6ead2", 0.5);
  c.save(); c.scale(room.z, room.z); memo(c, "toy-ground", 0, ALL, (c) => ground(c, s));
  // Enamel pins mark each echo's route.
  if (!v.close) memo(c, "toy-routes", takes(v), routes(v), (c) => {
  v.loop.tracks.forEach((t, i) => { for (let j = 5, last = t[0]; j < t.length - 1; j++) { const a = t[j]; if (Math.hypot(a.x - last.x, a.y - last.y) < 25) continue; last = a; c.fillStyle = "rgba(50,18,28,.35)"; c.beginPath(); c.arc(a.x + 2, a.y + 3, 3.2, 0, 7); c.fill(); c.fillStyle = ENAMEL[i % 5]; c.beginPath(); c.arc(a.x, a.y, 3, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.65)"; c.beginPath(); c.arc(a.x - 0.9, a.y - 1, 1, 0, 7); c.fill(); } });
  });
  // Windmills spin over the organ pipes and lift silk ribbons.
  for (const w of s.winds) {
    for (let i = 0; i < 2; i++) { const f = w.on ? Math.floor(v.time * 26 + i * 3) % 6 : 0, x = 140 + f * 130; part(c, [x - 48, 652, 96, 96, x, 700], w.x - 27 + i * 54, w.y - 42, { sx: 0.68, sy: 0.68, lift: 0.6 }); }
    if (w.on) for (let i = 0; i < 4; i++) { const p: Pt[] = [], o = (v.time * 190 + i * 72) % Math.max(60, w.y - w.top - 120); for (let j = 0; j < 14; j++) p.push([w.x - 46 + i * 32 + Math.sin(j * 0.5 + v.time * 6 + i * 2) * 7, w.y - 72 - o - j * 5]); thread(c, p, "#f6ead2", 3.4); }
  }
  if (s.garlands.length) memo(c, "toy-lights", s.garlands.map((g) => g.key).join(), lightBox(), (c) => { for (const g of s.garlands) bulbs(c, g); });
  // Darts run along the tray and silk threads run above it.
  for (const b of s.belts) {
    c.save(); path(c, ribbon(b, 26, 3.4)); c.clip(); for (const m of racing(b, v.time, 27)) if (m.a > 0.1) prop(c, "dart", m.x, b.y + 13, { sx: 0.24 + 0.72 * m.a, sy: 0.24 + 0.72 * m.a, lift: 0.25 }); c.restore();
    for (const [i, m] of racing(b, v.time, 46, 330).entries()) if (m.a > 0.2) { const y = b.y - 11 - ((i * 17) % 26); c.globalAlpha = m.a; thread(c, [[m.x - 18, y], [m.x + 20, y]], "#fbf3e0", 2.6, false); c.globalAlpha = 1; }
  }
  s.springs.forEach((m, i) => cel("spring" + i, "", [m.x - 84, m.y - 40, 176, 136], (c) => spring(c, m, v.time), m.on || m.dead < 44));
  s.trams.forEach((t, i) => { const mid = t.mid - t.x, cy = t.cy - t.y; cel("cable" + i, "", around(t.cable, 34), (c) => thread(c, t.cable, "#c99a44", 3)); c.save(); c.translate(t.x, t.y); cel("car" + i, "", [-34, cy - 24, 280, 140 - cy], (c) => { thread(c, [[16, 4], [mid, cy], [174, 4]], "#efe0c4", 2.6); part(c, C.tram, 0, 0); }); c.restore(); part(c, C.pulley, t.mid, t.cy, { turn: t.x * 0.05, lift: 0.5 }); });
  for (const l of s.lifts) { for (const x of [l.x + 12, l.x + l.w - 12]) thread(c, [[x, l.head], [x, l.y]], "#c99a44", 2.6); part(c, l.on ? C.liftOn : C.lift, l.x, l.y, { sx: l.w / 146 }); }
  if (s.planks.length) cel("planks", s.planks.map((b) => +b.on).join(""), around(s.planks.flatMap((b): Pt[] => [[b.x, b.y], [b.x + b.w, b.y + 24]]), 34), (c) => { for (const b of s.planks) if (b.on) part(c, b.i % 2 ? C.plankB : C.plankA, b.x, b.y, { lift: 0.7, sx: b.w / 20.5 }); else { c.fillStyle = "rgba(60,22,34,.55)"; c.beginPath(); c.arc(b.x + 10, b.y + 7, 3.2, 0, 7); c.fill(); } });
  s.doors.forEach((d, i) => cel("door" + i, d.open, [d.x - 110, d.y - 160, 226, 210], (c) => part(c, d.blue ? (d.open ? C.blueDoorOpen : C.blueDoor) : d.open ? C.doorOpen : C.door, d.x, d.y, { lift: 0.7 })));
  for (const d of s.doors) if (d.open) { c.save(); c.globalCompositeOperation = "screen"; const g = c.createRadialGradient(d.x, d.y - 45, 6, d.x, d.y - 45, 130); g.addColorStop(0, "rgba(255,196,96,.5)"); g.addColorStop(1, "rgba(255,170,70,0)"); c.fillStyle = g; c.fillRect(d.x - 130, d.y - 175, 260, 230); c.restore(); }
  for (const [i, p] of s.plates.entries()) { cel("push" + i, p.on, [p.x - 84, p.y - 66, 172, 116], (c) => prop(c, lane("push", p), p.x, p.y, { lift: 0.35 })); if (p.on) shine(c, p.x, p.y - 12, 92, 0.42); else wanted(c, p.x, p.y - 54, p.lane === 2, v.time, p.call); }
  for (const [i, n] of s.nests.entries()) { cel("back" + i, n.on, [n.x - 94, n.y - 74, 192, 130], (c) => prop(c, lane("back", n), n.x, n.y, { lift: 0.35 })); if (n.on) shine(c, n.x, n.y - 18, 84, 0.5); else wanted(c, n.x, n.y - 38, n.lane === 2, v.time, 999); }
  for (const q of s.stars) { thread(c, [[q.x, q.high - 6], [q.x, q.y - 30]], "#c99a44", 1.8); for (let y = q.y + 46; y < q.low - 26; y += 13) { c.fillStyle = q.lowOn ? "#ffcf73" : "#c99a44"; c.beginPath(); c.arc(q.x, y, 2.6, 0, 7); c.fill(); } if (!q.lowOn) wanted(c, q.x, q.low, false, v.time, 999); if (!q.highOn) wanted(c, q.x, q.high, false, v.time, 999); halves(c, q, (lit) => part(c, lit ? C.starOn : C.star, q.x, q.y, { turn: q.on ? Math.sin(v.time * 2) * 0.12 : 0 })); if (q.on) { c.save(); c.globalCompositeOperation = "screen"; const g = c.createRadialGradient(q.x, q.y, 6, q.x, q.y, 90); g.addColorStop(0, "rgba(255,210,110,.45)"); g.addColorStop(1, "rgba(255,190,80,0)"); c.fillStyle = g; c.fillRect(q.x - 90, q.y - 90, 180, 180); c.restore(); } }
  s.cogs.forEach((g, i) => cel("cog" + i, "", [g.x - 66, g.y - 130, 144, 170], (c) => { thread(c, [[g.x, g.y - 60], [g.x, g.y - 4]], "#c99a44", 5); part(c, g.on ? C.cogOn : C.cog, g.x, g.y - 62, { turn: g.on ? v.time * 1.6 : 0.2 }); }, g.on));
  s.bells.forEach((b, i) => cel("bell" + i, "", [b.x - 66, b.y - 140, 144, 160], (c) => { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; part(c, C.bell, b.x, b.y - 101, { turn: a }); }, b.age < 90));
  for (const g of s.glass) if (!g.broken) part(c, C.glass, g.x, g.bottom, { alpha: 0.95, sy: (g.bottom - g.top) / 205 }); else for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), q = i % 4, x = g.x - ((i * 37) % 70) * 0.1 * a * 0.45, y = Math.min(g.bottom - 5, g.top + 10 + ((i * 53) % 190) + a * a * 0.12); part(c, [880 + q * 50 - 20, 420, 40, 40, 880 + q * 50, 440], x, y, { turn: i + a * 0.04, sx: 0.8, sy: 0.8, lift: 0.4 }); }
  for (const h of s.halos) { thread(c, [[h.x, h.head], [h.x, h.y - 24]], "#c99a44", 4.4); if (h.pinned) part(c, C.ring, h.x, h.y); else for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + (h.near ? v.time : 0), x = h.x + Math.cos(a) * 112, y = h.y + Math.sin(a) * 112; c.fillStyle = "rgba(50,18,28,.4)"; c.beginPath(); c.arc(x + 3, y + 4, 4.6, 0, 7); c.fill(); c.fillStyle = h.near ? "#ffcf73" : "#e2b45a"; c.beginPath(); c.arc(x, y, h.near ? 6 : 4.4, 0, 7); c.fill(); c.fillStyle = "rgba(255,248,220,.85)"; c.beginPath(); c.arc(x - 1.4, y - 1.6, 1.4, 0, 7); c.fill(); } }
  for (const f of s.balls) if (f.rope) thread(c, [[f.rope.x, f.rope.y + 27], [f.x, f.y]], "#efe0c4", 4.4);
  s.shelves.forEach((f, i) => cel("shelf" + i, f.x + " " + f.y, [f.x - 46, f.y - 46, 300, 110], (c) => part(c, C.shelf, f.x, f.y)));
  for (const f of s.balls) if (f.rush > 0.05) for (let i = -1; i < 2; i++) thread(c, [[f.x - f.go * 16, f.y + i * 9], [f.x - f.go * (20 + (58 - Math.abs(i) * 16) * f.rush), f.y + i * 9]], "#fbf3e0", 3.2, false);
  for (const [i, b] of s.thorns.entries()) if (b.sway) { if (b.rail) thread(c, b.rail, "#c99a44", 2.4); adrift(c, b, () => cel("cone" + i, "", around(spikes(b).flat(), 40), (c) => cones(c, b))); }
  v.under?.(c);
  c.fillStyle = "#fbf8f2"; for (const [x, y, z] of powder(v)) { c.beginPath(); c.arc(x, y, z * 1.1, 0, 7); c.fill(); }
  s.blues.forEach((f) => sized(c, f, () => ball(c, f, 2, 5, 0))); s.echoes.forEach((f, i) => sized(c, f, () => dressed(c, f, ENAMEL[i % 5], !!v.close, () => ball(c, f, 2, i % 5, v.close ? 0 : i + 1)))); if (s.twin) { const f = s.twin; sized(c, f, () => dressed(c, f, "#d9a23c", true, () => ball(c, f, 1, turn24(f.spin), 0))); } sized(c, s.hero, () => dressed(c, s.hero, "#c23a30", true, () => ball(c, s.hero, 0, turn24(s.hero.spin), 0)));
  // The near side of each basket goes over the ball lying in it.
  s.nests.forEach((n, i) => cel("lap" + i, n.on, [n.x - 94, n.y - 74, 192, 130], (c) => prop(c, lane("lap", n), n.x, n.y, { lift: 0.35 })));
  if (!v.close) { const u = s.hero.up! < 0 ? -1 : 1; part(c, C.arrow, s.hero.x, s.hero.y - (58 + Math.sin(v.time * 4) * 3) * u, { lift: 0.5, turn: u < 0 ? Math.PI : 0 }); }
  c.restore();
  // Captions and keys are ivory tiles set into the front rail.
  if (!v.menu) memo(c, "toy-foot", footing(v), FOOT, (c) => {
  const cw = measure(v.caption, 23) + 58; tile(c, W / 2 - cw / 2, 984, cw, 42, false); engrave(c, v.caption, W / 2, 1014, 23, 3.7, 0.5);
  let total = 0; const size = 16, cell = room.keys.map(([q, n]) => { const a = measure(q, size) + 22, at = total; total += a + measure(n, size) + 38; return { a, at }; }), x0 = (W - total + 26) / 2; room.keys.forEach(([q, n, id], i) => { const x = x0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id]; tile(c, x, 1044, cell[i].a, 27, on); engrave(c, q, x + cell[i].a / 2, 1065, size, 3, 0.5); script(c, n, x + cell[i].a + 9, 1066, size, 3, "rgba(30,10,4,.6)"); script(c, n, x + cell[i].a + 8, 1065, size, 2.8, "#f8ecd2"); });
  });
}
const ui: Ui = {
  dot: "#ffcf73",
  soft: true,
  snow(c, p) { const d = c.getTransform().a; c.save(); c.shadowColor = "rgba(48,18,24,.4)"; c.shadowBlur = 9 * d; c.shadowOffsetX = 5 * d; c.shadowOffsetY = 8 * d; c.fillStyle = "#fbf6ea"; path(c, p); c.fill(); c.restore(); },
  ray(c, p, a) { const [x, y] = p[0], g = c.createRadialGradient(x, y, 10, x, y, Math.hypot(p[1][0] - x, p[1][1] - y)); c.globalCompositeOperation = "screen"; g.addColorStop(0, `rgba(255,205,110,${0.85 * a})`); g.addColorStop(1, "rgba(255,170,60,0)"); c.fillStyle = g; path(c, p); c.fill(); },
  card(c, [x, y, w, h]) {
    const d = c.getTransform().a, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#7a3340"); g.addColorStop(1, "#5a2230"); c.save(); c.shadowColor = "rgba(30,8,12,.6)"; c.shadowBlur = 26 * d; c.shadowOffsetX = 8 * d; c.shadowOffsetY = 14 * d; c.fillStyle = "#d9b27a"; c.beginPath(); c.roundRect(x - 9, y - 9, w + 18, h + 18, 12); c.fill(); c.restore();
    c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.strokeStyle = "rgba(20,4,8,.5)"; c.lineWidth = 3; c.stroke();
    for (const [a, b] of [[x + 17, y + 17], [x + w - 17, y + 17], [x + 17, y + h - 17], [x + w - 17, y + h - 17]]) { const q = c.createRadialGradient(a - 2, b - 2, 0.5, a, b, 7); q.addColorStop(0, "#fff0b8"); q.addColorStop(0.5, "#d3a03e"); q.addColorStop(1, "#7c5316"); c.fillStyle = q; c.beginPath(); c.arc(a, b, 6, 0, 7); c.fill(); }
  },
  key: (c, [x, y, w, h], on) => tile(c, x, y, w, h, on),
  text(c, s, x, y, size, align, on) { if (on === "card") { script(c, s, x + 1, y + 2, size, size * 0.17, "rgba(20,4,8,.6)", align); script(c, s, x, y, size, size * 0.17, "#f8ecd2", align); } else engrave(c, s, x, y, size, size * 0.17, align); },
};
export const toy: Style = { id: "toy-theatre", name: "Toy theatre", ui, async load() { [stage, front, parts, sheet] = await Promise.all([image(stageUrl), image(frontUrl), image(partsUrl), image(groundUrl)]); }, draw };
