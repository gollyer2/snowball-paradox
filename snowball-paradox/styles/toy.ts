// Toy theatre. Birch, milk paint, brass and wadding, modelled and lit in Blender (toy.py), then played as a puppet stage.
import { W, H, R, path, scene, memo, takes, footing, FULL, FOOT, ALL, room, cliffs, ledges, roofs, spikes, sized, powder, hillside, launchPad, layer, put, SCALE, script, keyList, type Ctx, type Pt, type Style, type Scene, type View, type Frame } from "./kit.ts";
import { measure } from "./lettering.ts";
import stageUrl from "./art/toy-stage.webp";
import partsUrl from "./art/toy-parts.webp";
import groundUrl from "./art/toy-ground.webp";
let stage: HTMLImageElement, parts: HTMLImageElement, sheet: HTMLImageElement;
const image = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
type Cell = [number, number, number, number, number, number]; // x, y, w, h on the sheet, then the pivot
const C: Record<string, Cell> = {
  plateUp: [730, 154, 108, 36, 784, 176], plateDown: [850, 160, 108, 28, 904, 177], nest: [970, 150, 120, 46, 1030, 164], nestOn: [1120, 150, 120, 46, 1180, 164],
  door: [28, 212, 104, 142, 80, 340], doorOpen: [158, 212, 112, 142, 210, 340], blueDoor: [288, 212, 104, 142, 340, 340], blueDoorOpen: [418, 212, 112, 142, 470, 340],
  bell: [605, 240, 70, 88, 640, 252], cog: [704, 254, 72, 72, 740, 290], cogOn: [794, 254, 72, 72, 830, 290], star: [896, 246, 88, 84, 940, 290], starOn: [996, 246, 88, 84, 1040, 290],
  ring: [1112, 244, 76, 82, 1150, 290], coil: [1212, 262, 56, 66, 1240, 322], capOn: [1302, 268, 86, 34, 1345, 280], cap: [1402, 268, 86, 34, 1445, 280], tram: [1504, 232, 222, 76, 1520, 250], pulley: [1768, 252, 44, 46, 1790, 275],
  liftOn: [52, 406, 162, 50, 60, 420], lift: [232, 406, 162, 50, 240, 420], plankA: [414, 408, 33, 38, 420, 420], plankB: [454, 408, 33, 38, 460, 420], shelf: [510, 406, 240, 48, 520, 420], glass: [792, 408, 38, 226, 811, 625], arrow: [1124, 414, 38, 34, 1143, 432],
};
// Pieces on the scenery sheet.
const G: Record<string, Cell> = {
  organ: [930, 700, 150, 60, 1005, 716], bracket: [1096, 704, 28, 58, 1110, 670], clamp: [1140, 700, 34, 78, 1157, 710], well: [1178, 700, 124, 100, 1240, 722], cushionOn: [1322, 712, 116, 42, 1380, 720], cushion: [1442, 712, 116, 42, 1500, 720],
  spike: [1580, 712, 40, 92, 1600, 790], upOn: [1648, 716, 44, 46, 1670, 740], up: [1698, 716, 44, 46, 1720, 740], post: [1784, 710, 68, 130, 1800, 830], title: [16, 840, 424, 210, 0, 820],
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
  for (const m of s.springs) prop(c, "well", m.x, m.y + 2, { lift: 0.4 });
  // Turned red cones with ivory points. In the air they are pegged round a post.
  for (const b of s.thorns) for (const p of spikes(b)) {
    if (p.length === 3) { prop(c, "spike", (p[0][0] + p[2][0]) / 2, b.bottom, { sx: 0.95, sy: (b.bottom - p[1][1]) / 72, turn: (p[1][0] - (p[0][0] + p[2][0]) / 2) * 0.02, lift: 0.4 }); continue; }
    const n = Math.max(2, Math.round((b.bottom - b.top - 44) / 30)), step = (b.bottom - b.top - 44) / n; thread(c, [[b.x, b.top + 20], [b.x, b.bottom - 20]], "#8c1a20", 13);
    for (let i = 0; i < n; i++) for (const q of [-1, 1]) prop(c, "spike", b.x + q * 4, b.top + 22 + step * (i + (q > 0 ? 0.35 : 0.65)), { turn: (q * Math.PI) / 2, sx: 0.8, sy: 0.32, lift: 0.4 });
    prop(c, "spike", b.x, b.top + 24, { sy: 0.42, lift: 0.4 }); prop(c, "spike", b.x, b.bottom - 24, { turn: Math.PI, sy: 0.42, lift: 0.4 });
  }
}
function thread(c: Ctx, p: Pt[], color: string, w: number) { c.save(); const d = c.getTransform().a; c.lineCap = c.lineJoin = "round"; c.shadowColor = "rgba(48,18,24,.45)"; c.shadowBlur = 6 * d; c.shadowOffsetX = 7 * d; c.shadowOffsetY = 11 * d; c.strokeStyle = color; c.lineWidth = w; path(c, p, false); c.stroke(); c.shadowColor = "transparent"; c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = w * 0.3; c.translate(-w * 0.15, -w * 0.2); path(c, p, false); c.stroke(); c.restore(); }
const TAU = Math.PI * 2, turn24 = (a: number) => ((Math.round((a / TAU) * 24) % 24) + 24) % 24;
function ball(c: Ctx, f: Frame, row: number, col: number, n: number, alpha = 1) {
  if (f.ground >= 0) { c.save(); c.translate(f.x + 7, f.y + (f.flipped ? -R + 3 : R + 1)); c.scale(1, 0.28); const g = c.createRadialGradient(0, 0, 5, 0, 0, 24); g.addColorStop(0, "rgba(40,16,24,.5)"); g.addColorStop(1, "rgba(40,16,24,0)"); c.fillStyle = g; c.fillRect(-24, -24, 48, 48); c.restore(); }
  const x = 40 + col * 78, y = [40, 100, 170][row]; part(c, [x - 23, y - 23, 46, 46, x, y], f.x, f.y, { alpha, lift: 0.85 });
  if (n) { c.fillStyle = ENAMEL[(n - 1) % 5]; c.beginPath(); c.arc(f.x, f.y + 1, 9.5, 0, 7); c.fill(); script(c, String(n), f.x + 0.8, f.y + 8, 15, 4, "rgba(60,20,20,.45)", 0.5); script(c, String(n), f.x, f.y + 7, 15, 3.4, "#fbf4e4", 0.5); }
}
const ENAMEL = ["#c9584a", "#d9a23c", "#6f9a72", "#8b6aa0", "#e07f35"];
function engrave(c: Ctx, s: string, x: number, y: number, size: number, w: number, align = 0, ink = "#3a1f16") { script(c, s, x + 0.7, y + 1.1, size, w, "rgba(255,226,186,.4)", align); script(c, s, x, y, size, w, ink, align); }
function draw(c: Ctx, v: View) {
  const s = scene(v); memo(c, "toy", 0, FULL, (c) => { c.drawImage(stage, 0, 0, W, H); if (room.z === 1) { for (const x of [36, 416]) thread(c, [[x, -20], [x, 208]], "#c99a44", 2.4); prop(c, "title", 0, 0); } });
  for (const b of hillside(v.time, (x) => 846 + Math.sin(x * 0.0061) * 34 + Math.sin(x * 0.0143 + 1) * 14)) sized(c, b, () => { const n = ((Math.round((b.spin / TAU) * 12) % 12) + 12) % 12, x = 500 + n * 60; part(c, [x - 23, 837, 46, 46, x, 860], b.x, b.y, { from: sheet, lift: 0.5 }); });
  // Abacus: a bead slides across for every second played.
  for (let i = 0; i < 10; i++) { const go = Math.max(0, Math.min(1, (v.tick / 60 - (i + 1) + 0.25) * 4)), e = go * go * (3 - 2 * go), home = 1294 + (9 - i) * 23, away = 1858 - i * 23, j = i % 3; part(c, [560 + j * 60 - 14, 146, 28, 48, 560 + j * 60, 170], home + (away - home) * e, 61, { lift: 0.7 }); }
  const time = (Math.max(0, 600 - v.tick) / 60).toFixed(1); script(c, time, 1577 + 1, 138, 34, 6.4, "rgba(60,20,30,.4)", 0.5); script(c, time, 1576, 135, 34, 5.4, "#f6ead2", 0.5);
  c.save(); c.scale(room.z, room.z); memo(c, "toy-ground", 0, ALL, (c) => ground(c, s));
  // Enamel pins mark each echo's route.
  memo(c, "toy-routes", takes(v), ALL, (c) => {
  v.loop.tracks.forEach((t, i) => { for (let j = 5, last = t[0]; j < 600; j++) { const a = t[j]; if (Math.hypot(a.x - last.x, a.y - last.y) < 25) continue; last = a; c.fillStyle = "rgba(50,18,28,.35)"; c.beginPath(); c.arc(a.x + 2, a.y + 3, 3.2, 0, 7); c.fill(); c.fillStyle = ENAMEL[i % 5]; c.beginPath(); c.arc(a.x, a.y, 3, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.65)"; c.beginPath(); c.arc(a.x - 0.9, a.y - 1, 1, 0, 7); c.fill(); } });
  });
  // Windmills spin over the organ pipes and lift silk ribbons.
  for (const w of s.winds) {
    for (let i = 0; i < 2; i++) { const f = w.on ? Math.floor(v.time * 26 + i * 3) % 6 : 0, x = 140 + f * 130; part(c, [x - 48, 652, 96, 96, x, 700], w.x - 27 + i * 54, w.y - 42, { sx: 0.68, sy: 0.68, lift: 0.6 }); }
    if (w.on) for (let i = 0; i < 4; i++) { const p: Pt[] = [], o = (v.time * 190 + i * 72) % Math.max(60, w.y - w.top - 120); for (let j = 0; j < 14; j++) p.push([w.x - 46 + i * 32 + Math.sin(j * 0.5 + v.time * 6 + i * 2) * 7, w.y - 72 - o - j * 5]); thread(c, p, "#f6ead2", 3.4); }
  }
  for (const b of s.belts) { const m = Math.max(1, Math.round((b.w - 36) / 32)), sx = b.w / (32 * m + 36); part(c, [0, 704, 14 + 32 * m, 66, 10, 720], b.x, b.y, { from: sheet, lift: 0.3, sx }); part(c, [878, 704, 42, 66, 910, 720], b.x + b.w, b.y, { from: sheet, lift: 0, sx }); for (let i = 0; i < b.w / 14; i++) { const x = b.x + 3 + ((i * 14 + v.time * 82) % (b.w - 8)); c.fillStyle = "rgba(30,12,24,.55)"; c.fillRect(x, b.y - 4, 4, 7); c.fillStyle = "rgba(255,220,180,.4)"; c.fillRect(x + 4, b.y - 4, 1.5, 7); } }
  // Jack-in-the-box: brass coil in an open box, striped cushion on top, paper arrows when it is wound.
  for (const m of s.springs) { const { top, arrows } = launchPad(m, v.time); part(c, C.coil, m.x, m.y + 64, { sx: 1.25, sy: (m.y + 56 - top) / 52, lift: 0.3 }); prop(c, m.on ? "cushionOn" : "cushion", m.x, top - 2, { lift: 0.4 });
    for (const a of arrows) { const x = (a.p[0][0] + a.p[2][0]) / 2, y = (a.p[0][1] + a.p[2][1]) / 2; prop(c, m.on ? "upOn" : "up", x, y, { turn: (m.direction ?? 1) * 0.3, alpha: a.a, lift: 0.6 * a.a }); } }
  for (const t of s.trams) { const { mid, cy } = t; thread(c, t.cable, "#c99a44", 3); thread(c, [[t.x + 16, t.y + 4], [mid, cy], [t.x + 174, t.y + 4]], "#efe0c4", 2.6); part(c, C.pulley, mid, cy, { turn: t.x * 0.05, lift: 0.5 }); part(c, C.tram, t.x, t.y); }
  for (const l of s.lifts) { for (const x of [l.x + 12, l.x + l.w - 12]) thread(c, [[x, l.head], [x, l.y]], "#c99a44", 2.6); part(c, l.on ? C.liftOn : C.lift, l.x, l.y, { sx: l.w / 146 }); }
  for (const b of s.planks) if (b.on) part(c, b.i % 2 ? C.plankB : C.plankA, b.x, b.y, { lift: 0.7, sx: b.w / 20.5 }); else { c.fillStyle = "rgba(60,22,34,.55)"; c.beginPath(); c.arc(b.x + 10, b.y + 7, 3.2, 0, 7); c.fill(); }
  for (const d of s.doors) part(c, d.blue ? (d.open ? C.blueDoorOpen : C.blueDoor) : d.open ? C.doorOpen : C.door, d.x, d.y, { lift: 0.7 });
  for (const d of s.doors) if (d.open) { c.save(); c.globalCompositeOperation = "screen"; const g = c.createRadialGradient(d.x, d.y - 45, 6, d.x, d.y - 45, 130); g.addColorStop(0, "rgba(255,196,96,.5)"); g.addColorStop(1, "rgba(255,170,70,0)"); c.fillStyle = g; c.fillRect(d.x - 130, d.y - 175, 260, 230); c.restore(); }
  for (const p of s.plates) part(c, p.on ? C.plateDown : C.plateUp, p.x, p.y - (p.on ? 5 : 11), { lift: 0.3 });
  for (const q of s.stars) { thread(c, [[q.x, q.y - 108], [q.x, q.y - 30]], "#c99a44", 1.8); part(c, q.on ? C.starOn : C.star, q.x, q.y, { turn: q.on ? Math.sin(v.time * 2) * 0.12 : 0 }); if (q.on) { c.save(); c.globalCompositeOperation = "screen"; const g = c.createRadialGradient(q.x, q.y, 6, q.x, q.y, 90); g.addColorStop(0, "rgba(255,210,110,.45)"); g.addColorStop(1, "rgba(255,190,80,0)"); c.fillStyle = g; c.fillRect(q.x - 90, q.y - 90, 180, 180); c.restore(); } }
  for (const g of s.cogs) { thread(c, [[g.x, g.y - 60], [g.x, g.y - 4]], "#c99a44", 5); part(c, g.on ? C.cogOn : C.cog, g.x, g.y - 62, { turn: g.on ? v.time * 1.6 : 0.2 }); }
  for (const b of s.bells) { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; part(c, C.bell, b.x, b.y - 101, { turn: a }); }
  for (const g of s.glass) if (!g.broken) part(c, C.glass, g.x, g.bottom, { alpha: 0.95, sy: (g.bottom - g.top) / 205 }); else for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), q = i % 4, x = g.x - ((i * 37) % 70) * 0.1 * a * 0.45, y = Math.min(g.bottom - 5, g.top + 10 + ((i * 53) % 190) + a * a * 0.12); part(c, [880 + q * 50 - 20, 420, 40, 40, 880 + q * 50, 440], x, y, { turn: i + a * 0.04, sx: 0.8, sy: 0.8, lift: 0.4 }); }
  for (const h of s.halos) { thread(c, [[h.x, h.head], [h.x, h.y - 24]], "#c99a44", 4.4); if (h.pinned) part(c, C.ring, h.x, h.y); else for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + (h.near ? v.time : 0), x = h.x + Math.cos(a) * 112, y = h.y + Math.sin(a) * 112; c.fillStyle = "rgba(50,18,28,.4)"; c.beginPath(); c.arc(x + 3, y + 4, 4.6, 0, 7); c.fill(); c.fillStyle = h.near ? "#ffcf73" : "#e2b45a"; c.beginPath(); c.arc(x, y, h.near ? 6 : 4.4, 0, 7); c.fill(); c.fillStyle = "rgba(255,248,220,.85)"; c.beginPath(); c.arc(x - 1.4, y - 1.6, 1.4, 0, 7); c.fill(); } }
  for (const f of s.balls) if (f.rope) thread(c, [[f.rope.x, f.rope.y + 27], [f.x, f.y]], "#efe0c4", 4.4);
  for (const f of s.shelves) part(c, C.shelf, f.x, f.y);
  if (s.hero.dash) for (let i = -1; i < 2; i++) thread(c, [[s.hero.x - 20, s.hero.y + i * 9], [s.hero.x - 74 + Math.abs(i) * 18, s.hero.y + i * 9]], "#f6ead2", 3);
  c.fillStyle = "#fbf8f2"; for (const [x, y, z] of powder(v)) { c.beginPath(); c.arc(x, y, z * 1.1, 0, 7); c.fill(); }
  s.blues.forEach((f) => ball(c, f, 2, 5, 0)); s.echoes.forEach((f, i) => sized(c, f, () => ball(c, f, 2, i % 5, i + 1))); if (s.twin) ball(c, s.twin, 1, turn24(s.twin.spin), 0); sized(c, s.hero, () => ball(c, s.hero, 0, turn24(s.hero.spin), 0));
  // The front lip of each nest sits over the ball.
  for (const n of s.nests) part(c, n.on ? C.nestOn : C.nest, n.x, n.y - 2, { lift: 0.3 });
  part(c, C.arrow, s.hero.x, s.hero.y - 54 + Math.sin(v.time * 4) * 3, { lift: 0.5 });
  c.restore();
  // Captions and keys are ivory tiles set into the front rail.
  memo(c, "toy-foot", footing(v), FOOT, (c) => {
  const tile = (x: number, y: number, w: number, hh: number, on: boolean) => { const d = c.getTransform().a; c.save(); c.shadowColor = "rgba(40,14,8,.7)"; c.shadowBlur = 5 * d; c.shadowOffsetX = 1.5 * d; c.shadowOffsetY = 3 * d; const z = c.createLinearGradient(0, y, 0, y + hh); z.addColorStop(0, on ? "#f0bd5a" : "#f8efdd"); z.addColorStop(1, on ? "#c98a2c" : "#dfcfb3"); c.fillStyle = z; c.beginPath(); c.roundRect(x, y, w, hh, 4); c.fill(); c.restore(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 4, y + 1); c.lineTo(x + w - 4, y + 1); c.stroke(); };
  const cw = measure(v.caption, 18) + 52; tile(W / 2 - cw / 2, 984, cw, 42, false); engrave(c, v.caption, W / 2, 1012, 18, 2.9, 0.5);
  let total = 0; const size = 14, cell = keyList.map(([q, n]) => { const a = measure(q, size) + 22, at = total; total += a + measure(n, size) + 38; return { a, at }; }), x0 = (W - total + 26) / 2; keyList.forEach(([q, n, id], i) => { const x = x0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id]; tile(x, 1044, cell[i].a, 27, on); engrave(c, q, x + cell[i].a / 2, 1064, size, 2.6, 0.5); script(c, n, x + cell[i].a + 9, 1065, size, 2.6, "rgba(30,10,4,.6)"); script(c, n, x + cell[i].a + 8, 1064, size, 2.4, "#f8ecd2"); });
  });
}
export const toy: Style = { id: "toy-theatre", name: "Toy theatre", async load() { [stage, parts, sheet] = await Promise.all([image(stageUrl), image(partsUrl), image(groundUrl)]); }, draw };
