// Knitwear. The valley is a jumper: a stitch chart worked in wool. Whatever moves is sewn on top.
import { W, H, R, rng, layer, put, fill, path, rect, ring, gear, starShape, scene, memo, takes, footing, FULL, FOOT, script, cliffs, ledges, roofs, room, ALL, spikes, sized, powder, hillside, launchPad, keyList, SCALE, type Ball, type Ctx, type Pt, type Rng, type Style, type View, type Frame } from "./kit.ts";
import { letters, measure } from "./lettering.ts";
const WOOL = { ground: [31, 82, 76], white: [240, 238, 230], mustard: [222, 164, 48], berry: [172, 42, 58], sky: [142, 190, 204], deep: [19, 55, 52], moss: [70, 128, 104], rose: [226, 150, 146] };
const rgb = (c: number[], k = 1, a = 1) => `rgba(${c.map((n) => Math.min(255, Math.round(n * k))).join()},${a})`;
const FELT = "#5b2f35", CREAM = "#f0eee6", BERRY = "#ac2a3a", MUST = "#dea430", SKY = "#8ebecc", OAK = "#c08a52";
const COLS = 200, ROWS = 135, CW = W / COLS, CH = H / ROWS;
const cloth: Record<string, Ctx> = {}; let pom: Record<string, HTMLCanvasElement> = {}, feltTex: HTMLCanvasElement;
const FONT: Record<string, string> = {
  S: "01110100011000001110000011000101110", N: "10001110011010110011100011000110001", O: "01110100011000110001100011000101110", W: "10001100011000110101101011101110001",
  B: "11110100011000111110100011000111110", A: "01110100011000111111100011000110001", L: "10000100001000010000100001000011111", P: "11110100011000111110100001000010000",
  R: "11110100011000111110101001001010001", D: "11110100011000110001100011000111110", X: "10001100010101000100010101000110001",
};
function chart(named: boolean) {
  const g: number[][][] = Array.from({ length: ROWS }, () => Array(COLS).fill(WOOL.ground));
  const set = (x: number, y: number, c: number[]) => { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) g[y][x] = c; };
  // Lice: the single white stitches of a Setesdal jumper, standing in for snowfall.
  for (let y = 1; y < 74; y += 4) for (let x = (y % 8 === 1 ? 1 : 4); x < COLS; x += 6) set(x, y, WOOL.white);
  // An eight pointed Selbu rose for the moon.
  const rose = (cx: number, cy: number, n: number, a: number[], b: number[]) => {
    for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
      const p = Math.abs(x), q = Math.abs(y), hi = Math.max(p, q), lo = Math.min(p, q);
      const petal = hi <= n && lo < hi && hi - lo <= Math.ceil(n * 0.56) && lo + hi <= n * 1.45 && lo >= 1;
      if (petal) set(cx + x, cy + y, (hi + lo) % 7 === 0 && hi > n * 0.4 ? b : a);
      else if (hi <= n + 1) set(cx + x, cy + y, WOOL.ground);
    }
  };
  rose(156, 28, 17, WOOL.mustard, WOOL.white); rose(18, 47, 9, WOOL.white, WOOL.berry); rose(98, 46, 8, WOOL.white, WOOL.sky);
  // Mountains step up two rows per stitch, like any chart with a slope in it.
  const peak = (cx: number, top: number, foot: number, body: number[], cap: number[], line: number[]) => {
    for (let y = top; y < foot; y++) { const w = Math.floor((y - top) * 0.86); for (let x = -w; x <= w; x++) {
      const e = w - Math.abs(x), snow = y - top < 8 + ((Math.abs(x) * 5) % 7);
      set(cx + x, y, e === 0 ? line : snow ? cap : (Math.abs(x) + y) % 8 === 0 || (Math.abs(x) - y + 800) % 8 === 0 ? line : body); } }
  };
  peak(60, 50, 104, WOOL.moss, WOOL.white, WOOL.deep); peak(136, 52, 104, WOOL.moss, WOOL.white, WOOL.deep); peak(186, 57, 104, WOOL.moss, WOOL.white, WOOL.deep);
  peak(26, 66, 106, WOOL.sky, WOOL.white, WOOL.ground); peak(98, 63, 106, WOOL.sky, WOOL.white, WOOL.ground); peak(163, 69, 106, WOOL.sky, WOOL.white, WOOL.ground);
  // Bands under the hills.
  for (let y = 95; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const m = x % 12, d = Math.abs(m - 6);
    if (y < 97) set(x, y, WOOL.white);
    else if (y < 110) { const t = y - 97; set(x, y, t > 0 && t < 11 && d <= Math.floor(((t - 1) % 4) * 0.9 + (t - 1) * 0.28) ? WOOL.deep : t === 11 && d === 0 ? WOOL.deep : WOOL.white); }
    else if (y < 112) set(x, y, WOOL.berry);
    else if (y < 119) { const k = Math.abs(((x + 5) % 10) - 5) + Math.abs(y - 115); set(x, y, k === 3 || k === 0 ? WOOL.white : WOOL.berry); }
    else if (y < 121) set(x, y, WOOL.berry);
    else set(x, y, y < 123 ? WOOL.mustard : WOOL.ground);
  }
  const word = (s: string, cx: number, cy: number, c: number[]) => { [...s].forEach((l, i) => { for (let k = 0; k < 35; k++) if (FONT[l][k] === "1") { const x = cx + i * 6 + (k % 5), y = cy + Math.floor(k / 5); set(x, y, c); } }); };
  if (!named) return g;
  for (let y = 2; y < 23; y++) for (let x = 2; x < 54; x++) set(x, y, y === 2 || y === 22 || x === 2 || x === 53 ? (x + y) % 2 ? WOOL.white : WOOL.berry : WOOL.berry);
  word("SNOWBALL", 4, 4, WOOL.white); word("PARADOX", 7, 13, WOOL.white);
  return g;
}
function knitUp(g: number[][][]) {
  const w = W * SCALE, h = H * SCALE, c = layer(), d = c.createImageData(w, h), cw = w / COLS, ch = h / ROWS, r = rng(3);
  const tone = Array.from({ length: ROWS * COLS }, () => r.in(0.93, 1.05));
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const col = Math.min(COLS - 1, Math.floor(X / cw)), u = X / cw - col, side = u < 0.5 ? 0 : 1, m = side ? 1 - u : u, row = Math.floor(Y / ch);
    let best = -1, bd = 0, bv = 0, bk = 0;
    for (let k = row - 1; k <= row; k++) {
      const v = (Y - k * ch) / ch; if (v < -0.02 || v > 1.62) continue;
      const axis = 0.15 + 0.24 * (v / 1.6), dist = (m - axis) / (0.215 - 0.05 * Math.abs(v - 0.8)); if (Math.abs(dist) > 1) continue;
      const z = Math.sqrt(1 - dist * dist) * Math.min(1, (v + 0.12) * 3.2) * Math.min(1, (1.66 - v) * 2.6) + (k === row ? 0.16 : 0);
      if (z > best) { best = z; bd = dist; bv = v; bk = k; }
    }
    const i = (Y * w + X) * 4, k = Math.max(0, Math.min(ROWS - 1, bk)), wool = g[k][col], s = side ? -bd : bd;
    let L = best < 0 ? 0.34 : 0.5 + 0.5 * Math.min(1, best) - 0.17 * s;
    if (best >= 0) L *= 0.92 + 0.13 * Math.sin(bv * 11 + bd * 3.1) + (r() - 0.5) * 0.14;
    L *= tone[k * COLS + col] * (0.97 + 0.05 * Math.sin(X * 0.004 + Math.sin(Y * 0.006) * 2));
    d.data[i] = wool[0] * L * 1.04; d.data[i + 1] = wool[1] * L * 1.04; d.data[i + 2] = wool[2] * L * 1.05; d.data[i + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  // Stray fibres catch the light all over the cloth.
  c.lineWidth = 0.55; for (let i = 0; i < 9000; i++) { const x = r.in(0, W), y = r.in(0, H), a = r.in(0, 6.3); c.strokeStyle = r() < 0.6 ? "rgba(255,255,255,.17)" : "rgba(0,20,20,.2)"; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7, x + Math.cos(a + 1) * r.in(6, 15), y + Math.sin(a + 1) * r.in(6, 15)); c.stroke(); }
  return c;
}
function shadow(c: Ctx, on: boolean, blur = 9, y = 6, x = 3) { c.shadowColor = on ? "rgba(4,22,22,.62)" : "transparent"; const k = c.getTransform().a; c.shadowBlur = on ? blur * k : 0; c.shadowOffsetX = x * k * +on; c.shadowOffsetY = y * k * +on; }
function felt(c: Ctx, p: Pt[], color: string, stitch: string | null = CREAM, raise = 6) {
  c.save(); shadow(c, true, raise * 1.5, raise); fill(c, p, color); shadow(c, false);
  path(c, p); c.clip(); c.globalAlpha = 0.5; const m = bounds(p); c.drawImage(feltTex, 0, 0, Math.min(512, m.w), Math.min(512, m.h), m.x, m.y, m.w, m.h);
  c.globalAlpha = 1; c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.16)"; c.translate(1.5, 2); path(c, p); c.stroke(); c.restore();
  if (stitch) blanket(c, p, stitch);
}
function bounds(p: Pt[]) { const x = Math.min(...p.map((q) => q[0])), y = Math.min(...p.map((q) => q[1])); return { x, y, w: Math.max(...p.map((q) => q[0])) - x, h: Math.max(...p.map((q) => q[1])) - y }; }
/** Blanket stitch: short bars worked in from the cut edge. */
function blanket(c: Ctx, p: Pt[], color: string, gap = 11, len = 7) {
  c.lineCap = "round"; let left = 5, area = 0; p.forEach(([x, y], i) => { const b = p[(i + 1) % p.length]; area += x * b[1] - b[0] * y; }); const s = Math.sign(area);
  for (const [dy, col] of [[1.2, "rgba(0,0,0,.35)"], [0, color]] as const) { c.strokeStyle = col; c.lineWidth = 2.1; c.beginPath(); left = 5;
    p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], d = Math.hypot(bx - ax, by - ay); if (d < 0.1) return; const ux = (bx - ax) / d, uy = (by - ay) / d; for (; left < d; left += gap) { const x = ax + ux * left, y = ay + uy * left + dy; c.moveTo(x - uy * s * 1.5, y + ux * s * 1.5); c.lineTo(x - uy * s * len + ux, y + ux * s * len + uy); } left -= d; }); c.stroke(); }
}
function yarn(c: Ctx, p: Pt[], color: string, w = 5) {
  c.save(); c.lineJoin = c.lineCap = "round"; shadow(c, true, 4, 4, 2); c.strokeStyle = color; c.lineWidth = w; path(c, p, false); c.stroke(); shadow(c, false);
  c.lineCap = "butt"; c.strokeStyle = "rgba(0,0,0,.26)"; c.lineWidth = w * 0.86; c.setLineDash([1.3, w * 0.75]); c.stroke(); c.setLineDash([]); c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = w * 0.22; c.translate(-w * 0.16, -w * 0.2); path(c, p, false); c.stroke(); c.restore();
}
function button(c: Ctx, x: number, y: number, r: number, color: string, thread = CREAM, turn = 0, holes = 4) {
  c.save(); c.translate(x, y); shadow(c, true, 5, 4, 2); c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); shadow(c, false);
  const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(0.45, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.35)"); c.fillStyle = g; c.fill();
  c.fillStyle = color; c.beginPath(); c.arc(0, 0, r * 0.74, 0, 7); c.fill(); c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1.4; c.stroke();
  c.rotate(turn); const q = r * 0.25; const at: Pt[] = holes === 4 ? [[-q, -q], [q, -q], [q, q], [-q, q]] : [[-q, 0], [q, 0]];
  c.fillStyle = "rgba(20,10,10,.75)"; for (const [a, b] of at) { c.beginPath(); c.arc(a, b, r * 0.13, 0, 7); c.fill(); }
  c.strokeStyle = thread; c.lineWidth = r * 0.14; c.lineCap = "round"; c.beginPath(); if (holes === 4) { c.moveTo(-q, -q); c.lineTo(q, q); c.moveTo(q, -q); c.lineTo(-q, q); } else { c.moveTo(-q, 0); c.lineTo(q, 0); } c.stroke(); c.restore();
}
function pompom(color: number[], seed: number, dark = 0.62) {
  const n = 104, el = document.createElement("canvas"); el.width = el.height = n * 1.5; const c = el.getContext("2d")!, r = rng(seed); c.scale(1.5, 1.5); c.translate(n / 2, n / 2); c.lineCap = "round";
  c.fillStyle = rgb(color, 0.55); c.beginPath(); c.arc(0, 0, 33, 0, 7); c.fill();
  for (let i = 0; i < 1500; i++) { // Short clipped ends, from the rim inwards.
    const t = 1 - i / 1500, a = r.in(0, 6.283), d = 39 * Math.sqrt(t) * r.in(0.9, 1.02), l = r.in(4, 8); const light = dark + (1 - t) * 0.3 + r.in(0, 0.22);
    const x = Math.cos(a) * d, y = Math.sin(a) * d; c.strokeStyle = rgb(color, light); c.lineWidth = r.in(1.3, 2.4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + r.near(0, 0.8)) * l, y + Math.sin(a + r.near(0, 0.8)) * l); c.stroke();
  }
  // Packed snow: a brighter crown, blue hollows and a few glints, all turning with the ball.
  for (const [a, d, s] of [[0.5, 17, 11], [2.7, 21, 9], [4.4, 13, 10], [5.6, 25, 7]]) { c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a + 1.2); c.strokeStyle = rgb([92, 134, 170], 1, 0.62); c.lineWidth = 4.6; c.beginPath(); c.arc(0, 0, s, 0.2, 2.6); c.stroke(); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 2.8, s, 0.3, 2.5); c.stroke(); c.restore(); }
  return el;
}
const tint = (c: number[], a = 0.5) => c.map((n) => n * (1 - a) + 250 * a);
const THREADS = ["#c9566a", "#d8952f", "#4f9a6c", "#7f62b8", "#d9683a"];
function fleece(c: Ctx, x: number, y: number, w: number, r: Rng, drop: number) {
  c.save(); shadow(c, true, 6, 5); const p: Pt[] = []; for (let i = 0; i <= w / 14; i++) p.push([x + (i / (w / 14)) * w, y + 1]); for (let i = Math.ceil(w / 17); i >= 0; i--) p.push([x + (i / Math.ceil(w / 17)) * w, y + drop + r.near(0, 7)]); fill(c, p, "#dcd9d0"); shadow(c, false);
  c.lineCap = "round"; for (let i = 0; i < w * 1.7; i++) { const q = r(), a = r.in(0, 6.3), xx = x + r.in(-3, w + 3), yy = y + 3 + q * drop * 1.05, k = r.in(0.84, 1.06) - q * 0.06; c.strokeStyle = rgb([240, 238, 231], k, 0.92); c.lineWidth = r.in(1.4, 2.8); c.beginPath(); c.arc(xx, yy, r.in(2.2, 5), a, a + r.in(1.5, 4)); c.stroke(); }
  c.restore();
}
const soft = (x: number, y: number, w: number, h: number, r = 14): Pt[] => [...ring(x + w - r, y + h - r, r, r, 6, 0, Math.PI / 2), ...ring(x + r, y + h - r, r, r, 6, Math.PI / 2, Math.PI), [x, y], [x + w, y]];
function stitchText(c: Ctx, s: string, x: number, y: number, size: number, w: number, color: string, align = 0) {
  c.lineCap = "round"; for (const [o, col] of [[1.3, "rgba(0,0,0,.45)"], [0, color]] as const) { c.strokeStyle = col; c.lineWidth = w; for (const st of letters(s, x, y + o, size, align)) { path(c, st, false); c.stroke(); } }
}
async function load() {
  const r = rng(12); feltTex = document.createElement("canvas"); feltTex.width = feltTex.height = 512; const t = feltTex.getContext("2d")!;
  for (let i = 0; i < 16000; i++) { const x = r.in(0, 512), y = r.in(0, 512), a = r.in(0, 6.3), l = r.in(3, 9); t.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.2)"; t.lineWidth = r.in(0.5, 1.2); t.beginPath(); t.moveTo(x, y); t.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); t.stroke(); }
  pom = { pure: pompom([246, 249, 252], 9, 0.72), hero: pompom([252, 252, 252], 1, 0.76), blue: pompom([64, 128, 178], 2), g0: pompom(tint([222, 150, 158]), 3, 0.72), g1: pompom(tint([226, 178, 92]), 4, 0.72), g2: pompom(tint([150, 196, 160]), 5, 0.72), g3: pompom(tint([176, 158, 206]), 6, 0.72), g4: pompom(tint([230, 146, 108]), 7, 0.72), pale: pompom([150, 186, 206], 8) };
}
const backdrop = () => { const named = room.z === 1; return (cloth[String(named)] ??= knitUp(chart(named))); };
function ground(c: Ctx) {
  const r = rng(12);
  for (const f of cliffs) { felt(c, [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, room.h + 30], [f.x, room.h + 30]], FELT, "#e3b7a8");
    // Little running stitches quilt the cloth.
    c.save(); path(c, rect(f.x + 14, f.y + 44, f.w - 28, 160)); c.clip(); c.strokeStyle = "rgba(240,205,190,.42)"; c.lineWidth = 2; c.lineCap = "round"; c.setLineDash([8, 9]); for (let x = f.x - 200; x < f.x + f.w; x += 58) { path(c, [[x, f.y + 30], [x + 230, f.y + 260]], false); c.stroke(); path(c, [[x + 230, f.y + 30], [x, f.y + 260]], false); c.stroke(); } c.restore();
    if (!f.ice) fleece(c, f.x - 4, f.y, f.w + 8, r, 25); }
  const ribbon = (x: number, y: number, w: number, h: number) => { c.save(); shadow(c, true, 6, 5); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#dff1f5"); g.addColorStop(0.35, "#8cc3d6"); g.addColorStop(0.6, "#a9d6e3"); g.addColorStop(1, "#6fa9c0"); c.fillStyle = g; c.fillRect(x, y, w, h); shadow(c, false); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1; for (let i = 0; i < w; i += 3) { c.globalAlpha = r.in(0.1, 0.7); c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); } c.restore(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.setLineDash([6, 6]); path(c, [[x + 4, y + 5], [x + w - 4, y + 5]], false); c.stroke(); path(c, [[x + 4, y + h - 5], [x + w - 4, y + h - 5]], false); c.stroke(); c.setLineDash([]); };
  for (const f of cliffs) if (f.ice) ribbon(f.x - 4, f.y, f.w + 8, 30);
  for (const f of ledges) { felt(c, soft(f.x, f.y, f.w, 50, 24), FELT, "#e3b7a8"); if (f.ice) ribbon(f.x - 4, f.y, f.w + 8, 26); else fleece(c, f.x - 4, f.y, f.w + 8, r, 20); }
  for (const roof of roofs) ribbon(roof.x, roof.y - 34, roof.w, 34);
  for (const roof of roofs) for (let x = roof.x + 24; x < roof.x + roof.w; x += 46) button(c, x, roof.y - 17, 6, "#fff", "#6fa9c0", 0.3, 2);
  // Felt firs with a running stitch down the middle.
  if (room.z === 1) for (const [x, y, h] of [[815, 962, 150], [1120, 968, 175], [1052, 985, 120], [1630, 842, 170]]) { for (let i = 0; i < 3; i++) { const yy = y - h * 0.28 * i, w = h * (0.34 - i * 0.075); felt(c, [[x, yy - h * 0.46], [x + w, yy], [x - w, yy]], ["#2f6a50", "#37785a", "#408766"][i], "#d8e6cf", 4); } button(c, x, y - h * 1.03, 8, MUST, CREAM, 0, 2); }
}
function ball(c: Ctx, f: Frame, k: string, n: number) {
  const z = R * 2.62;
  if (f.dash) for (let i = 0; i < 5; i++) yarn(c, [[f.x - 12, f.y - 14 + i * 7], [f.x - 56 - (i % 2) * 22, f.y - 14 + i * 7 + (i % 2 ? 3 : -3)]], CREAM, 3.4);
  c.save(); c.translate(f.x, f.y); c.fillStyle = "rgba(4,24,24,.4)"; c.beginPath(); c.ellipse(4, 7, R + 2, R + 1, 0, 0, 7); c.fill(); c.save(); c.rotate(f.spin); c.drawImage(pom[k], -z / 2, -z / 2, z, z); c.restore();
  const g = c.createRadialGradient(-7, -9, 2, 0, 0, R + 4); g.addColorStop(0, "rgba(255,255,255,.35)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(30,20,40,.32)"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R + 3, 0, 7); c.fill();
  // A knitted scarf stays level while the pompom rolls behind it. The tails lift with speed.
  if (k === "hero" || n) { const BERRY = n ? THREADS[(n - 1) % 5] : "#c4202f"; c.restore(); const up = f.ground >= 0 ? 0 : Math.max(-10, Math.min(12, f.vy * 0.02)); for (const [dx, dy] of [[-15, 24], [-4, 27]]) yarn(c, [[f.x - 12, f.y + 8], [f.x - 17 + dx * 0.4, f.y + 15 - up * 0.5], [f.x - 14 + dx, f.y + dy - up * 1.6]], BERRY, 7); yarn(c, [[f.x - 19, f.y + 3], [f.x - 10, f.y + 8], [f.x + 1, f.y + 10], [f.x + 12, f.y + 8], [f.x + 20, f.y + 2]], BERRY, 8); c.save(); c.translate(f.x, f.y); }
  if (n) { c.fillStyle = CREAM; c.beginPath(); c.arc(0, -4, 10, 0, 7); c.fill(); stitchText(c, String(n), 0, 2, 12, 2.8, "#4a1f27", 0.5); } c.restore();
}
function spring(c: Ctx, x: number, y: number, on: boolean, hit: number) {
  const h = on ? 30 + 24 * Math.exp(-hit / 6) * Math.cos(hit * 0.7) : 14, p: Pt[] = []; for (let i = 0; i <= 60; i++) p.push([x + Math.sin((i / 60) * Math.PI * 9) * 21, y + 44 - (i / 60) * h]);
  yarn(c, p, on ? MUST : "#9a8f86", 6); felt(c, soft(x - 34, y + 32 - h, 68, 13, 6), on ? BERRY : "#6d5a57", CREAM, 3);
}
function draw(c: Ctx, v: View) {
  const s = scene(v); memo(c, "knit", 0, FULL, (c) => put(c, backdrop()));
  for (const b of hillside(v.time, (x) => 772 + Math.sin(x * 0.004) * 6)) { c.save(); c.globalAlpha = 0.6; sized(c, b, () => ball(c, b, "pure", 0)); c.restore(); }
  // Ten buttons down the placket. One comes undone each second.
  const sec = Math.floor(v.tick / 60);
  memo(c, "knit-buttons", sec, [1240, 10, 670, 110], (c) => {
  felt(c, soft(1262, 34, 626, 62, 12), BERRY, CREAM); for (let i = 0; i < 10; i++) { const x = 1296 + i * 47, done = v.tick / 60 >= i + 1, now = Math.floor(v.tick / 60) === i; if (done) { c.strokeStyle = "rgba(40,6,14,.75)"; c.lineWidth = 4; path(c, [[x - 11, 65], [x + 11, 65]], false); c.stroke(); c.strokeStyle = CREAM; c.lineWidth = 1.6; for (let j = -10; j < 12; j += 4) { path(c, [[x + j, 60], [x + j, 70]], false); c.stroke(); } } else if (!now) button(c, x, 65, 17, MUST, BERRY, 0); }
  });
  if (sec < 10) button(c, 1296 + sec * 47, 65, 17, MUST, BERRY, (v.tick % 60) * 0.1);
  stitchText(c, (Math.max(0, 600 - v.tick) / 60).toFixed(1), 1866, 77, 25, 4.4, CREAM, 1);
  c.save(); c.scale(room.z, room.z); memo(c, "knit-ground", 0, ALL, ground);
  // Basting thread marks where each echo will go.
  memo(c, "knit-routes", takes(v), ALL, (c) => {
  const thread = ["#de969e", "#e2b25c", "#a9d0ae", "#c0aee0", "#ee9f78"]; c.lineCap = "round"; c.lineWidth = 2.6; c.setLineDash([8, 10]); v.loop.tracks.forEach((t, i) => { c.strokeStyle = thread[i % 5]; c.beginPath(); for (let j = 0; j < 601; j += 4) { const a = t[j]; if (j) c.lineTo(a.x, a.y); else c.moveTo(a.x, a.y); } c.stroke(); }); c.setLineDash([]);
  });
  for (const w of s.winds) { if (w.on) for (let i = 0; i < 5; i++) { const p: Pt[] = [], tall = w.y - w.top; for (let j = 0; j < 22; j++) p.push([w.x - 53 + i * 26 + Math.sin(j * 0.55 + v.time * 5 + i) * 9, w.y - 6 - ((j * 13 + v.time * 160 + i * 70) % tall)]); const cutAt = p.findIndex((q, j) => j && q[1] > p[j - 1][1]); yarn(c, cutAt > 1 ? p.slice(0, cutAt) : p, CREAM, 3.6); }
  felt(c, soft(w.x - 67, w.y - 13, 134, 14, 6), w.on ? SKY : "#6d5a57", CREAM, 3); }
  // The belt is a zip, always closing to the right.
  for (const b of s.belts) { c.fillStyle = "#e9dfcf"; c.fillRect(b.x, b.y - 4, b.w, 36); for (let i = 0; i < b.w / 10; i++) { const x = b.x + 2 + ((i * 10 + v.time * 82) % (b.w - 6)); c.fillStyle = "#b98d3a"; c.fillRect(x, b.y + 2, 5, 12); c.fillStyle = "#e6c06a"; c.fillRect(x + 4, b.y + 11, 5, 12); } c.strokeStyle = BERRY; c.lineWidth = 2; c.setLineDash([6, 5]); for (const y of [b.y - 2, b.y + 28]) { path(c, [[b.x + 3, y], [b.x + b.w - 3, y]], false); c.stroke(); } c.setLineDash([]); }
  for (const m of s.springs) { spring(c, m.x, m.y, m.on, m.hit); for (const a of launchPad(m, v.time).arrows) { c.globalAlpha = a.a; felt(c, a.p, m.on ? MUST : "#8c9a96", "#2a1418", 1); c.globalAlpha = 1; } }
  for (const t of s.trams) { const { mid, cy } = t; yarn(c, t.cable, CREAM, 5); yarn(c, [[t.x + 14, t.y + 4], [mid, cy], [t.x + 176, t.y + 4]], MUST, 4); button(c, mid, cy, 14, OAK); felt(c, soft(t.x, t.y, 190, 44, 16), BERRY); for (let i = 0; i < 4; i++) button(c, t.x + 34 + i * 41, t.y + 23, 9, MUST, BERRY, 0, 2); }
  for (const l of s.lifts) { const m = l.x + l.w / 2; for (const x of [l.x + 12, l.x + l.w - 12]) yarn(c, [[x, l.head], [x, l.y + 6]], "#c9b9ae", 4); felt(c, soft(l.x, l.y, l.w, 26, 8), l.on ? MUST : "#6d5a57", CREAM, 4); c.fillStyle = CREAM; c.beginPath(); c.moveTo(m - 12, l.y + 19); c.lineTo(m, l.y + 7); c.lineTo(m + 12, l.y + 19); c.fill(); }
  for (const b of s.planks) if (b.on) felt(c, soft(b.x, b.y, b.w, 18, 4), b.i % 2 ? MUST : BERRY, null, 3); else { c.strokeStyle = CREAM; c.lineWidth = 2.4; c.setLineDash([5, 5]); path(c, rect(b.x + 1, b.y + 2, b.w - 2, 13)); c.stroke(); c.setLineDash([]); }
  memo(c, "knit-props", [...s.doors, ].map((d) => d.open).join() + [...s.plates, ...s.nests, ...s.stars].map((q) => q.on).join(), ALL, (c) => {
  for (const d of s.doors) { const col = d.blue ? "#3f7fae" : BERRY; const arch = (w: number, h: number): Pt[] => [[d.x - w, d.y - 1], ...ring(d.x, d.y - h + w, w, w, 13, Math.PI, Math.PI * 2), [d.x + w, d.y - 1]]; felt(c, arch(40, 108), CREAM, col); if (d.open) { felt(c, arch(27, 90), "#f6c64f", null, 1); const g = c.createRadialGradient(d.x, d.y - 40, 4, d.x, d.y - 40, 90); g.addColorStop(0, "rgba(255,226,130,.65)"); g.addColorStop(1, "rgba(255,226,130,0)"); c.fillStyle = g; c.fillRect(d.x - 90, d.y - 130, 180, 130); } else { felt(c, arch(27, 90), col, CREAM, 2); button(c, d.x + 15, d.y - 26, 5, MUST, CREAM, 0, 2); }
    button(c, d.x, d.y - 84, 17, "#fbfaf5", "transparent"); c.fillStyle = "#fbfaf5"; c.beginPath(); c.arc(d.x, d.y - 84, 12, 0, 7); c.fill(); c.strokeStyle = "#35201f"; c.lineWidth = 2.6; path(c, [[d.x, d.y - 93], [d.x, d.y - 84], [d.x + 6, d.y - 80]], false); c.stroke(); }
  for (const p of s.plates) felt(c, soft(p.x - 45, p.y - (p.on ? 5 : 11), 90, p.on ? 9 : 14, 5), p.on ? MUST : BERRY, CREAM, 2);
  for (const n of s.nests) { for (let i = 0; i < 4; i++) { const w = 54 - i * 3; yarn(c, Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI; return [n.x - Math.cos(a) * w, n.y - 7 + i * 6 + Math.sin(a) * 3] as Pt; }), i === 0 && n.on ? MUST : ["#8c6a50", "#77543d", "#8c6a50", "#6b4933"][i], 7); } }
  for (const t of s.stars) { c.strokeStyle = CREAM; c.lineWidth = 2.6; c.setLineDash([2, 10]); path(c, [[t.x, t.y - 76], [t.x, t.y + 76]], false); c.stroke(); c.setLineDash([]); felt(c, starShape(t.x, t.y, t.on ? 40 : 32, 5, 0.52), t.on ? MUST : "#7d9c92", CREAM, t.on ? 7 : 3); button(c, t.x, t.y, 8, t.on ? BERRY : "#cfd8d2", CREAM, 0, 2); }
  });
  for (const g of s.cogs) { yarn(c, [[g.x, g.y - 60], [g.x, g.y - 2]], "#d6c3a8", 5); felt(c, gear(g.x, g.y - 62, 29, 9, g.on ? v.time * 1.6 : 0.2), g.on ? MUST : "#8b7a72", CREAM, 4); button(c, g.x, g.y - 62, 12, OAK, CREAM, g.on ? v.time * 1.6 : 0.2); }
  for (const b of s.bells) { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; yarn(c, [[b.x + 37, b.y], [b.x + 37, b.y - 104], [b.x + 26, b.y - 113], [b.x, b.y - 110]], "#d6c3a8", 6); c.save(); c.translate(b.x, b.y - 108); c.rotate(a); yarn(c, [[0, 0], [0, 14]], BERRY, 4); shadow(c, true, 6, 5); const g = c.createRadialGradient(-8, 26, 3, 0, 36, 27); g.addColorStop(0, "#fff6cf"); g.addColorStop(0.3, "#eec254"); g.addColorStop(1, "#8a5d17"); c.fillStyle = g; c.beginPath(); c.arc(0, 35, 23, 0, 7); c.fill(); shadow(c, false); c.strokeStyle = "#5b3b0c"; c.lineWidth = 3; path(c, [[-22, 38], [22, 38]], false); c.stroke(); c.lineWidth = 5; path(c, [[0, 42], [0, 55]], false); c.stroke(); c.fillStyle = "#5b3b0c"; c.beginPath(); c.arc(0, 43, 4, 0, 7); c.fill(); c.restore(); if (b.on) { c.strokeStyle = CREAM; c.lineWidth = 3; for (const k of [-1, 1]) { c.beginPath(); c.arc(b.x, b.y - 72, 34, k > 0 ? -0.5 : Math.PI - 0.5, k > 0 ? 0.5 : Math.PI + 0.5); c.stroke(); } } }
  // Organza strip to dash through, knitting needles to keep away from.
  for (const g of s.glass) if (!g.broken) { c.save(); shadow(c, true, 6, 4); c.fillStyle = "rgba(170,222,238,.86)"; c.fillRect(g.x - 12, g.top, 24, g.bottom - g.top); shadow(c, false); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; for (let y = g.top; y < g.bottom; y += 4) { path(c, [[g.x - 12, y], [g.x + 12, y]], false); c.stroke(); } c.strokeStyle = "#fff"; c.lineWidth = 3; for (let y = g.top + 28; y < g.bottom; y += 40) { path(c, [[g.x + 6, y - 7], [g.x - 5, y], [g.x + 6, y + 7]], false); c.stroke(); } c.restore(); } else { const z = rng(6); for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), x = g.x - z.in(0, 7) * a * 0.45, y = Math.min(g.bottom - 4, g.top + z.in(10, 200) + a * a * 0.12); c.save(); c.translate(x, y); c.rotate(z() * 3 + a * 0.03); c.fillStyle = "rgba(180,228,242,.9)"; c.fillRect(-7, -5, z.in(8, 16), 9); c.restore(); } }
  // Spikes: scarlet felt on a dark backing, tips bleached white. Nothing friendly is this shape or this red.
  if (s.thorns.length) memo(c, "knit-spikes", 0, ALL, (c) => { for (const b of s.thorns) for (const p of spikes(b)) {
    c.save(); shadow(c, true, 6, 5); c.lineJoin = "miter"; c.miterLimit = 6; c.strokeStyle = c.fillStyle = "#1d0a10"; c.lineWidth = 8; path(c, p); c.stroke(); c.fill(); shadow(c, false); c.restore();
    felt(c, p, "#ee2b33", null, 1); c.fillStyle = "#fff"; c.strokeStyle = "rgba(255,190,180,.9)"; c.lineWidth = 2;
    p.forEach((q, i) => { const a = p[(i + p.length - 1) % p.length], b2 = p[(i + 1) % p.length]; if (p.length > 3 && (Math.abs(q[0] - b.x) < 12 && q[1] > b.top && q[1] < b.bottom)) return; if (p.length === 3 && i !== 1) return; const t = 0.36; fill(c, [q, [q[0] + (a[0] - q[0]) * t, q[1] + (a[1] - q[1]) * t], [q[0] + (b2[0] - q[0]) * t, q[1] + (b2[1] - q[1]) * t]], "#fff"); });
  } });
  for (const h of s.halos) { yarn(c, [[h.x, h.head], [h.x, h.y - 27]], "#d6c3a8", 5); if (h.pinned) { c.save(); shadow(c, true, 6, 5); c.lineWidth = 9; c.strokeStyle = "#d9a86a"; c.beginPath(); c.arc(h.x, h.y, 27, 0, 7); c.stroke(); shadow(c, false); c.lineWidth = 1.4; c.strokeStyle = "#8b5b2b"; c.beginPath(); c.arc(h.x, h.y, 26, 0, 7); c.stroke(); c.fillStyle = "#c9a23e"; c.fillRect(h.x - 6, h.y - 37, 12, 9); c.restore(); } else { c.strokeStyle = h.near ? "#ffd76a" : CREAM; c.lineWidth = h.near ? 5 : 3.4; c.setLineDash([11, 11]); c.beginPath(); c.arc(h.x, h.y, 112, 0, 7); c.stroke(); c.setLineDash([]); } }
  for (const f of s.balls) if (f.rope) yarn(c, [[f.rope.x, f.rope.y + 26], [f.x, f.y]], MUST, 5.5);
  for (const f of s.shelves) { felt(c, soft(f.x, f.y, f.w, 22, 9), CREAM, SKY); }
  c.fillStyle = "#fff"; for (const [x, y, z] of powder(v)) { c.beginPath(); c.arc(x, y, z, 0, 7); c.fill(); }
  s.blues.forEach((f) => ball(c, f, "pale", 0)); s.echoes.forEach((f, i) => sized(c, f, () => ball(c, f, "g" + (i % 5), i + 1))); if (s.twin) ball(c, s.twin, "blue", 0); sized(c, s.hero, () => ball(c, s.hero, "hero", 0));
  const y = s.hero.y - 58 + Math.sin(v.time * 4) * 3; felt(c, [[s.hero.x - 12, y - 4], [s.hero.x + 12, y - 4], [s.hero.x, y + 12]], MUST, null, 3);
  c.restore();
  memo(c, "knit-foot", footing(v), FOOT, (c) => {
  const cw = measure(v.caption, 18) + 56; felt(c, soft(W / 2 - cw / 2, 984, cw, 44, 10), CREAM, BERRY); stitchText(c, v.caption, W / 2, 1013, 18, 2.9, "#7a2230", 0.5);
  let total = 0; const size = 14, cell = keyList.map(([k, n]) => { const a = measure(k, size) + 22, at = total; total += a + measure(n, size) + 38; return { a, at }; }), x0 = (W - total + 26) / 2; keyList.forEach(([k, n, id], i) => { const x = x0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id]; felt(c, soft(x, 1043, cell[i].a, 28, 6), on ? MUST : CREAM, null, 2); stitchText(c, k, x + cell[i].a / 2, 1064, size, 2.5, "#4a1f27", 0.5); stitchText(c, n, x + cell[i].a + 8, 1064, size, 2.4, "#fffdf6"); });
  });
}
export const knit: Style = { id: "knitwear", name: "Knitwear", load, draw };
