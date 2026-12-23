// Toy theatre. Birch, milk paint, brass and wadding, modelled and lit in Blender (toy.py), then played as a puppet stage.
import { W, H, R, path, scene, memo, takes, footing, FULL, FOOT, script, keyList, type Ctx, type Pt, type Style, type View, type Frame } from "./kit.ts";
import { measure } from "./lettering.ts";
import stageUrl from "./art/toy-stage.webp";
import partsUrl from "./art/toy-parts.webp";
let stage: HTMLImageElement, parts: HTMLImageElement, k = 4 / 3;
const image = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
type Cell = [number, number, number, number, number, number]; // x, y, w, h on the sheet, then the pivot
const C: Record<string, Cell> = {
  plateUp: [730, 154, 108, 36, 784, 176], plateDown: [850, 160, 108, 28, 904, 177], nest: [970, 150, 120, 46, 1030, 164], nestOn: [1120, 150, 120, 46, 1180, 164],
  door: [28, 212, 104, 142, 80, 340], doorOpen: [158, 212, 112, 142, 210, 340], blueDoor: [288, 212, 104, 142, 340, 340], blueDoorOpen: [418, 212, 112, 142, 470, 340],
  bell: [605, 240, 70, 88, 640, 252], cog: [704, 254, 72, 72, 740, 290], cogOn: [794, 254, 72, 72, 830, 290], star: [896, 246, 88, 84, 940, 290], starOn: [996, 246, 88, 84, 1040, 290],
  ring: [1112, 244, 76, 82, 1150, 290], coil: [1212, 262, 56, 66, 1240, 322], capOn: [1302, 268, 86, 34, 1345, 280], cap: [1402, 268, 86, 34, 1445, 280], tram: [1504, 232, 222, 76, 1520, 250], pulley: [1768, 252, 44, 46, 1790, 275],
  liftOn: [52, 406, 162, 50, 60, 420], lift: [232, 406, 162, 50, 240, 420], plankA: [414, 408, 33, 38, 420, 420], plankB: [454, 408, 33, 38, 460, 420], shelf: [510, 406, 240, 48, 520, 420], glass: [792, 408, 38, 226, 811, 625], arrow: [1124, 414, 38, 34, 1143, 432],
};
type Opt = { turn?: number; sx?: number; sy?: number; alpha?: number; lift?: number };
/** Place a part, dropping its shadow on whatever is behind: farther from the backdrop, softer and lower. */
function part(c: Ctx, cell: Cell, x: number, y: number, o: Opt = {}) {
  const [a, b, w, h, px, py] = cell, d = c.getTransform().a, up = o.lift ?? 1; c.save(); c.translate(x, y); if (o.turn) c.rotate(o.turn); c.scale(o.sx ?? 1, o.sy ?? 1); c.globalAlpha = o.alpha ?? 1;
  if (up) { c.shadowColor = "rgba(48,18,24,.5)"; c.shadowBlur = 11 * d * up; c.shadowOffsetX = 9 * d * up; c.shadowOffsetY = 14 * d * up; }
  c.drawImage(parts, a * k, b * k, w * k, h * k, a - px, b - py, w, h); c.restore();
}
function thread(c: Ctx, p: Pt[], color: string, w: number) { c.save(); const d = c.getTransform().a; c.lineCap = c.lineJoin = "round"; c.shadowColor = "rgba(48,18,24,.45)"; c.shadowBlur = 6 * d; c.shadowOffsetX = 7 * d; c.shadowOffsetY = 11 * d; c.strokeStyle = color; c.lineWidth = w; path(c, p, false); c.stroke(); c.shadowColor = "transparent"; c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = w * 0.3; c.translate(-w * 0.15, -w * 0.2); path(c, p, false); c.stroke(); c.restore(); }
const TAU = Math.PI * 2, turn24 = (a: number) => ((Math.round((a / TAU) * 24) % 24) + 24) % 24;
function ball(c: Ctx, f: Frame, row: number, col: number, n: number, alpha = 1) {
  if (f.ground >= 0) { c.save(); c.translate(f.x + 7, f.y + (f.flipped ? -R + 3 : R + 1)); c.scale(1, 0.28); const g = c.createRadialGradient(0, 0, 5, 0, 0, 24); g.addColorStop(0, "rgba(40,16,24,.5)"); g.addColorStop(1, "rgba(40,16,24,0)"); c.fillStyle = g; c.fillRect(-24, -24, 48, 48); c.restore(); }
  const x = 40 + col * 78, y = [40, 100, 170][row]; part(c, [x - 23, y - 23, 46, 46, x, y], f.x, f.y, { alpha, lift: 0.85 });
  if (n) { script(c, String(n), f.x + 0.8, f.y + 8, 15, 4, "rgba(60,20,20,.45)", 0.5); script(c, String(n), f.x, f.y + 7, 15, 3.4, "#fbf4e4", 0.5); }
}
const ENAMEL = ["#c9584a", "#d9a23c", "#6f9a72", "#8b6aa0", "#d58a5a"];
function engrave(c: Ctx, s: string, x: number, y: number, size: number, w: number, align = 0, ink = "#3a1f16") { script(c, s, x + 0.7, y + 1.1, size, w, "rgba(255,226,186,.4)", align); script(c, s, x, y, size, w, ink, align); }
function draw(c: Ctx, v: View) {
  const s = scene(v); memo(c, "toy", 0, FULL, (c) => c.drawImage(stage, 0, 0, W, H));
  // Abacus: a bead slides across for every second played.
  for (let i = 0; i < 10; i++) { const go = Math.max(0, Math.min(1, (v.tick / 60 - (i + 1) + 0.25) * 4)), e = go * go * (3 - 2 * go), home = 1294 + (9 - i) * 23, away = 1858 - i * 23, j = i % 3; part(c, [560 + j * 60 - 14, 146, 28, 48, 560 + j * 60, 170], home + (away - home) * e, 61, { lift: 0.7 }); }
  const time = (Math.max(0, 600 - v.tick) / 60).toFixed(1); script(c, time, 1577 + 1, 138, 34, 6.4, "rgba(60,20,30,.4)", 0.5); script(c, time, 1576, 135, 34, 5.4, "#f6ead2", 0.5);
  // Enamel pins mark each echo's route.
  memo(c, "toy-routes", takes(v), FULL, (c) => {
  v.loop.tracks.forEach((t, i) => { for (let j = 5, last = t[0]; j < 600; j++) { const a = t[j]; if (Math.hypot(a.x - last.x, a.y - last.y) < 25) continue; last = a; c.fillStyle = "rgba(50,18,28,.35)"; c.beginPath(); c.arc(a.x + 2, a.y + 3, 3.2, 0, 7); c.fill(); c.fillStyle = ENAMEL[i % 5]; c.beginPath(); c.arc(a.x, a.y, 3, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.65)"; c.beginPath(); c.arc(a.x - 0.9, a.y - 1, 1, 0, 7); c.fill(); } });
  });
  // Windmills spin over the organ pipes and lift silk ribbons.
  for (let i = 0; i < 2; i++) { const f = s.wind.on ? Math.floor(v.time * 26 + i * 3) % 6 : 0, x = 140 + f * 130; part(c, [x - 48, 652, 96, 96, x, 700], 1826 + i * 54, 648, { sx: 0.68, sy: 0.68, lift: 0.6 }); }
  if (s.wind.on) for (let i = 0; i < 4; i++) { const p: Pt[] = [], o = (v.time * 190 + i * 72) % 260; for (let j = 0; j < 14; j++) p.push([1806 + i * 32 + Math.sin(j * 0.5 + v.time * 6 + i * 2) * 7, 618 - o - j * 5]); thread(c, p, "#f6ead2", 3.4); }
  for (let i = 0; i < 9; i++) { const x = 483 + ((i * 14 + v.time * 82) % 124); c.fillStyle = "rgba(30,12,24,.55)"; c.fillRect(x, 935, 4, 7); c.fillStyle = "rgba(255,220,180,.35)"; c.fillRect(x + 4, 935, 1.5, 7); }
  for (const [m, y] of [[s.spring, 940], [s.kicker, 690]] as const) { const h = m.on ? 34 + 24 * Math.exp(-m.hit / 6) * Math.cos(m.hit * 0.7) : 15; part(c, C.coil, m.x, y + 44, { sy: h / 56, lift: 0.4 }); part(c, m.on ? C.capOn : C.cap, m.x, y + 44 - h - 9, { lift: 0.4 }); }
  const t = s.tram, mid = t.x + 95, cy = 800 - ((mid - 760) * 148) / 450; thread(c, [[700, 820], [1300, 623]], "#c99a44", 3); thread(c, [[t.x + 16, t.y + 4], [mid, cy], [t.x + 174, t.y + 4]], "#efe0c4", 2.6); part(c, C.pulley, mid, cy, { turn: t.x * 0.05, lift: 0.5 }); part(c, C.tram, t.x, t.y);
  const l = s.lift; for (const x of [l.x + 12, l.x + l.w - 12]) thread(c, [[x, 488], [x, l.y]], "#c99a44", 2.6); part(c, l.on ? C.liftOn : C.lift, l.x, l.y);
  for (let i = 0; i < 7; i++) if (s.bridge.on) part(c, i % 2 ? C.plankB : C.plankA, 1238 + i * 23.2, 460, { lift: 0.7 }); else { c.fillStyle = "rgba(60,22,34,.55)"; c.beginPath(); c.arc(1248 + i * 23.2, 467, 3.2, 0, 7); c.fill(); }
  part(c, s.door.open ? C.doorOpen : C.door, s.door.x, s.door.y, { lift: 0.7 }); part(c, s.blueDoor.open ? C.blueDoorOpen : C.blueDoor, s.blueDoor.x, s.blueDoor.y, { lift: 0.7 });
  for (const d of [s.door, s.blueDoor]) if (d.open) { c.save(); c.globalCompositeOperation = "screen"; const g = c.createRadialGradient(d.x, d.y - 45, 6, d.x, d.y - 45, 130); g.addColorStop(0, "rgba(255,196,96,.5)"); g.addColorStop(1, "rgba(255,170,70,0)"); c.fillStyle = g; c.fillRect(d.x - 130, d.y - 175, 260, 230); c.restore(); }
  part(c, s.plate.on ? C.plateDown : C.plateUp, s.plate.x, s.plate.y - (s.plate.on ? 5 : 11), { lift: 0.3 });
  thread(c, [[110, 712], [110, 790]], "#c99a44", 1.8); part(c, s.star.on ? C.starOn : C.star, 110, 820, { turn: s.star.on ? Math.sin(v.time * 2) * 0.12 : 0 }); if (s.star.on) { c.save(); c.globalCompositeOperation = "screen"; const g = c.createRadialGradient(110, 820, 6, 110, 820, 90); g.addColorStop(0, "rgba(255,210,110,.45)"); g.addColorStop(1, "rgba(255,190,80,0)"); c.fillStyle = g; c.fillRect(20, 730, 180, 180); c.restore(); }
  for (const g of s.cogs) { thread(c, [[g.x, g.y - 60], [g.x, g.y - 4]], "#c99a44", 5); part(c, g.on ? C.cogOn : C.cog, g.x, g.y - 62, { turn: g.on ? v.time * 1.6 : 0.2 }); }
  for (const b of s.bells) { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; part(c, C.bell, b.x, b.y - 101, { turn: a }); }
  const g = s.glass; if (!g.broken) part(c, C.glass, g.x, g.bottom, { alpha: 0.95 }); else for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), q = i % 4, x = g.x - ((i * 37) % 70) * 0.1 * a * 0.45, y = Math.min(g.bottom - 5, g.top + 10 + ((i * 53) % 190) + a * a * 0.12); part(c, [880 + q * 50 - 20, 420, 40, 40, 880 + q * 50, 440], x, y, { turn: i + a * 0.04, sx: 0.8, sy: 0.8, lift: 0.4 }); }
  const h = s.halo; if (h.pinned) part(c, C.ring, h.x, h.y); else for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + (h.near ? v.time : 0), x = h.x + Math.cos(a) * 112, y = h.y + Math.sin(a) * 112; c.fillStyle = "rgba(50,18,28,.4)"; c.beginPath(); c.arc(x + 3, y + 4, 4.6, 0, 7); c.fill(); c.fillStyle = h.near ? "#ffcf73" : "#e2b45a"; c.beginPath(); c.arc(x, y, h.near ? 6 : 4.4, 0, 7); c.fill(); c.fillStyle = "rgba(255,248,220,.85)"; c.beginPath(); c.arc(x - 1.4, y - 1.6, 1.4, 0, 7); c.fill(); }
  for (const f of [...s.echoes, s.hero]) if (f.rope) thread(c, [[f.rope.x, f.rope.y + 27], [f.x, f.y]], "#efe0c4", 4.4);
  for (const f of s.shelves) part(c, C.shelf, f.x, f.y);
  if (s.hero.dash) for (let i = -1; i < 2; i++) thread(c, [[s.hero.x - 20, s.hero.y + i * 9], [s.hero.x - 74 + Math.abs(i) * 18, s.hero.y + i * 9]], "#f6ead2", 3);
  s.blues.forEach((f) => ball(c, f, 2, 5, 0)); s.echoes.forEach((f, i) => ball(c, f, 2, i % 5, i + 1)); ball(c, s.twin, 1, turn24(s.twin.spin), 0); ball(c, s.hero, 0, turn24(s.hero.spin), 0);
  // The front lip of each nest sits over the ball.
  for (const n of [s.nest, s.blueNest]) part(c, n.on ? C.nestOn : C.nest, n.x, n.y - 2, { lift: 0.3 });
  part(c, C.arrow, s.hero.x, s.hero.y - 44 + Math.sin(v.time * 4) * 3, { lift: 0.5 });
  // Captions and keys are ivory tiles set into the front rail.
  memo(c, "toy-foot", footing(v), FOOT, (c) => {
  const tile = (x: number, y: number, w: number, hh: number, on: boolean) => { const d = c.getTransform().a; c.save(); c.shadowColor = "rgba(40,14,8,.7)"; c.shadowBlur = 5 * d; c.shadowOffsetX = 1.5 * d; c.shadowOffsetY = 3 * d; const z = c.createLinearGradient(0, y, 0, y + hh); z.addColorStop(0, on ? "#f0bd5a" : "#f8efdd"); z.addColorStop(1, on ? "#c98a2c" : "#dfcfb3"); c.fillStyle = z; c.beginPath(); c.roundRect(x, y, w, hh, 4); c.fill(); c.restore(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 4, y + 1); c.lineTo(x + w - 4, y + 1); c.stroke(); };
  const cw = measure(v.caption, 18) + 52; tile(W / 2 - cw / 2, 984, cw, 42, false); engrave(c, v.caption, W / 2, 1012, 18, 2.9, 0.5);
  let total = 0; const size = 14, cell = keyList.map(([q, n]) => { const a = measure(q, size) + 22, at = total; total += a + measure(n, size) + 38; return { a, at }; }), x0 = (W - total + 26) / 2; keyList.forEach(([q, n, id], i) => { const x = x0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id]; tile(x, 1044, cell[i].a, 27, on); engrave(c, q, x + cell[i].a / 2, 1064, size, 2.6, 0.5); script(c, n, x + cell[i].a + 9, 1065, size, 2.6, "rgba(30,10,4,.6)"); script(c, n, x + cell[i].a + 8, 1064, size, 2.4, "#f8ecd2"); });
  });
}
export const toy: Style = { id: "toy-theatre", name: "Toy theatre", async load() { [stage, parts] = await Promise.all([image(stageUrl), image(partsUrl)]); k = parts.naturalWidth / W; }, draw };
