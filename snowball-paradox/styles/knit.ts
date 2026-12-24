// Knitwear. The valley is a jumper: a stitch chart worked in wool. Whatever moves is sewn on top.
import { around, routes, lightBox, W, H, R, rng, layer, put, fill, path, rect, ring, gear, starShape, scene, memo, takes, footing, FULL, FOOT, script, cliffs, ledges, roofs, room, ALL, spikes, hung, adrift, goggles, collar, halves, sized, powder, hillside, launchPad, racing, bowl, nestShape, ribbon, SCALE, type Pad, type Scene, type Ball, type Ctx, type Pt, type Rng, type Style, type Ui, type View, type Frame, type Box } from "./kit.ts";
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
/** A colour let down towards the ground wool. */
const quiet = (c: number[], k: number) => c.map((v, i) => WOOL.ground[i] + (v - WOOL.ground[i]) * k);
function chart(named: boolean) {
  const g: number[][][] = Array.from({ length: ROWS }, () => Array(COLS).fill(WOOL.ground));
  const set = (x: number, y: number, c: number[]) => { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) g[y][x] = c; };
  // Lice: the single white stitches of a Setesdal jumper, standing in for snowfall.
  // Few and faint, so the room in front is what the eye rests on.
  for (let y = 3; y < 62; y += 10) for (let x = (y % 20 === 3 ? 6 : 14); x < COLS; x += 16) set(x, y, quiet(WOOL.white, 0.5));
  // An eight pointed Selbu rose for the moon.
  const rose = (cx: number, cy: number, n: number, a: number[], b: number[]) => {
    for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
      const p = Math.abs(x), q = Math.abs(y), hi = Math.max(p, q), lo = Math.min(p, q);
      const petal = hi <= n && lo < hi && hi - lo <= Math.ceil(n * 0.56) && lo + hi <= n * 1.45 && lo >= 1;
      if (petal) set(cx + x, cy + y, (hi + lo) % 7 === 0 && hi > n * 0.4 ? b : a);
      else if (hi <= n + 1) set(cx + x, cy + y, WOOL.ground);
    }
  };
  rose(156, 28, 17, quiet(WOOL.mustard, 0.8), quiet(WOOL.mustard, 0.5)); rose(18, 47, 9, quiet(WOOL.white, 0.42), quiet(WOOL.white, 0.25)); rose(98, 46, 8, quiet(WOOL.white, 0.36), quiet(WOOL.white, 0.2));
  // Mountains step up two rows per stitch, like any chart with a slope in it.
  const peak = (cx: number, top: number, foot: number, body: number[], cap: number[], line: number[]) => {
    for (let y = top; y < foot; y++) { const w = Math.floor((y - top) * 0.86); for (let x = -w; x <= w; x++) {
      const e = w - Math.abs(x), snow = y - top < 8 + ((Math.abs(x) * 5) % 7);
      set(cx + x, y, e === 0 ? line : snow ? cap : (Math.abs(x) + y) % 8 === 0 || (Math.abs(x) - y + 800) % 8 === 0 ? line : body); } }
  };
  const [moss, snow, lake] = [quiet(WOOL.moss, 0.42), quiet(WOOL.white, 0.5), quiet(WOOL.sky, 0.36)];
  peak(60, 50, 104, moss, snow, moss); peak(136, 52, 104, moss, snow, moss); peak(186, 57, 104, moss, snow, moss);
  peak(26, 66, 106, lake, snow, lake); peak(98, 63, 106, lake, snow, lake); peak(163, 69, 106, lake, snow, lake);
  // Bands under the hills.
  const pale = quiet(WOOL.white, 0.62), wine = [118, 38, 52];
  for (let y = 95; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const m = x % 12, d = Math.abs(m - 6);
    if (y < 97) set(x, y, pale);
    else if (y < 110) { const t = y - 97; set(x, y, t > 0 && t < 11 && d <= Math.floor(((t - 1) % 4) * 0.9 + (t - 1) * 0.28) ? WOOL.deep : t === 11 && d === 0 ? WOOL.deep : pale); }
    else if (y < 112) set(x, y, wine);
    else if (y < 119) { const k = Math.abs(((x + 5) % 10) - 5) + Math.abs(y - 115); set(x, y, k === 3 || k === 0 ? pale : wine); }
    else if (y < 121) set(x, y, wine);
    else set(x, y, y < 123 ? WOOL.mustard : WOOL.ground);
  }
  const word = (s: string, cx: number, cy: number, c: number[]) => { [...s].forEach((l, i) => { for (let k = 0; k < 35; k++) if (FONT[l][k] === "1") { const x = cx + i * 6 + (k % 5), y = cy + Math.floor(k / 5); set(x, y, c); } }); };
  if (!named) return g;
  for (let y = 2; y < 23; y++) for (let x = 2; x < 54; x++) set(x, y, y === 2 || y === 22 || x === 2 || x === 53 ? (x + y) % 2 ? WOOL.white : WOOL.berry : WOOL.berry);
  word("SNOWBALL", 4, 4, WOOL.white); word("PARADOX", 7, 13, WOOL.white);
  return g;
}
/** One V of wool, worked out once: how much light each spot of a stitch catches, and which row its strand belongs to (0 its own, 1 the row above, -1 the gap between strands). */
const FINEST = 128, LIGHT = new Float32Array(FINEST * FINEST), STRAND = new Int8Array(FINEST * FINEST);
for (let j = 0; j < FINEST; j++) for (let i = 0; i < FINEST; i++) {
  const f = (i + 0.5) / FINEST, v = (j + 0.5) / FINEST, side = f < 0.5 ? 0 : 1, m = side ? 1 - f : f; let best = -1, bd = 0, bv = 0, up = -1;
  for (let k = 1; k >= 0; k--) {
    const q = v + k; if (q > 1.62) continue;
    const axis = 0.15 + 0.24 * (q / 1.6), dist = (m - axis) / (0.215 - 0.05 * Math.abs(q - 0.8)); if (Math.abs(dist) > 1) continue;
    const z = Math.sqrt(1 - dist * dist) * Math.min(1, (q + 0.12) * 3.2) * Math.min(1, (1.66 - q) * 2.6) + (k ? 0 : 0.16);
    if (z > best) { best = z; bd = dist; bv = q; up = k; }
  }
  LIGHT[j * FINEST + i] = up < 0 ? 0.34 : (0.5 + 0.5 * Math.min(1, best) - 0.17 * (side ? -bd : bd)) * (0.92 + 0.13 * Math.sin(bv * 11 + bd * 3.1)); STRAND[j * FINEST + i] = up;
}
/** Where on a stitch a point falls. u counts columns, v counts rows down. */
const spot = (u: number, v: number) => Math.floor((v - Math.floor(v)) * FINEST) * FINEST + Math.floor((u - Math.floor(u)) * FINEST);
function knitUp(g: number[][][]) {
  const w = W * SCALE, h = H * SCALE, c = layer(), d = c.createImageData(w, h), cw = w / COLS, ch = h / ROWS, r = rng(3), px = d.data;
  const tone = Array.from({ length: ROWS * COLS }, () => r.in(0.93, 1.05)), cols = Array.from({ length: w }, (_, X) => Math.min(COLS - 1, Math.floor(X / cw))), across = cols.map((_, X) => spot(X / cw, 0)), sway = cols.map((_, X) => [Math.sin(X * 0.004), Math.cos(X * 0.004)]);
  const grit = Float32Array.from({ length: 8192 }, () => 1 + (r() - 0.5) * 0.14);
  for (let Y = 0, i = 0; Y < h; Y++) {
    const row = Math.floor(Y / ch), down = spot(0, Y / ch), t = Math.sin(Y * 0.006) * 2, ts = 0.05 * Math.sin(t), tc = 0.05 * Math.cos(t), from = Math.floor(r() * 8192);
    for (let X = 0; X < w; X++, i += 4) {
      const col = cols[X], q = down + across[X], up = STRAND[q], k = up < 0 ? 0 : Math.max(0, Math.min(ROWS - 1, row - up)), wool = g[k][col];
      const L = LIGHT[q] * grit[(from + X) & 8191] * tone[k * COLS + col] * (0.97 + sway[X][0] * tc + sway[X][1] * ts) * 1.04;
      px[i] = wool[0] * L; px[i + 1] = wool[1] * L; px[i + 2] = wool[2] * L * 1.01; px[i + 3] = 255;
    }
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
function pompom(color: number[], seed: number, dark = 0.62, snow = true) {
  const n = 104, el = document.createElement("canvas"); el.width = el.height = n * 1.5; const c = el.getContext("2d")!, r = rng(seed); c.scale(1.5, 1.5); c.translate(n / 2, n / 2); c.lineCap = "round";
  c.fillStyle = rgb(color, 0.55); c.beginPath(); c.arc(0, 0, 33, 0, 7); c.fill();
  for (let i = 0; i < 1500; i++) { // Short clipped ends, from the rim inwards.
    const t = 1 - i / 1500, a = r.in(0, 6.283), d = 39 * Math.sqrt(t) * r.in(0.9, 1.02), l = r.in(4, 8); const light = dark + (1 - t) * 0.3 + r.in(0, 0.22);
    const x = Math.cos(a) * d, y = Math.sin(a) * d; c.strokeStyle = rgb(color, light); c.lineWidth = r.in(1.3, 2.4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + r.near(0, 0.8)) * l, y + Math.sin(a + r.near(0, 0.8)) * l); c.stroke();
  }
  // Packed snow: a brighter crown, blue hollows and a few glints, all turning with the ball.
  if (snow) for (const [a, d, s] of [[0.5, 17, 11], [2.7, 21, 9], [4.4, 13, 10], [5.6, 25, 7]]) { c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a + 1.2); c.strokeStyle = rgb([92, 134, 170], 1, 0.62); c.lineWidth = 4.6; c.beginPath(); c.arc(0, 0, s, 0.2, 2.6); c.stroke(); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 2.8, s, 0.3, 2.5); c.stroke(); c.restore(); }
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
  bobble = { on: pompom([255, 196, 70], 11, 0.8, false), off: pompom([150, 128, 118], 12, 0.6, false), red: pompom([214, 44, 62], 13, 0.62, false), blue: pompom([86, 160, 214], 14, 0.62, false) };
  pom = { pure: pompom([246, 249, 252], 9, 0.72), hero: pompom([252, 252, 252], 1, 0.76), blue: pompom([64, 128, 178], 2), g0: pompom(tint([222, 150, 158]), 3, 0.72), g1: pompom(tint([226, 178, 92]), 4, 0.72), g2: pompom(tint([150, 196, 160]), 5, 0.72), g3: pompom(tint([176, 158, 206]), 6, 0.72), g4: pompom(tint([230, 146, 108]), 7, 0.72), pale: pompom([150, 186, 206], 8) };
  // Both jumpers, with and without the name, and the three nests are ready before anybody needs them.
  for (const named of [true, false]) cloth[String(named)] ??= knitUp(chart(named)); cuff(1, false); cuff(2, false); cuff(1, true);
}
const backdrop = () => { const named = room.title; return (cloth[String(named)] ??= knitUp(chart(named))); };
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
  if (room.level.name === "Everything at Once") for (const [x, y, h] of [[815, 962, 150], [1120, 968, 175], [1052, 985, 120], [1630, 842, 170]]) { for (let i = 0; i < 3; i++) { const yy = y - h * 0.28 * i, w = h * (0.34 - i * 0.075); felt(c, [[x, yy - h * 0.46], [x + w, yy], [x - w, yy]], ["#2f6a50", "#37785a", "#408766"][i], "#d8e6cf", 4); } button(c, x, y - h * 1.03, 8, MUST, CREAM, 0, 2); }
}
function ball(c: Ctx, f: Ball, k: string, n: number) {
  const z = R * 2.62;
  if (f.rush > 0.05) for (let i = 0; i < 5; i++) yarn(c, [[f.x - 12 * f.go, f.y - 14 + i * 7], [f.x - f.go * (12 + (46 + (i % 2) * 22) * f.rush), f.y - 14 + i * 7 + (i % 2 ? 3 : -3)]], CREAM, 3.4);
  c.save(); c.translate(f.x, f.y); c.fillStyle = "rgba(4,24,24,.4)"; c.beginPath(); c.ellipse(4, 7, R + 2, R + 1, 0, 0, 7); c.fill(); c.save(); c.rotate(f.spin); c.drawImage(pom[k], -z / 2, -z / 2, z, z); c.restore();
  const g = c.createRadialGradient(-7, -9, 2, 0, 0, R + 4); g.addColorStop(0, "rgba(255,255,255,.35)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(30,20,40,.32)"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R + 3, 0, 7); c.fill();
  if (n) { c.fillStyle = CREAM; c.beginPath(); c.arc(0, -4, 10, 0, 7); c.fill(); stitchText(c, String(n), 0, 2, 12, 2.8, "#4a1f27", 0.5); } c.restore();
}
/** A long knitted scarf with a fringe, and goggles of felt with a boiled-sweet lens. */
function dressed(c: Ctx, f: Ball, color: string, plain: boolean, paint: () => void) {
  if (f.tail) { const p = f.tail, n = p.length - 1, a = Math.atan2(p[n][1] - p[n - 1][1], p[n][0] - p[n - 1][0]); for (const d of [-0.5, 0, 0.5]) yarn(c, [p[n], [p[n][0] + Math.cos(a + d) * 12, p[n][1] + Math.sin(a + d) * 12]], CREAM, 3.4); yarn(c, p, color, 11); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3; c.lineCap = "butt"; c.setLineDash([3, 13]); path(c, p, false); c.stroke(); c.setLineDash([]); }
  paint(); c.save(); c.translate(f.x, f.y); yarn(c, collar(f), color, 8);
  if (plain) { const g = goggles(f); fill(c, g.strap, "#3a1a24"); c.save(); shadow(c, true, 4, 2); fill(c, g.frame, "#3a1a24"); c.restore(); const q = c.createLinearGradient(0, -16, 0, 6); q.addColorStop(0, "#ffd45e"); q.addColorStop(0.55, "#f0843a"); q.addColorStop(1, "#b62b48"); fill(c, g.lens, q); c.save(); path(c, g.lens); c.clip(); fill(c, g.glint, "rgba(255,255,255,.8)"); c.restore(); c.strokeStyle = CREAM; c.lineWidth = 1.3; c.setLineDash([2.6, 2.6]); path(c, g.frame); c.stroke(); c.setLineDash([]); }
  c.restore();
}
type Wool = { u: number; v: number; wool: (row: number, col: number) => number[]; light: number } | null;
const FINE = 3, sewn = new Map<string, HTMLCanvasElement>();
/** Knits any shape: `map` says which stitch covers each point, or nothing outside it. Kept once made. */
function knitted(name: string, w: number, h: number, map: (x: number, y: number) => Wool) {
  const had = sewn.get(name); if (had) return had;
  const el = document.createElement("canvas"); el.width = Math.ceil(w * FINE); el.height = Math.ceil(h * FINE); const c = el.getContext("2d")!, d = c.createImageData(el.width, el.height), r = rng(el.width + el.height * 7);
  for (let Y = 0; Y < el.height; Y++) for (let X = 0; X < el.width; X++) {
    let R = 0, G = 0, B = 0, n = 0; // Two samples a side keep the edges smooth.
    for (const [a, b] of [[0.25, 0.25], [0.75, 0.75], [0.25, 0.75], [0.75, 0.25]]) { const q = map((X + a) / FINE, (Y + b) / FINE); if (!q) continue; const o = spot(q.u, q.v), z = q.wool(Math.floor(q.v) - Math.max(0, STRAND[o]), Math.floor(q.u)), L = LIGHT[o] * q.light; R += z[0] * L; G += z[1] * L; B += z[2] * L; n++; }
    if (!n) continue; const i = (Y * el.width + X) * 4, k = (1 + (r() - 0.5) * 0.13) / n; d.data[i] = R * k; d.data[i + 1] = G * k; d.data[i + 2] = B * k; d.data[i + 3] = n * 63.75;
  }
  c.putImageData(d, 0, 0); sewn.set(name, el); return el;
}
const lay = (c: Ctx, el: HTMLCanvasElement, x: number, y: number, lift = 0) => { c.save(); if (lift) shadow(c, true, lift * 1.5, lift); c.drawImage(el, x, y, el.width / FINE, el.height / FINE); c.restore(); };
const SCARLET = [226, 34, 48], BONE = [250, 247, 240];
/** A spike worked in the round: scarlet wool, stitches dropped row by row to a point, the tip in white. Its base sits at (0, 0). */
function thorn(half: number, tall: number) {
  const pitch = 5.3, m = 7, rows = Math.ceil(tall / pitch), at = (y: number) => half * Math.max(0.02, Math.min(1, (y + 2.2) / tall)), many = (row: number) => { const w = at((row + 0.7) * pitch); return w > 13.4 ? 7 : w > 8.8 ? 5 : w > 4.6 ? 3 : 1; };
  const key = "thorn" + half + "/" + tall, el = knitted(key, half * 2 + m * 2, tall + m * 2, (px, py) => {
    const x = px - half - m, y = py - m, w = at(y); if (y < -1.6 || y > tall + 2.4 * Math.sqrt(Math.max(0, 1 - (x / half) ** 2)) || Math.abs(x) > w) return null;
    const n = x / w, round = Math.sqrt(1 - n * n), v = (y - 2.4 * round) / pitch, count = many(Math.floor(Math.max(0, v)));
    return { u: (Math.asin(n) / Math.PI + 0.5) * count, v: v + 40, light: (0.66 + 0.52 * round - 0.3 * n) * (y > tall - 9 ? 0.74 + 0.26 * ((tall - y) / 9) : 1) * 1.06, wool: (row, col) => { const k = row - 40; return k < rows * 0.2 || (k === Math.ceil(rows * 0.2) && col % 2 === 0) ? BONE : SCARLET; } };
  });
  return { el, m };
}
function spike(c: Ctx, x: number, y: number, half: number, tall: number, turn = 0) {
  const { el, m } = thorn(half, tall); c.save(); c.translate(x, y); c.rotate(turn);
  // Pressed into the jumper: a close dark halo keeps the shape clear of any pattern behind it, then a longer shadow falls.
  const k = c.getTransform().a, put = () => c.drawImage(el, -half - m, -tall - m, el.width / FINE, el.height / FINE); c.shadowColor = "#1c050b"; c.shadowBlur = 5.5 * k; put(); put(); put(); c.shadowColor = "rgba(8,6,12,.6)"; c.shadowBlur = 7 * k; c.shadowOffsetX = 3 * k; c.shadowOffsetY = 5 * k; put(); c.shadowColor = "transparent";
  const r = rng(Math.round(x + tall)); c.lineCap = "round"; c.lineWidth = 0.55; for (let i = 0; i < 18; i++) { const u = r.in(0.05, 0.96), s = r() < 0.5 ? -1 : 1, w = half * u; c.strokeStyle = u < 0.22 ? "rgba(255,252,246,.5)" : "rgba(255,92,98,.36)"; c.beginPath(); c.moveTo(s * w * 0.94, -tall * (1 - u)); c.quadraticCurveTo(s * (w + 1.2), -tall * (1 - u) - 1, s * (w + r.in(1, 2.6)), -tall * (1 - u) + r.in(-2.6, 1.4)); c.stroke(); }
  c.restore();
}
/** A length of ribbing with its edges rolled under. */
const rib = (name: string, w: number, h: number, wool: number[]) => knitted(name + w + "/" + h, w, h, (x, y) => { const n = (y / h) * 2 - 1, e = Math.min(x, w - x); if (e < 3 && Math.hypot(3 - e, n * h * 0.5) > h * 0.5) return null; const col = Math.floor(x / 5.4); return { u: x / 5.4, v: y / 5 + 20, wool: () => wool, light: (0.6 + 0.56 * Math.sqrt(Math.max(0, 1 - n * n)) - 0.2 * n) * (col % 2 ? 0.6 : 1.12) }; });
function thorns(c: Ctx, b: Scene["thorns"][number]) {
  const h = b.bottom - b.top; if (hung(b)) { c.translate(0, b.top + b.bottom); c.scale(1, -1); }
  if (spikes(b).length > 1) { for (const [o, k, w] of [[-14, 1.22, 11.5], [14, 1.14, 11.5], [-28, 0.86, 11.5], [28, 0.8, 11.5], [0, 0.98, 13]]) spike(c, b.x + o, b.bottom + 1, w, Math.round(h * k), o * 0.0044); lay(c, rib("cuff", 88, 11, [70, 22, 34]), b.x - 44, b.bottom - 5, 4); return; }
  // In the air: a knitted cord with spikes worked out of it on both sides.
  const n = Math.max(2, Math.round((h - 44) / 30)), step = (h - 44) / n, tube = knitted("cord" + h, 18, h - 26, (x, y) => { const q = x / 9 - 1; if (Math.abs(q) > 0.99) return null; const round = Math.sqrt(1 - q * q); return { u: (Math.asin(q) / Math.PI + 0.5) * 3, v: (y - 2 * round) / 5.3 + 20, light: 0.62 + 0.5 * round - 0.28 * q, wool: () => [150, 24, 38] }; });
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) spike(c, b.x + s * 5, b.top + 22 + step * (i + (s > 0 ? 0.35 : 0.65)), 10, 22, (s * Math.PI) / 2);
  spike(c, b.x, b.top + 20, 10, 27); spike(c, b.x, b.bottom - 20, 10, 27, Math.PI);
  lay(c, tube, b.x - 9, b.top + 13, 4);
}
/** Tacking stitches mark where a ball is wanted. */
function tacked(c: Ctx, x: number, y: number, color: string, time: number, call: number) {
  const hot = call < 84 && Math.floor(call / 14) % 2 === 0; c.save(); c.lineCap = "round"; c.setLineDash([8, 7.4]); c.lineDashOffset = -time * 7;
  for (const [dy, col, w] of [[1.8, "rgba(20,4,10,.6)", hot ? 6 : 4.6], [0, hot ? "#ffd76a" : color, hot ? 5 : 3.6]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y + dy, 22, 0, Math.PI * 2); c.stroke(); } c.restore();
}
/** A coat button lying flat, seen a little from above. Pushed down, it sinks into the cloth and turns gold. */
function press(c: Ctx, x: number, y: number, rx: number, up: number, color: string, on: boolean) {
  const ry = rx * 0.25, top = y - up; if (on) { const g = c.createRadialGradient(x, top, 4, x, top, rx * 1.9); g.addColorStop(0, "rgba(255,214,110,.75)"); g.addColorStop(1, "rgba(255,200,80,0)"); c.fillStyle = g; c.fillRect(x - rx * 2, top - rx * 2, rx * 4, rx * 4); }
  const body = (e: number) => { c.beginPath(); c.ellipse(x, y, rx + e, ry + e, 0, 0, Math.PI); c.ellipse(x, top, rx + e, ry + e, 0, Math.PI, Math.PI * 2); c.closePath(); };
  c.save(); shadow(c, true, 6, 4); c.fillStyle = "#2b0c13"; body(2.2); c.fill(); shadow(c, false); c.fillStyle = color; body(0); c.fill();
  const side = c.createLinearGradient(x - rx, 0, x + rx, 0); side.addColorStop(0, "rgba(0,0,0,.5)"); side.addColorStop(0.3, "rgba(0,0,0,.12)"); side.addColorStop(1, "rgba(0,0,0,.62)"); c.fillStyle = side; c.fill(); c.restore();
  c.fillStyle = color; c.beginPath(); c.ellipse(x, top, rx, ry, 0, 0, 7); c.fill(); const g = c.createLinearGradient(x - rx, top - ry, x + rx, top + ry); g.addColorStop(0, "rgba(255,255,255,.62)"); g.addColorStop(0.5, "rgba(255,255,255,.06)"); g.addColorStop(1, "rgba(0,0,0,.28)"); c.fillStyle = g; c.fill();
  c.fillStyle = color; c.beginPath(); c.ellipse(x, top + 0.8, rx * 0.74, ry * 0.7, 0, 0, 7); c.fill(); c.strokeStyle = "rgba(0,0,0,.32)"; c.lineWidth = 1.4; c.stroke();
  const q = rx * 0.2, z = ry * 0.24, holes: Pt[] = [[-q, -z], [q, -z], [q, z], [-q, z]]; c.fillStyle = "rgba(24,6,10,.85)"; for (const [a, b] of holes) { c.beginPath(); c.ellipse(x + a, top + 0.8 + b, rx * 0.075, ry * 0.15, 0, 0, 7); c.fill(); }
  c.strokeStyle = CREAM; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(x - q, top + 0.8 - z); c.lineTo(x + q, top + 0.8 + z); c.moveTo(x + q, top + 0.8 - z); c.lineTo(x - q, top + 0.8 + z); c.stroke();
}
const DENIM = "#3b7fae";
function plate(c: Ctx, p: Scene["plates"][number]) { felt(c, soft(p.x - 52, p.y - 4, 104, 17, 8), "#4a1c27", CREAM, 3); press(c, p.x, p.y - 3, 38, p.on ? 3 : 14, p.on ? MUST : p.lane === 2 ? DENIM : BERRY, p.on); }
/** The nest is a ribbed cuff, turned up at both ends. Its bound edge shows whose it is. */
function cuff(lane: number | undefined, on: boolean) {
  const mark = on ? [240, 178, 52] : lane === 2 ? [84, 158, 210] : [206, 48, 66], body = [214, 188, 150];
  return knitted("nest" + (on ? "on" : lane === 2 ? "blue" : "red"), 128, 62, (px, py) => {
    const x = px - 64, y = py - 10, q = x / 57; if (Math.abs(q) >= 0.985) return null; const s = Math.sqrt(1 - q * q), lift = Math.max(0, Math.abs(q) - 0.9) * 34, t = (y + lift - s * 18) / (29 * s + 3); if (t < -0.06 || t > 1) return null;
    const u = (Math.acos(-q) / Math.PI) * 23, col = Math.floor(u), edge = t < 0.24; return { u, v: t * 5.6 + 20, wool: (row) => (row - 20 < 1 ? mark : body), light: (0.62 + 0.55 * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.62) ** 2)) - 0.12 * q) * (edge ? 1.1 : col % 2 ? 0.58 : 1.08) };
  });
}
function lap(c: Ctx, n: Scene["nests"][number]) {
  const [rim, tuft] = n.on ? ["#eeb034", bobble.on] : n.lane === 2 ? ["#4f97cc", bobble.blue] : ["#cf3044", bobble.red]; lay(c, cuff(n.lane, n.on), n.x - 64, n.y - 35, 4); yarn(c, bowl(n.x, n.y, 0.05, 27, 0.03, 0.97), rim, 6.6);
  for (const d of [-1, 1]) { c.save(); shadow(c, true, 4, 4); c.drawImage(tuft, n.x + d * 56 - 11, n.y - 40, 22, 22); c.restore(); }
}
/** Speed strip: knitted sideways, so every single stitch is an arrow, and mustard arrows of stitches race through it. */
function strip(c: Ctx, b: { x: number; y: number; w: number }, time: number) {
  const row = 6.4, turn = row * 6, el = knitted("strip" + b.w, b.w + turn * 2, 26, (x, y) => { const n = (y / 26) * 2 - 1; return { u: (y / 26) * 5, v: x / row + 24, light: 0.74 + 0.4 * Math.sqrt(1 - n * n * 0.98) - 0.16 * n, wool: (k, col) => ((k + Math.abs(col - 2)) % 6 < 3 ? [244, 190, 66] : [178, 34, 52]) }; });
  const p = ribbon(b, 26); c.save(); shadow(c, true, 6, 4); fill(c, p, "#4a1220"); shadow(c, false); path(c, p); c.clip(); lay(c, el, b.x - turn * 2 + ((time * 215) % turn), b.y); c.restore(); yarn(c, [...p, p[0]], CREAM, 4.2);
  c.save(); c.lineCap = "round"; for (const [i, m] of racing(b, time, 46, 330).entries()) { c.globalAlpha = m.a * 0.9; c.strokeStyle = CREAM; c.lineWidth = 2.6; const y = b.y - 9 - ((i * 17) % 26); c.setLineDash([9, 5]); c.beginPath(); c.moveTo(m.x - 18, y); c.lineTo(m.x + 20, y); c.stroke(); } c.restore();
}
/** Launch pad: a pocket. Buttoned shut it is asleep. Open, a coil of thick wool pushes up a stuffed pad. */
function spring(c: Ctx, m: Pad, time: number) {
  const { top, jolt, arrows } = launchPad(m, time), { x, y, on } = m;
  felt(c, soft(x - 47, y + 5, 94, 48, 12), on ? "#2a1019" : "#5f7a80", on ? null : CREAM, 4);
  if (on) {
    const n = 4, foot = y + 47, step = (foot - top - 12) / n; for (let i = 0; i < n; i++) yarn(c, [[x + 28, foot - i * step - step * 0.55], [x - 28, foot - (i + 1) * step]], "#8f6018", 5); for (let i = 0; i < n; i++) yarn(c, [[x - 28, foot - i * step], [x + 28, foot - i * step - step * 0.55]], MUST, 8.6);
    felt(c, [[x - 47, y + 32], [x + 47, y + 32], ...soft(x - 47, y + 32, 94, 21, 12).slice(0, 12)], "#5f7a80", null, 2); c.strokeStyle = CREAM; c.lineWidth = 2; c.setLineDash([6, 5]); path(c, [[x - 42, y + 37], [x + 42, y + 37]], false); c.stroke(); c.setLineDash([]);
  } else { felt(c, [[x - 47, y + 7], [x + 47, y + 7], [x + 42, y + 23], [x, y + 39], [x - 42, y + 23]], "#4c646a", CREAM, 3); button(c, x, y + 24 + jolt * 0.6, 9, "#a9a196", CREAM, 0.3, 4); }
  felt(c, soft(x - 50, top - 3 + jolt, 100, 15, 7), on ? BERRY : "#7f8f92", CREAM, 4);
  for (const q of arrows) { c.globalAlpha = q.a; felt(c, q.p, MUST, "#2a1418", 2); c.globalAlpha = 1; }
}
let bobble: Record<"on" | "off" | "red" | "blue", HTMLCanvasElement>;
/** Little pompoms on a cord, from a plate to what it switches on. */
function bobbles(c: Ctx, g: Scene["garlands"][number]) {
  yarn(c, g.wire, "#d9c9b4", 3.4);
  for (const b of g.bulbs) { const lit = g.lit(b.u), z = 20; if (lit > 0.3) { const q = c.createRadialGradient(b.x, b.y + 6, 2, b.x, b.y + 6, 19); q.addColorStop(0, `rgba(255,206,96,${0.8 * lit})`); q.addColorStop(1, "rgba(255,196,80,0)"); c.fillStyle = q; c.fillRect(b.x - 20, b.y - 14, 40, 40); } c.save(); shadow(c, true, 3, 3); c.drawImage(lit > 0.3 ? bobble.on : bobble.off, b.x - z / 2, b.y + 6 - z / 2, z, z); c.restore(); }
}
function draw(c: Ctx, v: View) {
  const s = scene(v); memo(c, "knit", 0, FULL, (c) => put(c, backdrop()));
  // Whatever stands still is sewn once and copied. What moves is drawn as it goes.
  const cel = (name: string, key: unknown, box: Box, paint: (c: Ctx) => void, moving = false) => (moving ? paint(c) : memo(c, "knit-" + name, String(key), box, paint));
  for (const b of hillside(v.time, () => 764, s.hero)) { c.save(); c.globalAlpha = b.dim; sized(c, b, () => ball(c, b, "pure", 0)); c.restore(); }
  if (!v.menu) {
  // Ten buttons down the placket. One comes undone each second.
  const sec = Math.floor(v.clock / 60);
  memo(c, "knit-buttons", sec, [1240, 10, 670, 110], (c) => {
  felt(c, soft(1262, 34, 626, 62, 12), BERRY, CREAM); for (let i = 0; i < 10; i++) { const x = 1296 + i * 47, done = v.clock / 60 >= i + 1, now = Math.floor(v.clock / 60) === i; if (done) { c.strokeStyle = "rgba(40,6,14,.75)"; c.lineWidth = 4; path(c, [[x - 11, 65], [x + 11, 65]], false); c.stroke(); c.strokeStyle = CREAM; c.lineWidth = 1.6; for (let j = -10; j < 12; j += 4) { path(c, [[x + j, 60], [x + j, 70]], false); c.stroke(); } } else if (!now) button(c, x, 65, 17, MUST, BERRY, 0); }
  });
  if (sec < 10) button(c, 1296 + sec * 47, 65, 17, MUST, BERRY, (v.clock % 60) * 0.1);
  stitchText(c, (Math.max(0, 600 - v.clock) / 60).toFixed(1), 1866, 77, 25, 4.4, CREAM, 1);
  }
  c.save(); c.scale(room.z, room.z); memo(c, "knit-ground", 0, ALL, ground);
  // Basting thread marks where each echo will go.
  if (!v.close) memo(c, "knit-routes", takes(v), routes(v), (c) => {
  const thread = ["#de969e", "#e2b25c", "#a9d0ae", "#c0aee0", "#ee9f78"]; c.lineCap = "round"; c.lineWidth = 2.6; c.setLineDash([8, 10]); v.loop.tracks.forEach((t, i) => { c.strokeStyle = thread[i % 5]; c.beginPath(); for (let j = 0; j < t.length; j += 4) { const a = t[j]; if (j) c.lineTo(a.x, a.y); else c.moveTo(a.x, a.y); } c.stroke(); }); c.setLineDash([]);
  });
  for (const [i, w] of s.winds.entries()) { if (w.on) for (let i = 0; i < 5; i++) { const p: Pt[] = [], tall = w.y - w.top; for (let j = 0; j < 22; j++) p.push([w.x - 53 + i * 26 + Math.sin(j * 0.55 + v.time * 5 + i) * 9, w.y - 6 - ((j * 13 + v.time * 160 + i * 70) % tall)]); const cutAt = p.findIndex((q, j) => j && q[1] > p[j - 1][1]); yarn(c, cutAt > 1 ? p.slice(0, cutAt) : p, CREAM, 3.6); }
  cel("vent" + i, w.on, [w.x - 86, w.y - 32, 172, 54], (c) => felt(c, soft(w.x - 67, w.y - 13, 134, 14, 6), w.on ? SKY : "#6d5a57", CREAM, 3)); }
  if (s.garlands.length) memo(c, "knit-lights", s.garlands.map((g) => g.key).join(), lightBox(), (c) => { for (const g of s.garlands) bobbles(c, g); });
  for (const b of s.belts) strip(c, b, v.time);
  s.springs.forEach((m, i) => cel("spring" + i, "", [m.x - 78, m.y - 30, 156, 108], (c) => spring(c, m, v.time), m.on || m.dead < 44));
  s.trams.forEach((t, i) => { const mid = t.mid - t.x, cy = t.cy - t.y; cel("cable" + i, "", around(t.cable, 18), (c) => yarn(c, t.cable, CREAM, 5)); c.save(); c.translate(t.x, t.y); cel("car" + i, "", [-24, cy - 28, 238, 100 - cy], (c) => { yarn(c, [[14, 4], [mid, cy], [176, 4]], MUST, 4); button(c, mid, cy, 14, OAK); felt(c, soft(0, 0, 190, 44, 16), BERRY); for (let i = 0; i < 4; i++) button(c, 34 + i * 41, 23, 9, MUST, BERRY, 0, 2); }); c.restore(); });
  s.lifts.forEach((l, i) => { const m = l.w / 2; for (const x of [l.x + 12, l.x + l.w - 12]) yarn(c, [[x, l.head], [x, l.y + 6]], "#c9b9ae", 4); c.save(); c.translate(l.x, l.y); cel("deck" + i, l.on, [-20, -18, l.w + 44, 66], (c) => { felt(c, soft(0, 0, l.w, 26, 8), l.on ? MUST : "#6d5a57", CREAM, 4); c.fillStyle = CREAM; c.beginPath(); c.moveTo(m - 12, 19); c.lineTo(m, 7); c.lineTo(m + 12, 19); c.fill(); }); c.restore(); });
  if (s.planks.length) cel("planks", s.planks.map((b) => +b.on).join(""), around(s.planks.flatMap((b): Pt[] => [[b.x, b.y], [b.x + b.w, b.y + 18]]), 18), (c) => { for (const b of s.planks) if (b.on) felt(c, soft(b.x, b.y, b.w, 18, 4), b.i % 2 ? MUST : BERRY, null, 3); else { c.strokeStyle = CREAM; c.lineWidth = 2.4; c.setLineDash([5, 5]); path(c, rect(b.x + 1, b.y + 2, b.w - 2, 13)); c.stroke(); c.setLineDash([]); } });
  s.doors.forEach((d, i) => cel("door" + i, d.open, [d.x - 98, d.y - 142, 196, 162], (c) => { const col = d.blue ? "#3f7fae" : BERRY; const arch = (w: number, h: number): Pt[] => [[d.x - w, d.y - 1], ...ring(d.x, d.y - h + w, w, w, 13, Math.PI, Math.PI * 2), [d.x + w, d.y - 1]]; felt(c, arch(40, 108), CREAM, col); if (d.open) { felt(c, arch(27, 90), "#f6c64f", null, 1); const g = c.createRadialGradient(d.x, d.y - 40, 4, d.x, d.y - 40, 90); g.addColorStop(0, "rgba(255,226,130,.65)"); g.addColorStop(1, "rgba(255,226,130,0)"); c.fillStyle = g; c.fillRect(d.x - 90, d.y - 130, 180, 130); } else { felt(c, arch(27, 90), col, CREAM, 2); button(c, d.x + 15, d.y - 26, 5, MUST, CREAM, 0, 2); }
    button(c, d.x, d.y - 84, 17, "#fbfaf5", "transparent"); c.fillStyle = "#fbfaf5"; c.beginPath(); c.arc(d.x, d.y - 84, 12, 0, 7); c.fill(); c.strokeStyle = "#35201f"; c.lineWidth = 2.6; path(c, [[d.x, d.y - 93], [d.x, d.y - 84], [d.x + 6, d.y - 80]], false); c.stroke(); }));
  s.plates.forEach((p, i) => cel("plate" + i, p.on, [p.x - 88, p.y - 96, 176, 184], (c) => plate(c, p)));
  s.stars.forEach((t, i) => { cel("star" + i, [t.on, t.lowOn, t.highOn], [t.x - 60, t.high + 14, 124, t.low - t.high - 28], (c) => { c.strokeStyle = CREAM; c.lineWidth = 2.6; c.setLineDash([2, 10]); path(c, [[t.x, t.high + 25], [t.x, t.low - 25]], false); c.stroke(); c.setLineDash([]); halves(c, t, (lit) => { felt(c, starShape(t.x, t.y, t.on ? 40 : 35, 5, 0.52), lit ? MUST : "#7d9c92", CREAM, lit ? 7 : 3); button(c, t.x, t.y, 8, lit ? BERRY : "#cfd8d2", CREAM, 0, 2); }); }); if (!t.lowOn) tacked(c, t.x, t.low, CREAM, v.time, 999); if (!t.highOn) tacked(c, t.x, t.high, CREAM, v.time, 999); });
  for (const p of s.plates) if (!p.on) tacked(c, p.x, p.y - 51, p.lane === 2 ? "#8fcdf0" : CREAM, v.time, p.call);
  for (const [i, n] of s.nests.entries()) { if (!n.on) tacked(c, n.x, n.y - 36, n.lane === 2 ? "#8fcdf0" : CREAM, v.time, 999); cel("press" + i, n.on, [n.x - 62, n.y - 66, 124, 128], (c) => press(c, n.x, n.y + 1, 26, n.on ? 2 : 10, n.on ? MUST : n.lane === 2 ? DENIM : BERRY, n.on)); }
  s.cogs.forEach((g, i) => cel("cog" + i, "", [g.x - 52, g.y - 114, 110, 132], (c) => { yarn(c, [[g.x, g.y - 60], [g.x, g.y - 2]], "#d6c3a8", 5); felt(c, gear(g.x, g.y - 62, 29, 9, g.on ? v.time * 1.6 : 0.2), g.on ? MUST : "#8b7a72", CREAM, 4); button(c, g.x, g.y - 62, 12, OAK, CREAM, g.on ? v.time * 1.6 : 0.2); }, g.on));
  s.bells.forEach((b, i) => cel("bell" + i, b.on, [b.x - 84, b.y - 146, 168, 166], (c) => { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; yarn(c, [[b.x + 37, b.y], [b.x + 37, b.y - 104], [b.x + 26, b.y - 113], [b.x, b.y - 110]], "#d6c3a8", 6); c.save(); c.translate(b.x, b.y - 108); c.rotate(a); yarn(c, [[0, 0], [0, 14]], BERRY, 4); shadow(c, true, 6, 5); const g = c.createRadialGradient(-8, 26, 3, 0, 36, 27); g.addColorStop(0, "#fff6cf"); g.addColorStop(0.3, "#eec254"); g.addColorStop(1, "#8a5d17"); c.fillStyle = g; c.beginPath(); c.arc(0, 35, 23, 0, 7); c.fill(); shadow(c, false); c.strokeStyle = "#5b3b0c"; c.lineWidth = 3; path(c, [[-22, 38], [22, 38]], false); c.stroke(); c.lineWidth = 5; path(c, [[0, 42], [0, 55]], false); c.stroke(); c.fillStyle = "#5b3b0c"; c.beginPath(); c.arc(0, 43, 4, 0, 7); c.fill(); c.restore(); if (b.on) { c.strokeStyle = CREAM; c.lineWidth = 3; for (const k of [-1, 1]) { c.beginPath(); c.arc(b.x, b.y - 72, 34, k > 0 ? -0.5 : Math.PI - 0.5, k > 0 ? 0.5 : Math.PI + 0.5); c.stroke(); } } }, b.age < 90));
  // Organza strip to dash through, and spikes to keep away from.
  s.glass.forEach((g, i) => cel("glass" + i, g.broken, g.broken ? [g.x - 172, g.top - 16, 204, g.bottom - g.top + 34] : [g.x - 30, g.top - 14, 64, g.bottom - g.top + 34], (c) => { if (!g.broken) { c.save(); shadow(c, true, 6, 4); c.fillStyle = "rgba(170,222,238,.86)"; c.fillRect(g.x - 12, g.top, 24, g.bottom - g.top); shadow(c, false); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; for (let y = g.top; y < g.bottom; y += 4) { path(c, [[g.x - 12, y], [g.x + 12, y]], false); c.stroke(); } c.strokeStyle = "#fff"; c.lineWidth = 3; for (let y = g.top + 28; y < g.bottom; y += 40) { path(c, [[g.x + 6, y - 7], [g.x - 5, y], [g.x + 6, y + 7]], false); c.stroke(); } c.restore(); } else { const z = rng(6); for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), x = g.x - z.in(0, 7) * a * 0.45, y = Math.min(g.bottom - 4, g.top + z.in(10, 200) + a * a * 0.12); c.save(); c.translate(x, y); c.rotate(z() * 3 + a * 0.03); c.fillStyle = "rgba(180,228,242,.9)"; c.fillRect(-7, -5, z.in(8, 16), 9); c.restore(); } } }, g.broken && g.age < 54));
  s.thorns.forEach((b, i) => { if (b.rail) yarn(c, b.rail, "#d9c9b4", 3); adrift(c, b, () => cel("thorn" + i, "", around(spikes(b).flat(), 50), (c) => { c.save(); thorns(c, b); c.restore(); })); });
  s.halos.forEach((h, i) => cel("halo" + i, h.pinned + " " + h.near, [h.x - 124, Math.min(h.head, h.y - 124) - 8, 248, h.y + 134 - Math.min(h.head, h.y - 124)], (c) => { yarn(c, [[h.x, h.head], [h.x, h.y - 27]], "#d6c3a8", 5); if (h.pinned) { c.save(); shadow(c, true, 6, 5); c.lineWidth = 9; c.strokeStyle = "#d9a86a"; c.beginPath(); c.arc(h.x, h.y, 27, 0, 7); c.stroke(); shadow(c, false); c.lineWidth = 1.4; c.strokeStyle = "#8b5b2b"; c.beginPath(); c.arc(h.x, h.y, 26, 0, 7); c.stroke(); c.fillStyle = "#c9a23e"; c.fillRect(h.x - 6, h.y - 37, 12, 9); c.restore(); } else { c.strokeStyle = h.near ? "#ffd76a" : CREAM; c.lineWidth = h.near ? 5 : 3.4; c.setLineDash([11, 11]); c.beginPath(); c.arc(h.x, h.y, 112, 0, 7); c.stroke(); c.setLineDash([]); } }));
  for (const f of s.balls) if (f.rope) yarn(c, [[f.rope.x, f.rope.y + 26], [f.x, f.y]], MUST, 5.5);
  s.shelves.forEach((f, i) => cel("shelf" + i, f.x + " " + f.y, [f.x - 22, f.y - 18, f.w + 50, 62], (c) => felt(c, soft(f.x, f.y, f.w, 22, 9), CREAM, SKY)));
  v.under?.(c);
  c.fillStyle = "#fff"; for (const [x, y, z] of powder(v)) { c.beginPath(); c.arc(x, y, z, 0, 7); c.fill(); }
  s.blues.forEach((f) => ball(c, f, "pale", 0)); s.echoes.forEach((f, i) => sized(c, f, () => dressed(c, f, THREADS[i % 5], !!v.close, () => ball(c, f, "g" + (i % 5), v.close ? 0 : i + 1)))); if (s.twin) { const f = s.twin; dressed(c, f, "#2f6f9e", true, () => ball(c, f, "blue", 0)); } sized(c, s.hero, () => dressed(c, s.hero, "#c4202f", true, () => ball(c, s.hero, "hero", 0)));
  for (const [i, n] of s.nests.entries()) memo(c, "knit-nest" + i, +n.on, [n.x - 84, n.y - 52, 168, 90], (c) => lap(c, n));
  if (!v.close) { const u = s.hero.up! < 0 ? -1 : 1, y = s.hero.y - (60 + Math.sin(v.time * 4) * 3) * u; felt(c, [[s.hero.x - 12, y - 4 * u], [s.hero.x + 12, y - 4 * u], [s.hero.x, y + 12 * u]], MUST, null, 3); }
  c.restore();
  if (!v.menu) memo(c, "knit-foot", footing(v), FOOT, (c) => {
  const cw = measure(v.caption, 23) + 60; felt(c, soft(W / 2 - cw / 2, 984, cw, 44, 10), CREAM, BERRY); stitchText(c, v.caption, W / 2, 1016, 23, 3.7, "#7a2230", 0.5);
  let total = 0; const size = 16, cell = room.keys.map(([k, n]) => { const a = measure(k, size) + 22, at = total; total += a + measure(n, size) + 38; return { a, at }; }), x0 = (W - total + 26) / 2; room.keys.forEach(([k, n, id], i) => { const x = x0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id]; felt(c, soft(x, 1043, cell[i].a, 28, 6), on ? MUST : CREAM, null, 2); stitchText(c, k, x + cell[i].a / 2, 1065, size, 2.9, "#4a1f27", 0.5); stitchText(c, n, x + cell[i].a + 8, 1065, size, 2.8, "#fffdf6"); });
  });
}
const ui: Ui = {
  dot: MUST,
  ray(c, p, a) { c.globalAlpha *= Math.min(1, a * 1.3); fill(c, p, "#f3c65a"); c.strokeStyle = CREAM; c.lineWidth = 2.4; c.setLineDash([8, 7]); path(c, [p[0], [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2]], false); c.stroke(); c.setLineDash([]); },
  card(c, [x, y, w, h]) { felt(c, soft(x, y, w, h, 26), "#7d1b2b", CREAM, 9); },
  key(c, [x, y, w, h], on) { felt(c, soft(x, y, w, h, Math.min(12, h / 3)), on ? MUST : CREAM, on ? CREAM : BERRY, 4); },
  text: (c, s, x, y, size, align, on) => stitchText(c, s, x, y, size, size * 0.165, on === "card" ? "#fffdf6" : "#4a1f27", align),
};
export const knit: Style = { id: "knitwear", name: "Knitwear", ui, load, draw };
