// Pencil test. One sheet on the animator's lightbox. Echoes are onion skins, the clock is the exposure sheet.
import { W, H, R, rng, layer, put, path, rect, ring, gear, starShape, ridge, heightAt, noise, scene, memo, takes, footing, FULL, FOOT, cliffs, ledges, roofs, room, ALL, spikes, sized, powder, hillside, launchPad, keyList, type Ctx, type Pt, type Rng, type Style, type Box, type View, type Frame } from "./kit.ts";
import { letters, measure } from "./lettering.ts";
const LEAD = "#34343a", BLUE = "#4f86cc", RED = "#cf3f3a", SHEET = "#f9faf9";
const SKINS = ["#cf3f3a", "#3f9b6c", "#c98a1d", "#8a5cc0", "#2f96a8"];
let sheets: Ctx[] = [], top: Ctx, tooth: HTMLCanvasElement;

/** A drawn line: a few light passes that disagree slightly, heavier in the middle of the pull. */
function pull(c: Ctx, p: Pt[], r: Rng, w = 2, color = LEAD, close = false, passes = 2, jit = 1) {
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = color; const q = close ? [...p, p[0], p[1]] : p;
  for (let k = 0; k < passes; k++) {
    const ox = r.near(0, jit), oy = r.near(0, jit); let px = 0, py = 0;
    q.forEach(([x, y], i) => {
      const nx = x + ox + r.near(0, jit * 0.55), ny = y + oy + r.near(0, jit * 0.55);
      if (i) { const t = i / (q.length - 1); c.globalAlpha = 0.62 + r.in(-0.1, 0.16); c.lineWidth = w * (0.55 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12))) * r.in(0.85, 1.15); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo((px + nx) / 2 + r.near(0, jit * 0.5), (py + ny) / 2 + r.near(0, jit * 0.5), nx, ny); c.stroke(); }
      px = nx; py = ny;
    });
  }
  c.globalAlpha = 1;
}
const straight = (a: Pt, b: Pt, over = 7): Pt[] => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = ((b[0] - a[0]) / d) * over, uy = ((b[1] - a[1]) / d) * over, n = Math.max(1, Math.round(d / 90)); return Array.from({ length: n + 1 }, (_, i) => [a[0] - ux + ((b[0] + 2 * ux - a[0]) * i) / n, a[1] - uy + ((b[1] + 2 * uy - a[1]) * i) / n] as Pt); };
/** Construction corners cross over, the way a fast hand leaves them. */
function shape(c: Ctx, p: Pt[], r: Rng, w = 2, color = LEAD, passes = 2, over = 5) { p.forEach((a, i) => pull(c, straight(a, p[(i + 1) % p.length], over), r, w, color, false, passes, 0.9)); }
function hatch(c: Ctx, p: Pt[], ang: number, gap: number, r: Rng, color = LEAD, w = 1.2, alpha = 0.5) {
  c.save(); path(c, p); c.clip(); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, L = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 8;
  c.strokeStyle = color; c.lineCap = "round"; const dx = Math.cos(ang), dy = Math.sin(ang);
  for (let t = -L; t < L; t += gap * r.in(0.7, 1.3)) for (let u = -L; u < L; ) { const l = r.in(26, 74), x = cx - dy * t + dx * u, y = cy + dx * t + dy * u; c.globalAlpha = alpha * r.in(0.55, 1.15); c.lineWidth = w * r.in(0.7, 1.4); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * l * 0.5 - dy * 2, y + dy * l * 0.5 + dx * 2, x + dx * l, y + dy * l); c.stroke(); u += l * r.in(0.82, 0.98); }
  c.restore(); c.globalAlpha = 1;
}
function blank(c: Ctx, p: Pt[], a = 1) { c.globalAlpha = a; c.fillStyle = SHEET; path(c, p); c.fill(); c.globalAlpha = 1; }
function write(c: Ctx, s: string, x: number, y: number, size: number, w: number, color: string, r: Rng, align = 0) { for (const st of letters(s, x, y, size, align, 1.7)) { const lean = st.map(([a, b]) => [a + (y - b) * 0.12, b] as Pt); pull(c, lean, r, w, color, false, 1, size * 0.016); } }
const grain = (c: Ctx) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "destination-out"; c.fillStyle = c.createPattern(tooth, "repeat")!; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); };
function pine(c: Ctx, x: number, y: number, h: number, r: Rng) {
  blank(c, [[x, y - h], [x + h * 0.27, y], [x - h * 0.27, y]], 0.9); pull(c, straight([x, y - h], [x, y + 6], 2), r, 1.8, LEAD, false, 1);
  for (let i = 0; i < h / 4.6; i++) { const t = i / (h / 4.6), yy = y - h + 6 + t * h * 0.96, w = h * 0.27 * t * r.in(0.6, 1.1) + 2; for (const s of [-1, 1]) pull(c, [[x + r.near(0, 2), yy - 3], [x + s * w * 0.55, yy + w * 0.12], [x + s * w, yy + w * r.in(0.25, 0.42)]], r, s > 0 ? 2.6 : 1.5, LEAD, false, 1, 0.8); }
}
function sketch(seed: number) {
  const r = rng(seed), c = layer(), under = layer();
  // Blue underdrawing: horizon, centre lines, and the arcs the action has to follow.
  const blue = (p: Pt[], w = 1.3) => pull(under, p, r, w, BLUE, false, 1, 1.4); under.globalAlpha = 0.5;
  blue(straight([0, 772], [W, 764])); blue(straight([960, 20], [960, 1010], 0), 0.9);
  for (const [x0, x1] of [[-20, 520], [500, 1010], [980, 1420], [1400, 1940]]) { blue(straight([x0, 770], [(x0 + x1) / 2, 395], 60)); blue(straight([(x0 + x1) / 2, 395], [x1, 770], 60)); }
  for (const k of [286, 294]) blue(ring(1190, 490, k, k, 30, 0.32, Math.PI - 0.42), 1.4);
  for (let i = 0; i < 12; i++) { const a = 0.42 + (i / 11) ** 1.0 * 2.2, e = Math.sin((i / 11) * Math.PI); blue([[1190 + Math.cos(a) * 280, 490 + Math.sin(a) * 280], [1190 + Math.cos(a) * (300 + e * 6), 490 + Math.sin(a) * (300 + e * 6)]], 1.6); }
  // Mountains: contour first, then tone laid on the side away from the light.
  const shapeRng = rng(91);
  const range = (p: Pt[], base: number, tone: number, w: number) => {
    blank(c, [...p, [W + 40, base], [-40, base]]); pull(c, p, r, w, LEAD, false, 2, 1.5);
    for (let i = 0; i < p.length - 1; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1]; if (by > ay + 4) { const d = Math.min(base - ay, 60 + (by - ay) * 2.8); hatch(c, [[ax, ay], [bx, by], [bx + d * 0.1, by + d * 0.7], [ax + d * 0.34, ay + d], [ax + d * 0.05, ay + d * 0.5]], 1.98, 6.5, r, LEAD, 1.5, tone); } else if (ay - by > 26) { for (let j = 0; j < 2; j++) { const t = shapeRng(); pull(c, [[ax + (bx - ax) * t, ay + (by - ay) * t + 12], [ax + (bx - ax) * t - 10, ay + (by - ay) * t + 40], [ax + (bx - ax) * t - 6, ay + (by - ay) * t + 62]], r, 1.1, LEAD, false, 1); } } }
  };
  range(ridge(rng(31), -40, W + 40, 650, 300, 6, 0.8), 700, 0.34, 1.7); range(ridge(rng(58), -40, W + 40, 800, 190, 5, 0.8), 860, 0.5, 2.1);
  blank(c, rect(-10, 800, W + 20, 300), 0.93);
  // A village at the end of the valley.
  const house = (x: number, y: number, w: number, h: number) => { const g = w * 0.55; blank(c, [[x, y - h], [x + w / 2, y - h - g], [x + w, y - h], [x + w, y], [x, y]]); shape(c, [[x, y], [x, y - h], [x + w, y - h], [x + w, y]], r, 1.7, LEAD, 1, 3); pull(c, [[x - 7, y - h + 6], [x + w / 2, y - h - g], [x + w + 7, y - h + 6]], r, 2.8, LEAD, false, 2); hatch(c, rect(x + w * 0.55, y - h, w * 0.45, h), 1.3, 5, r, LEAD, 1.2, 0.55); shape(c, rect(x + w * 0.18, y - h * 0.68, w * 0.2, h * 0.32), r, 1.3, LEAD, 1, 1); };
  house(795, 868, 48, 34); house(850, 874, 62, 42); house(1090, 872, 54, 36); house(1142, 878, 44, 32);
  blank(c, [[935, 870], [935, 790], [951, 735], [967, 790], [967, 870]]); shape(c, [[935, 872], [935, 792], [967, 792], [967, 872]], r, 1.8, LEAD, 1, 2); pull(c, [[930, 794], [951, 730], [972, 794]], r, 2.4, LEAD, false, 2); hatch(c, [[951, 733], [968, 792], [967, 872], [953, 872]], 1.4, 4.6, r, LEAD, 1.3, 0.6); shape(c, [[951, 730], [951, 714]], r, 1.8, LEAD, 1, 0); pull(c, [[945, 720], [957, 720]], r, 1.6); house(966, 872, 66, 30);
  for (let i = 0; i < 9; i++) { const y = 880 + i * 15; pull(c, [[770 + i * 9 + r.near(0, 20), y], [900, y + 5 + r.near(0, 3)], [1190 - r.in(0, 150), y - 2]], r, 1.1, LEAD, false, 1); }
  pine(c, 776, 928, 150, r); pine(c, 1176, 934, 128, r); pine(c, 1635, 832, 190, r); pine(c, 1590, 846, 130, r); pine(c, 1684, 846, 118, r);
  put(under, c); grain(under); return under;
}
function terrain(c: Ctx, seed: number) {
  const r = rng(seed + 60), shapeRng = rng(17), H = room.h;
  // Ground. Snow is the paper; only its edge and its shadow get drawn.
  const lip = (x: number, y: number, w: number, d: number) => { const p: Pt[] = [[x - 3, y + 1]]; for (let k = x + w * 0.04; k < x + w; k += shapeRng.in(30, 66)) p.push([k, y + shapeRng.in(d * 0.45, d)]); p.push([x + w + 3, y + 2]); return p; };
  for (const f of cliffs) { const b = rect(f.x, f.y, f.w, H - f.y + 30); blank(c, b); const l = lip(f.x, f.y, f.w, 30); pull(c, straight([f.x, f.y], [f.x + f.w, f.y], 8), r, 4.4, LEAD, false, 2); if (!f.ice) pull(c, l, r, 1.7, LEAD, false, 1);
    hatch(c, [...l, [f.x + f.w, f.y + 74], [f.x, f.y + 88]], 2.2, 5.2, r, LEAD, 2.3, 0.72); hatch(c, rect(f.x, f.y + 60, f.w, Math.max(300, H - f.y)), 2.05, 9, r, LEAD, 1.7, 0.4); hatch(c, rect(f.x + f.w - 58, f.y + 30, 58, H - f.y), 2.1, 8, r, LEAD, 1.6, 0.46); shape(c, [[f.x + f.w, f.y], [f.x + f.w - 3, H + 20]], r, 2.4, LEAD, 1, 0); shape(c, [[f.x, f.y], [f.x + 2, H + 20]], r, 2, LEAD, 1, 0);
    for (let i = 0; i < f.w / 60; i++) { const x = f.x + shapeRng.in(20, f.w - 60), y = f.y + shapeRng.in(80, 330); pull(c, [[x, y], [x + 16, y - 9], [x + 34, y - 4], [x + 40, y + 11]], r, 1.6, LEAD, false, 1); hatch(c, [[x + 18, y - 7], [x + 40, y + 11], [x + 22, y + 13]], 2.1, 4, r, LEAD, 1.2, 0.6); } }
  const slick = (f: { x: number; y: number; w: number }) => { hatch(c, rect(f.x, f.y + 1, f.w, 20), 0, 5, r, BLUE, 1.7, 0.6); for (let x = f.x + 20; x < f.x + f.w - 20; x += 44) pull(c, straight([x, f.y + 19], [x + 13, f.y + 4], 0), r, 1.6, LEAD, false, 1); };
  for (const f of cliffs) if (f.ice) slick(f);
  for (const f of ledges) { const d = 40 + f.w * 0.06, u: Pt[] = [[f.x + f.w, f.y], [f.x + f.w - 14, f.y + 26], [f.x + f.w * 0.74, f.y + d * 0.8], [f.x + f.w * 0.5, f.y + d], [f.x + f.w * 0.27, f.y + d * 0.76], [f.x + 12, f.y + 25], [f.x, f.y]]; blank(c, u); pull(c, u, r, 2.1, LEAD, false, 2, 1.2); const l = lip(f.x, f.y, f.w, 22); hatch(c, [...l, ...u.slice(1, 6)], 2.15, 5.4, r, LEAD, 2.1, 0.8); hatch(c, [[f.x + f.w * 0.5, f.y + 20], [f.x + f.w - 8, f.y + 18], ...u.slice(1, 4)], 1.1, 6, r, LEAD, 1.4, 0.44); pull(c, l, r, 1.7, LEAD, false, 1); pull(c, straight([f.x, f.y], [f.x + f.w, f.y], 7), r, 4.2, LEAD, false, 2); if (f.ice) slick(f); }
  for (const roof of roofs) { const s = rect(roof.x, roof.y - 32, roof.w, 32); blank(c, s); hatch(c, s, 0.8, 9, r, BLUE, 2, 0.55); shape(c, s, r, 2.2); for (let x = roof.x + 26; x < roof.x + roof.w - 12; x += 41) pull(c, [[x - 6, roof.y], [x - 1, roof.y - 0 - 0 + 0], [x + 5, roof.y]], r, 1.2, LEAD, false, 1); }
  grain(c);
}
async function load() {
  tooth = noise(512, 512, 4, (v, r) => [0, 0, 0, v < 0.24 ? 70 + r() * 130 : v < 0.5 ? 26 : 0]);
  top = layer(W, H, 1.5); top.fillStyle = SHEET; top.fillRect(0, 0, W, H); const r = rng(8);
  for (let i = 0; i < 4200; i++) { top.strokeStyle = r() < 0.5 ? "rgba(120,130,140,.05)" : "rgba(255,255,255,.7)"; top.lineWidth = r.in(0.5, 1.4); const x = r.in(0, W), y = r.in(0, H), a = r.in(0, 6.3); top.beginPath(); top.moveTo(x, y); top.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); top.stroke(); }
  // Where a hand has rested and rubbed.
  for (const [x, y, w, a] of [[590, 560, 230, 0.05], [1340, 330, 210, 0.045], [260, 420, 190, 0.04], [1700, 560, 160, 0.05]]) { const g = top.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, `rgba(70,74,84,${a})`); g.addColorStop(1, "rgba(70,74,84,0)"); top.fillStyle = g; top.fillRect(x - w, y - w, w * 2, w * 2); }
  sheets = [21, 22, 23].map(sketch);
}
const circle = (x: number, y: number, k: number, r: Rng) => ring(x, y, k, k, 15, r.in(0, 1), 6.9);
function ball(c: Ctx, f: Frame, r: Rng, color: string, n: number, w = 2.2) {
  blank(c, ring(f.x, f.y, R, R, 24), n ? 0.86 : 1); pull(c, circle(f.x, f.y, R, r), r, w, color, false, 2, 1.1);
  if (n) { hatch(c, ring(f.x, f.y, R - 2, R - 2, 20), 2.3, 6, r, color, 1.5, 0.42); blank(c, ring(f.x, f.y, 10, 11, 14), 0.8); write(c, String(n), f.x - 1, f.y + 7, 14, 2.4, color, r, 0.5); return; }
  const a = f.spin, at = (d: number, t: number): Pt => [f.x + Math.cos(a + t) * d, f.y + Math.sin(a + t) * d]; pull(c, [at(12, 0.2), at(9, 0.9), at(12, 1.7)], r, 1.7, color, false, 1); pull(c, [at(7, 3), at(5, 3.9), at(9, 4.6)], r, 1.7, color, false, 1);
  hatch(c, [...ring(f.x, f.y, R - 1, R - 1, 14, 0.1, 2.1), ...ring(f.x - 6, f.y - 5, R - 3, R - 3, 10, 0.1, 2.1).reverse()], 2.3, 4, r, color, 1.5, 0.6);
}
function draw(out: Ctx, v: View) {
  const s = scene(v), boil = Math.floor(v.time * 9), r = rng(500 + (boil % 4) * 37);
  memo(out, "sheet" + (boil % 3), 0, FULL, (c) => { put(c, top); put(c, sheets[boil % 3]); });
  for (const b of hillside(v.time, (x) => 868 + Math.sin(x * 0.004) * 8)) sized(out, b, () => ball(out, b, r, "#9fb4c4", 0, 1.6));
  out.save(); out.scale(room.z, room.z); memo(out, "terrain" + (boil % 3), 0, ALL, (c) => terrain(c, boil % 3));
  memo(out, "pencil-routes", takes(v), ALL, (c) => { v.loop.tracks.forEach((t, i) => { c.strokeStyle = SKINS[i]; c.lineWidth = 1.2; c.globalAlpha = 0.6; c.beginPath(); for (let j = 0; j < 601; j += 4) { const a = t[j]; if (j) c.lineTo(a.x, a.y); else c.moveTo(a.x, a.y); } c.stroke(); for (let j = 4; j < 600; j += 8) { const a = t[j - 3], b = t[j], d = Math.hypot(b.x - a.x, b.y - a.y); if (d < 5) continue; const nx = (-(b.y - a.y) / d) * 5, ny = ((b.x - a.x) / d) * 5; c.beginPath(); c.moveTo(b.x - nx, b.y - ny); c.lineTo(b.x + nx, b.y + ny); c.stroke(); } c.globalAlpha = 1; }); grain(c); });
  // Props are redrawn nine times a second, the rate a pencil test is shot at. The balls move every frame.
  memo(out, "pencil-props", boil, ALL, (c) => {
  for (const w of s.winds) { if (w.on) for (let i = 0; i < 4; i++) { const p: Pt[] = [], o = (v.time * 210 + i * 78) % (w.y - w.top); for (let j = 0; j < 9; j++) p.push([w.x - 51 + i * 33 + Math.sin(j * 0.8 + i) * 8, w.y + 12 - o - j * 9]); pull(c, p.filter((q) => q[1] < w.y - 14), r, 2, BLUE, false, 1); }
  const vent = rect(w.x - 65, w.y - 12, 128, 12); blank(c, vent); shape(c, vent, r, 2, LEAD, 1, 3); for (let x = w.x - 53; x < w.x + 59; x += 13) pull(c, [[x, w.y - 10], [x + 5, w.y - 2]], r, 1.6, w.on ? BLUE : LEAD, false, 1); }
  for (const b of s.belts) { const y = b.y + 14, e = b.x + b.w, belt = [...ring(b.x + 16, y, 13, 13, 8, Math.PI / 2, Math.PI * 1.5), ...ring(e - 14, y, 13, 13, 8, -Math.PI / 2, Math.PI / 2)]; blank(c, rect(b.x - 2, b.y + 2, b.w + 4, 28)); pull(c, belt, r, 2.3, LEAD, true, 2); for (let x = b.x + 16; x < e; x += (b.w - 30) / 3) pull(c, circle(x, y, 7, r), r, 1.4, LEAD, false, 1); for (let i = 0; i < 5; i++) { const x = b.x + 8 + ((i * 25 + v.time * 82) % (b.w - 14)); pull(c, [[x, b.y - 2], [x + 6, b.y + 2]], r, 2.2, LEAD, false, 1); } }
  for (const b of s.planks) { const q = rect(b.x, b.y, b.w, 16); if (b.on) { blank(c, q); hatch(c, q, 2.2, 5, r, "#c98a1d", 2.2, 0.7); shape(c, q, r, 2.1, LEAD, 1, 2); } else if (b.i % 2 === 0) pull(c, straight([b.x, b.y + 2], [b.x + b.w, b.y + 2], 0), r, 1.8, BLUE, false, 1); }
  for (const d of s.doors) { const col = d.blue ? BLUE : RED; const a = (w: number, h: number): Pt[] => [[d.x - w, d.y], ...ring(d.x, d.y - h + w, w, w, 11, Math.PI, Math.PI * 2), [d.x + w, d.y]]; blank(c, a(38, 106)); pull(c, a(38, 106), r, 2.7, LEAD, false, 2); pull(c, a(28, 94), r, 1.8, LEAD, false, 1); if (d.open) { for (let i = 0; i < 9; i++) { const g = Math.PI + (i / 8) * Math.PI; pull(c, [[d.x + Math.cos(g) * 48, d.y - 66 + Math.sin(g) * 48], [d.x + Math.cos(g) * 68, d.y - 66 + Math.sin(g) * 68]], r, 2.2, "#c98a1d", false, 1); } } else hatch(c, a(27, 93), 1.45, 5, r, col, 2.6, 0.7); blank(c, circle(d.x, d.y - 74, 15, r)); pull(c, circle(d.x, d.y - 74, 15, r), r, 2.1); pull(c, [[d.x, d.y - 84], [d.x, d.y - 74], [d.x + 7, d.y - 70]], r, 2.2, LEAD, false, 1); }
  for (const p of s.plates) { const pd = rect(p.x - 44, p.y - (p.on ? 5 : 12), 88, p.on ? 6 : 12); blank(c, pd); hatch(c, pd, 2.2, 5, r, p.on ? "#c98a1d" : LEAD, 2, 0.7); shape(c, pd, r, 2.2, LEAD, 1, 3); }
  for (const n of s.nests) for (let i = 0; i < 12; i++) { const u = (i % 6) / 5 - 0.5; pull(c, [[n.x + u * 82 - 16, n.y - 8 + (i > 5 ? 7 : 0) - Math.abs(u) * 12], [n.x + u * 82, n.y + 2 + (i > 5 ? 5 : 0)], [n.x + u * 82 + 17, n.y - 4 - Math.abs(u) * 10]], r, 2, n.on ? "#c98a1d" : LEAD, false, 1, 2); }
  for (const t of s.stars) { pull(c, straight([t.x, t.y - 78], [t.x, t.y + 76], 0), r, 1.2, BLUE, false, 1); const st = starShape(t.x, t.y, 32, 5, 0.42); blank(c, st); if (t.on) { hatch(c, st, 2.2, 5, r, "#c98a1d", 3, 0.85); for (let i = 0; i < 10; i++) { const a = i * 0.628; pull(c, [[t.x + Math.cos(a) * 42, t.y + Math.sin(a) * 42], [t.x + Math.cos(a) * 55, t.y + Math.sin(a) * 55]], r, 2, "#c98a1d", false, 1); } } shape(c, st, r, 2.3, LEAD, 1, 5); }
  for (const g of s.cogs) { pull(c, straight([g.x, g.y - 36], [g.x, g.y], 0), r, 3); const e = gear(g.x, g.y - 62, 27, 8, g.on ? v.time * 1.6 : 0.2); blank(c, e); if (g.on) hatch(c, e, 2.2, 5, r, "#c98a1d", 2.6, 0.75); pull(c, e, r, 2, LEAD, true, 2, 0.7); blank(c, circle(g.x, g.y - 62, 8, r)); pull(c, circle(g.x, g.y - 62, 8, r), r, 2); }
  for (const b of s.bells) { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; pull(c, [[b.x + 36, b.y], [b.x + 36, b.y - 55], [b.x + 35, b.y - 108]], r, 2.8); pull(c, straight([b.x + 36, b.y - 108], [b.x - 4, b.y - 108]), r, 2.6); const q = ([[-4, 0], [-14, 10], [-18, 34], [-27, 47], [0, 50], [27, 47], [18, 34], [14, 10], [4, 0]] as Pt[]).map(([x, y]) => [b.x + x * Math.cos(a) - y * Math.sin(a), b.y - 105 + x * Math.sin(a) + y * Math.cos(a)] as Pt); blank(c, q); if (b.on) hatch(c, q, 2.2, 5, r, "#c98a1d", 2.6, 0.8); else hatch(c, q.slice(4), 2.2, 4.5, r, LEAD, 1.4, 0.55); pull(c, q, r, 2.3, LEAD, true, 2); pull(c, circle(b.x - Math.sin(a) * 56, b.y - 105 + 55, 4, r), r, 2.4, LEAD, false, 1); if (b.on) for (const k of [-1, 1]) pull(c, ring(b.x, b.y - 74, 42, 42, 6, k > 0 ? -0.5 : Math.PI - 0.5, k > 0 ? 0.5 : Math.PI + 0.5), r, 2, LEAD, false, 1); }
  for (const g of s.glass) if (!g.broken) { const q: Pt[] = [[g.x - 11, g.bottom], [g.x - 12, g.top + 16], [g.x + 2, g.top], [g.x + 13, g.top + 20], [g.x + 11, g.bottom]]; blank(c, q, 0.7); hatch(c, q, 2.35, 9, r, BLUE, 2, 0.6); shape(c, q, r, 2.2, BLUE, 2, 4); } else { const z = rng(6); for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), x = g.x - z.in(0, 7) * a * 0.45, y = Math.min(g.bottom - 5, g.top + z.in(10, 200) + a * a * 0.12); pull(c, starShape(x, y, z.in(6, 12), 3, 0.5, z() * 6 + a * 0.04), r, 1.8, BLUE, true, 1); } }
  for (const b of s.thorns) for (const q of spikes(b)) { blank(c, q); hatch(c, q, 1.9, 3.6, r, RED, 3, 0.95); pull(c, [...q, q[0]], r, 3, "#8e1f1f", false, 2); }
  for (const h of s.halos) { pull(c, straight([h.x, h.head], [h.x, h.y - 26], 0), r, 1.8); if (h.pinned) { blank(c, circle(h.x, h.y, 28, r)); pull(c, circle(h.x, h.y, 28, r), r, 2.8); pull(c, circle(h.x, h.y, 20, r), r, 2.2); hatch(c, [...ring(h.x, h.y, 27, 27, 18), ...ring(h.x, h.y, 20, 20, 18).reverse()], 2.2, 4, r, "#c98a1d", 2.4, 0.8); } else for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; pull(c, ring(h.x, h.y, 112, 112, 4, a, a + 0.2), r, h.near ? 3.4 : 1.9, h.near ? RED : BLUE, false, 1); } }
  for (const f of s.shelves) { const q = rect(f.x, f.y, f.w, 20); blank(c, q); hatch(c, q, 0.8, 9, r, BLUE, 2, 0.7); shape(c, q, r, 2.6); }
  grain(c); });
  const k = out.getTransform().a; if (!ink || ink.canvas.width !== out.canvas.width || inkAt !== k) { ink = layer(room.w, room.h, k); inkAt = k; } const c = ink; c.clearRect(0, 0, room.w, room.h);
  // Launch pad: a clean window rubbed out of the tone, a heavy coil, a lid shaded hard in red.
  for (const m of s.springs) { const { top, arrows } = launchPad(m, v.time), { x, y } = m, pit = rect(x - 45, y + 1, 90, 54), col = m.on ? RED : LEAD; blank(c, rect(x - 52, y - 4, 104, 66)); hatch(c, rect(x - 45, y + 38, 90, 17), 2.2, 5, r, LEAD, 1.4, 0.5); shape(c, pit, r, 3, LEAD, 2, 4);
    const p: Pt[] = []; for (let i = 0; i <= 34; i++) p.push([x + Math.sin(i * 0.56) * 27, y + 50 - (i / 34) * (y + 38 - top)]); pull(c, p, r, 3.6, LEAD, false, 2, 0.5);
    const t = rect(x - 50, top - 2, 100, 14); blank(c, t); hatch(c, t, 2.2, 3.2, r, col, 3, m.on ? 1 : 0.6); shape(c, t, r, 3.6, m.on ? "#8e1f1f" : LEAD, 2, 4);
    for (const a of arrows) if (a.a > 0.3) { blank(c, a.p); hatch(c, a.p, 2.2, 3, r, col, 2.6, 1); pull(c, [...a.p, a.p[0]], r, 2.4, m.on ? "#8e1f1f" : LEAD, false, 1); } }
  for (const t of s.trams) { const { mid, cy } = t; pull(c, straight(t.cable[0], t.cable[1]), r, 1.8); pull(c, [[t.x + 14, t.y], [mid, cy], [t.x + 176, t.y]], r, 2); blank(c, circle(mid, cy, 11, r)); pull(c, circle(mid, cy, 11, r), r, 2.2); const car: Pt[] = [[t.x, t.y], [t.x + 190, t.y], [t.x + 174, t.y + 40], [t.x + 16, t.y + 40]]; blank(c, car); hatch(c, car, 2.2, 6, r, RED, 2.6, 0.62); shape(c, car, r, 2.6); pull(c, straight([t.x + 6, t.y + 13], [t.x + 184, t.y + 13], 0), r, 1.6); }
  for (const l of s.lifts) { const m = l.x + l.w / 2; for (const x of [l.x + 12, l.x + l.w - 12]) pull(c, straight([x, l.head], [x, l.y], 0), r, 1.6, LEAD, false, 1); const dk = rect(l.x, l.y, l.w, 24); blank(c, dk); if (l.on) hatch(c, dk, 2.2, 6, r, "#c98a1d", 2.4, 0.7); shape(c, dk, r, 2.5); pull(c, [[m - 12, l.y + 18], [m, l.y + 6], [m + 12, l.y + 18]], r, 2.4); }
  for (const f of s.balls) if (f.rope) pull(c, straight([f.rope.x, f.rope.y + 24], [f.x, f.y], 0), r, 2.7, LEAD, false, 2);
  for (let i = 4; i > 0; i--) { const o = v.loop.path[v.tick - i * 6]; if (o && Math.hypot(o.x - s.hero.x, o.y - s.hero.y) > 8) { c.globalAlpha = 0.5 - i * 0.09; c.strokeStyle = LEAD; c.lineWidth = 1.5; c.beginPath(); c.arc(o.x, o.y, R, 0, 7); c.stroke(); c.globalAlpha = 1; } }
  s.blues.forEach((f) => ball(c, f, r, "#9db9dc", 0, 1.6)); s.echoes.forEach((f, i) => sized(c, f, () => ball(c, f, r, SKINS[i % 5], i + 1))); if (s.twin) ball(c, s.twin, r, BLUE, 0, 2.6); sized(c, s.hero, () => ball(c, s.hero, r, LEAD, 0, 3));
  const snow = powder(v); c.lineWidth = 1.5; c.strokeStyle = LEAD; c.fillStyle = SHEET; for (const [x, y, z] of snow) { c.beginPath(); c.arc(x, y, z * 1.1, 0, 7); c.fill(); c.stroke(); }
  const y = s.hero.y - 60; pull(c, [[s.hero.x, y - 14], [s.hero.x + 1, y + 10]], r, 2.4, RED, false, 1); pull(c, [[s.hero.x - 8, y + 2], [s.hero.x + 1, y + 12], [s.hero.x + 9, y + 1]], r, 2.4, RED, false, 1);
  // Only touch the paper where something moved.
  const spots: [number, number, number, number][] = [...s.trams.map((t): Box => [t.cable[0][0] - 10, t.cable[1][1] - 10, t.cable[1][0] - t.cable[0][0] + 20, room.h]), ...s.lifts.map((l): Box => [l.x - 12, l.head - 8, l.w + 24, room.h]), ...s.springs.map((m): Box => [m.x - 60, m.y - 104, 120, 172]), ...snow.map(([x, y, z]): Box => [x - z - 3, y - z - 3, z * 2 + 6, z * 2 + 6])];
  for (const f of [s.hero, ...(s.twin ? [s.twin] : []), ...s.echoes, ...s.blues]) { spots.push([f.x - 36, f.y - 84, 72, 120]); if (f.rope) spots.push([Math.min(f.x, f.rope.x) - 12, Math.min(f.y, f.rope.y) - 12, Math.abs(f.x - f.rope.x) + 24, Math.abs(f.y - f.rope.y) + 24]); }
  for (let i = 1; i < 5; i++) { const o = v.loop.path[v.tick - i * 6]; if (o) spots.push([o.x - 24, o.y - 24, 48, 48]); }
  const mask = (l: Ctx) => { l.beginPath(); for (const q of spots) l.rect(...q); l.clip(); };
  c.save(); mask(c); grain(c); c.restore(); out.save(); mask(out); out.drawImage(c.canvas, 0, 0, room.w, room.h); out.restore(); out.restore();
  memo(out, "pencil-foot", footing(v) + (boil % 3), FOOT, (c) => { foot(c, v, r); grain(c); });
  if (room.z === 1) memo(out, "pencil-title", 0, [0, 0, 460, 240], (c) => { name(c); grain(c); });
  memo(out, "pencil-clock", Math.floor(v.tick / 6) + takes(v), [1160, 0, 720, 170], (c) => { clock(c, v); grain(c); });
  for (const [x, w] of [[1360, 11], [1230, 38], [1490, 38]]) { out.fillStyle = "#dfe6ee"; out.beginPath(); out.roundRect(x - w, 10, w * 2, 20, 10); out.fill(); out.strokeStyle = "rgba(60,70,84,.5)"; out.lineWidth = 1.6; out.beginPath(); out.roundRect(x - w, 10, w * 2, 20, 10); out.stroke(); }
}
let ink: Ctx, inkAt = 0;
function name(c: Ctx) {
  const still = rng(77); for (const [i, t] of ["Snowball", "Paradox"].entries()) for (const [w, col, dx] of [[2, BLUE, -4], [6, LEAD, 0]] as const) write(c, t, 46 + i * 26 + dx, 106 + i * 82 + dx * 0.5, 58, w, col, still);
}
function clock(c: Ctx, v: View) {
  const still = rng(77);
  // Exposure sheet laid on its side: a column per half second, a row per drawing.
  const x0 = 1250, w = 600, y0 = 44, n = v.loop.tracks.length + 1, rh = 13, h = n * rh; c.strokeStyle = "#7fa58d"; for (let i = 0; i <= 20; i++) { c.lineWidth = i % 2 ? 0.8 : 1.8; c.beginPath(); c.moveTo(x0 + i * 30, y0); c.lineTo(x0 + i * 30, y0 + h); c.stroke(); } for (let i = 0; i <= n; i++) { c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0 + i * rh); c.lineTo(x0 + w, y0 + i * rh); c.stroke(); }
  v.loop.tracks.forEach((_, i) => pull(c, straight([x0 + 4, y0 + i * rh + 7], [x0 + w - 4, y0 + i * rh + 7], 0), still, 3.6, SKINS[i % 5], false, 1)); const px = x0 + (v.tick / 600) * w; pull(c, straight([x0 + 2, y0 + (n - 1) * rh + 7], [px, y0 + (n - 1) * rh + 7], 0), still, 4.6, LEAD, false, 1); pull(c, straight([px, y0 - 9], [px, y0 + h + 9], 0), still, 3, RED, false, 1);
  write(c, (Math.max(0, 600 - v.tick) / 60).toFixed(1), x0 - 14, y0 + 30, 28, 3.4, LEAD, still, 1);
}
function foot(c: Ctx, v: View, r: Rng) {
  const still = rng(77);
  const cw = measure(v.caption, 20) + 90; blank(c, rect(W / 2 - cw / 2, 982, cw, 46)); write(c, v.caption, W / 2 - 26, 1012, 20, 3.6, LEAD, still, 0.5); blank(c, rect(290, 1034, 1340, 60));
  let total = 0; const size = 14, cell = keyList.map(([k, t]) => { const a = measure(k, size) + 24, at = total; total += a + measure(t, size) + 42; return { a, at }; }), k0 = (W - total + 26) / 2; keyList.forEach(([k, t, id], i) => { const x = k0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id], b = rect(x, 1042, cell[i].a, 27); if (on) hatch(c, b, 2.2, 6, r, RED, 2, 0.4); shape(c, b, still, 1.7, LEAD, 1, 2); write(c, k, x + cell[i].a / 2 - 1, 1063, size, 3, LEAD, still, 0.5); write(c, t, x + cell[i].a + 9, 1063, size, 2.7, LEAD, still); });
}
export const pencil: Style = { id: "pencil-test", name: "Pencil test", load, draw };
