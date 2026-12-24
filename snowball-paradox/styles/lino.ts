// Linocut. Three blocks: ice blue, vermilion and a Prussian key block. Everything pale is bare paper.
import { standing, routes, W, H, R, rng, layer, put, fill, path, wobble, rect, ring, gear, starShape, ridge, heightAt, noise, scene, memo, takes, footing, FULL, FOOT, script, cliffs, ledges, roofs, room, ALL, spikes, hung, adrift, cloth, goggles, collar, halves, sized, powder, hillside, launchPad, racing, runner, dome, bowl, nestShape, ribbon, chevron, type Pad, type Ball, type Scene, type Ctx, type Pt, type Rng, type Style, type Ui, type View, type Frame } from "./kit.ts";
import { letters, measure } from "./lettering.ts";
const PAPER = "#edf1f0", ICE = "#93bfd4", RED = "#d5412c", INK = "#1a2747";
const MOON = { x: 1500, y: 176, r: 66 };
const plates: Record<string, Ctx> = {}; let bare: Ctx, salt: HTMLCanvasElement;

/** One push of the gouge: enters thin, swells, leaves a square chip. */
function cut(c: Ctx, x: number, y: number, a: number, len: number, w: number, r: Rng, bend = 0) {
  const L: Pt[] = [], Q: Pt[] = [], n = Math.max(4, Math.round(len / 9));
  let px = x, py = y;
  for (let i = 0; i <= n; i++) {
    const t = i / n, b = a + bend * t, half = (w / 2) * Math.min(1, t * 2.6 + 0.08) * r.in(0.82, 1.14);
    L.push([px - Math.sin(b) * half, py + Math.cos(b) * half]); Q.unshift([px + Math.sin(b) * half, py - Math.cos(b) * half]);
    px += (Math.cos(b) * len) / n; py += (Math.sin(b) * len) / n;
  }
  path(c, [...L, ...Q]); c.fill();
}
const carve = (c: Ctx, f: () => void) => { c.save(); c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; f(); c.restore(); };

function fir(k: Ctx, b: Ctx, x: number, y: number, h: number, r: Rng) {
  const tiers = Math.round(4 + h / 45), p: Pt[] = [[x, y - h]], left: Pt[] = [];
  for (let i = 1; i <= tiers; i++) {
    const t = i / tiers, w = h * 0.27 * t * r.in(0.85, 1.15), yy = y - h + h * 0.94 * t;
    p.push([x + w, yy + r.near(0, 5)], [x + w * 0.42, yy - h * 0.035]);
    left.unshift([x - w * 0.42, yy - h * 0.035], [x - w * r.in(0.9, 1.1), yy + r.near(0, 5)]);
  }
  const shape = [...p, [x + h * 0.03, y - h * 0.05] as Pt, [x + h * 0.03, y + 8] as Pt, [x - h * 0.03, y + 8] as Pt, [x - h * 0.03, y - h * 0.05] as Pt, ...left];
  carve(k, () => { k.lineWidth = 7; k.lineJoin = "round"; path(k, shape); k.stroke(); });
  fill(k, shape, INK);
  // Snow lies on the side facing the moon.
  const s = MOON.x > x ? 1 : -1;
  for (const c of [k, b]) carve(c, () => {
    const q = rng(x * 7 + h);
    for (let i = 1; i <= tiers; i++) {
      const t = i / tiers, yy = y - h + h * 0.94 * t, w = h * 0.27 * t;
      cut(c, x + s * w * 0.12, yy - h * 0.085, s > 0 ? 0.62 : Math.PI - 0.62, w * 0.86, 2.5 + h * 0.022, q, s * 0.1);
      if (i > 2) cut(c, x - s * w * 0.3, yy - h * 0.05, s > 0 ? 2.4 : 0.74, w * 0.35, 2.4, q);
    }
  });
  return shape;
}
/** Clears paper and blue under a block of ground, with a pale edge around it. */
function clear(b: Ctx, p: Pt[], w: number) { for (const [c, col] of [[bare, PAPER], [b, ICE]] as const) { c.fillStyle = c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; path(c, p); c.stroke(); c.fill(); } }
function mass(k: Ctx, b: Ctx, x: number, y: number, w: number, bottom: number, r: Rng) {
  // Rock body: dark, with short cuts that follow the fall of the cliff.
  const body: Pt[] = wobble([[x, y], [x + w, y], [x + w + 4, bottom], [x - 4, bottom]], 7, 38, r); clear(b, body, 12);
  carve(k, () => { k.lineWidth = 12; path(k, body); k.stroke(); });
  fill(k, body, INK);
  k.save(); path(k, body); k.clip();
  carve(k, () => {
    for (let yy = y + 38; yy < bottom + 20; yy += 17)
      for (let xx = x + r.in(-10, 40); xx < x + w; xx += r.in(34, 96)) {
        if (r() < 0.12) continue;
        const steep = r() < 0.3;
        cut(k, xx, yy + r.near(0, 12), steep ? r.in(1.2, 1.5) : r.near(0.16, 0.3), r.in(18, 58), r.in(2.4, 6.5), r, r.near(0, 0.3));
      }
  });
  k.restore();
  snowline(k, b, x, y, w, r, 30);
}
function snowline(k: Ctx, b: Ctx, x: number, y: number, w: number, r: Rng, deep: number) {
  const top: Pt[] = [], under: Pt[] = [];
  for (let xx = x - 7; xx <= x + w + 7; xx += 22) top.push([xx, y - 2 + r.near(0, 1)]);
  top.push([x + w + 9, y + 5]);
  for (let xx = x + w + 6; xx >= x - 8; xx -= r.in(16, 38)) under.push([xx, y + r.in(deep * 0.38, deep)]);
  fill(bare, [...top, ...under], PAPER); for (const c of [k, b]) carve(c, () => fill(c, [...top, ...under]));
  k.strokeStyle = INK; k.lineWidth = 2.6; path(k, top, false); k.stroke();
  k.fillStyle = INK;
  for (let xx = x + 14; xx < x + w - 12; xx += r.in(24, 70)) cut(k, xx, y + r.in(7, 11), r.near(0.05, 0.16), r.in(8, 26), 2, r);
}
function ledge(k: Ctx, b: Ctx, x: number, y: number, w: number, r: Rng) {
  const d = Math.min(74, 34 + w * 0.13), p: Pt[] = [[x, y], [x + w, y]];
  p.push([x + w - 5, y + 24]);
  for (let i = 1; i < 6; i++) p.push([x + w * (1 - i / 6) + r.near(0, 12), y + d * (0.55 + 0.55 * Math.sin((i / 6) * Math.PI)) + r.near(0, 12)]);
  p.push([x + 5, y + 24]);
  const s = wobble(p, 4, 24, r); clear(b, s, 11);
  carve(k, () => { k.lineWidth = 11; k.lineJoin = "round"; path(k, s); k.stroke(); });
  fill(k, s, INK);
  k.save(); path(k, s); k.clip();
  carve(k, () => { for (let i = 0; i < w / 6.5; i++) { const t = r(); cut(k, x + 8 + t * (w - 16), y + r.in(26, d + 6), Math.PI / 2 + (0.5 - t) * -1.5, r.in(10, 30), r.in(2, 5.5), r, 0.2); } });
  k.restore();
  snowline(k, b, x, y, w, r, 23);
}
/** The far slope: one clean cut from edge to edge, for the snowballs to roll along. */
const slope = (x: number) => 778 + Math.sin(x * 0.0052) * 22 + Math.sin(x * 0.0127 + 1) * 8;
const HILL: Pt[] = Array.from({ length: 51 }, (_, i) => [-40 + i * 40, slope(-40 + i * 40)]);
let front: Ctx;
function build(named: boolean) {
  const r = rng(41), k = layer(), b = layer();
  b.fillStyle = ICE; b.fillRect(0, 0, W, H);
  carve(b, () => fill(b, wobble(ring(MOON.x, MOON.y, MOON.r), 2, 12, r)));
  k.fillStyle = INK; k.fillRect(0, 0, W, H);
  // Sky: the gouge travels round the moon, tight and close near it, sparse at the edges.
  carve(k, () => {
    fill(k, wobble(ring(MOON.x, MOON.y, MOON.r), 2.4, 10, r));
    for (let rad = MOON.r + 44; rad < 1720; rad += 10 + rad * 0.0075) {
      const far = Math.min(1, rad / 1250);
      for (let a = r.in(0, 0.5); a < Math.PI * 2 + 0.2; ) {
        const len = r.in(22, 58) * (1 + far * 0.25), da = len / rad;
        const x = MOON.x + Math.cos(a) * rad, y = MOON.y + Math.sin(a) * rad;
        if (y < 760 && y > -20 && x > -40 && x < W + 20 && r() > 0.1 + far * 0.78) cut(k, x, y, a + Math.PI / 2, len, r.in(2.6, 6.4) * (1.1 - far * 0.55), r, da);
        a += da + r.in(9, 30) / rad;
      }
    }
  });
  // Two ranges. Cuts run down the lit faces; the lee faces stay inked.
  const range = (p: Pt[], base: number, dense: number, seed: number) => {
    const q = rng(seed), shape: Pt[] = [...p, [W + 40, H], [-40, H]];
    carve(k, () => { k.lineWidth = 15; k.lineJoin = "round"; path(k, p, false); k.stroke(); });
    fill(k, shape, INK);
    k.save(); path(k, shape); k.clip();
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], up = by < ay, lit = !up;
      const n = Math.max(1, Math.round((bx - ax) / (lit ? 11 : 30) * dense));
      for (let j = 0; j < n; j++) {
        const t = (j + q() * 0.6) / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t + 9, room = Math.max(24, base - y);
        const len = lit ? room * q.in(0.25, 0.8) : room * q.in(0.08, 0.26), ang = lit ? q.near(1.12, 0.2) : q.near(1.95, 0.2);
        carve(k, () => cut(k, x, y, ang, Math.min(len, 210), lit ? q.in(4, 9) : q.in(2.5, 4.5), q, lit ? 0.26 : -0.2));
        if (lit && q() < 0.5) carve(b, () => cut(b, x, y, ang, Math.min(len, 210) * 0.72, 10, q, 0.26));
      }
    }
    k.restore();
  };
  range(ridge(rng(31), -40, W + 40, 640, 330, 7, 1.15), 640, 1, 5);
  range(ridge(rng(58), -40, W + 40, 800, 230, 6, 1.2), 800, 0.8, 6);
  // Mist in the valley, one long horizontal push after another.
  const hill: Pt[] = [...HILL, [W + 40, H + 20], [-40, H + 20]];
  carve(k, () => { k.lineWidth = 15; k.lineJoin = "round"; path(k, HILL, false); k.stroke(); }); fill(k, hill, INK); k.save(); path(k, hill); k.clip();
  carve(k, () => {
    for (let y = 770; y < 1090; y += 13)
      for (let x = r.in(-40, 90); x < W; x += r.in(120, 330)) if (r() < 0.6) cut(k, x, y + r.near(0, 6), r.near(0, 0.05), r.in(70, 240), r.in(3, 8), r);
  });
  k.restore();
  const woods: Pt[][] = []; for (const [x, y, h] of [[1090, 905, 190], [1030, 935, 260], [1160, 930, 210], [800, 950, 240], [742, 930, 170], [1652, 830, 250], [1600, 850, 180]]) woods.push(fir(k, b, x, y, h, r));
  carve(k, () => { for (let y = 938; y < 1090; y += 12) for (let x = 740 + r.in(0, 60); x < 1210; x += r.in(60, 170)) cut(k, x, y + r.near(0, 5), r.near(0, 0.06), r.in(40, 130), r.in(4, 8), r); });
  // Title and moon ring.
  // Lettering is left standing as bare paper: thick stems, thin joins, chisel ends.
  if (named) for (const g of [k, b]) carve(g, () => {
    for (const [i, t] of ["SNOWBALL", "PARADOX"].entries()) {
      const q = rng(31 + i), size = i ? 66 : 54, tr = 338 / measure(t, size, 1.7);
      for (const st of letters(t, 0, 0, size, 0, 1.7)) for (let j = 1; j < st.length; j++) {
        const [ax, ay] = [48 + st[j - 1][0] * tr, 104 + i * 86 + st[j - 1][1]], [bx, by] = [48 + st[j][0] * tr, 104 + i * 86 + st[j][1]];
        const up = Math.abs(by - ay) / (Math.hypot(bx - ax, by - ay) || 1), t0 = 4.5 + up * 4 + q.near(0, 0.7);
        const dx = ((bx - ax) / (Math.hypot(bx - ax, by - ay) || 1)) * 2.5, dy = ((by - ay) / (Math.hypot(bx - ax, by - ay) || 1)) * 2.5;
        fill(g, [[ax - t0 - dx, ay - 3 - dy], [ax + t0 - dx, ay + 3 - dy], [bx + t0 + dx, by + 3 + dy], [bx - t0 + dx, by - 3 + dy]]);
      }
    }
  });
  const plate = layer(); plate.fillStyle = PAPER; plate.fillRect(0, 0, W, H); put(plate, b, 3, -2); put(plate, k); front = standing((l) => put(l, plate), woods, 4);
  salt ??= noise(1280, 720, 9, (v, q) => (v > 0.988 ? [237, 241, 240, 90 + q() * 150] : [0, 0, 0, 0]));
  return plate;
}
function ground(out: Ctx) {
  const L = () => layer(room.w, room.h, 4 / 3 * room.z), r = rng(43), k = L(), b = L(); bare = L();
  for (const s of cliffs) {
    mass(k, b, s.x, s.y, s.w, room.h + 20, r); if (!s.ice) continue;
    // The ice floor has no snow, just the shine left standing in the blue.
    const top = rect(s.x - 5, s.y - 2, s.w + 10, 27); fill(bare, top, PAPER); carve(k, () => fill(k, top)); fill(b, top, ICE);
    carve(b, () => { for (let x = s.x + 8; x < s.x + s.w - 40; x += r.in(30, 64)) cut(b, x, s.y + r.in(4, 10), 0.55, r.in(12, 26), 4, r); });
    k.strokeStyle = INK; k.lineWidth = 3; path(k, [[s.x - 6, s.y], [s.x + s.w + 5, s.y]], false); k.stroke();
  }
  for (const f of ledges) { ledge(k, b, f.x, f.y, f.w, r); if (f.ice) { const top = rect(f.x - 5, f.y - 1, f.w + 10, 23); carve(k, () => fill(k, top)); fill(b, top, ICE); k.strokeStyle = INK; k.lineWidth = 3; path(k, top); k.stroke(); } }
  // Ice ceiling: a slab hung upside down on purpose.
  for (const roof of roofs) {
    const slab = rect(roof.x, roof.y - 34, roof.w, 34); clear(b, slab, 10);
    carve(b, () => { for (let x = roof.x + 10; x < roof.x + roof.w - 30; x += r.in(26, 52)) cut(b, x, roof.y - r.in(16, 28), 0.7, r.in(12, 22), 4, r); });
    k.strokeStyle = INK; k.lineWidth = 4; path(k, wobble(slab, 1.5, 24, r)); k.stroke();
  }
  put(out, bare, 0, 0, room.w, room.h); put(out, b, 3, -2, room.w, room.h); put(out, k, 0, 0, room.w, room.h);
}
// ---- moving blocks -------------------------------------------------------
const outline = (c: Ctx, p: Pt[], w = 9) => { c.strokeStyle = PAPER; c.lineWidth = w; c.lineJoin = "round"; path(c, p); c.stroke(); };
function ball(c: Ctx, f: Ball, tint: string | null, n: number, line = INK) {
  c.save(); c.translate(f.x, f.y);
  if (f.rush > 0.05) { c.fillStyle = PAPER; const q = rng(4); for (let i = -2; i < 3; i++) cut(c, -14 * f.go, i * 8, f.go > 0 ? Math.PI : 0, (96 - Math.abs(i) * 19) * f.rush, 5, q); }
  c.fillStyle = PAPER; c.beginPath(); c.arc(0, 0, R + 3.5, 0, 7); c.fill();
  if (tint) { c.fillStyle = tint; c.beginPath(); c.arc(1.5, -1, R - 1, 0, 7); c.fill(); }
  c.save(); c.rotate(f.spin);
  c.strokeStyle = line; c.lineWidth = 3.4; path(c, wobble(ring(0, 0, R - 1), 1, 9, rng(5))); c.stroke();
  const q = rng(20); c.fillStyle = line;
  if (!n) { for (const [x, y, a, l] of [[-9, -8, 0.3, 13], [2, 5, 0.9, 11], [-11, 6, 1.4, 8], [7, -7, 1.3, 9]]) cut(c, x, y, a, l, 3.4, q, 0.5); }
  c.restore();
  if (n) script(c, String(n), 0, 7.5, 15, 3.6, line, 0.5);
  c.restore();
}
/** The scarf and, on whoever has no number, the goggles. Two reds of the block and one deep cut for the shine. */
function dressed(c: Ctx, f: Ball, color: string, plain: boolean, paint: () => void) {
  if (!f.snug) for (const t of f.tails ?? []) { const p = cloth(t, 8); outline(c, p, 8); fill(c, p, color); c.strokeStyle = INK; c.lineWidth = 2.8; path(c, p); c.stroke(); }
  paint(); c.save(); c.translate(f.x, f.y); c.save(); c.beginPath(); c.arc(0, 0, R + 1.5, 0, 7); c.clip(); for (const [w, col] of [[13, INK], [7.6, color]] as const) { c.strokeStyle = col; c.lineWidth = w; path(c, collar(f), false); c.stroke(); } c.restore();
  if (plain) { const g = goggles(f); fill(c, g.strap, INK); outline(c, g.frame, 4); fill(c, g.frame, INK); fill(c, g.lens, color === ICE ? PAPER : RED); c.save(); path(c, g.lens); c.clip(); fill(c, g.glint, color === ICE ? ICE : PAPER); c.restore(); }
  c.restore();
}
/** Flat colour inside a key line, with a margin of bare paper so it stands clear of whatever is behind. */
function block(c: Ctx, p: Pt[], color: string, line = 4.5, halo = 9) { outline(c, p, line + halo); fill(c, p, color); c.strokeStyle = INK; c.lineWidth = line; c.lineJoin = "round"; path(c, p); c.stroke(); }
/** Where a ball belongs, chipped out as a broken circle that turns slowly. */
function wanted(c: Ctx, x: number, y: number, color: string, time: number, call: number) {
  const hot = call < 84 && Math.floor(call / 14) % 2 === 0, r = 22 + (hot ? 3 : 0); c.fillStyle = hot ? RED : color;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + time * 0.35; cut(c, x + Math.cos(a) * r, y + Math.sin(a) * r, a + Math.PI / 2, 9.5, hot ? 6 : 4.6, rng(i + 3), 0.42); }
}
/** Pressure plate: a round-shouldered button standing on an inked block. A ball pushes it flat. */
function plate(c: Ctx, p: Scene["plates"][number], time: number) {
  const { x, y, on } = p, col = on ? RED : p.lane === 2 ? ICE : PAPER, h = on ? 8 : 19, q = rng(7);
  if (!on) wanted(c, x, y - 43, p.lane === 2 ? ICE : PAPER, time, p.call);
  const foot = wobble([[x - 47, y - 5], [x + 47, y - 5], [x + 52, y + 12], [x - 52, y + 12]], 0.6, 20, rng(3)), cap = wobble(dome(x, y - 3, 35, h, 11), 0.5, 13, rng(2));
  outline(c, foot, 11); block(c, cap, col); fill(c, foot, INK);
  c.fillStyle = on ? PAPER : INK; for (const [i, l] of (on ? [[-22, 14]] : [[17, 8], [23.5, 7], [29, 5]]) as Pt[]) on ? cut(c, x + i, y - 7, 0, l, 3, q) : cut(c, x + i, y - 5 - l, 1.45, l, 3.2, q, 0.2);
  c.fillStyle = on ? RED : p.lane === 2 ? ICE : PAPER; for (let i = 0; i < 7; i++) cut(c, x - 40 + i * 12.6, y + 1.5, 0.9, 9, 4, q);
  if (on) { c.fillStyle = PAPER; for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const a = [-0.18, -0.62, -1.02][i]; cut(c, x + d * (43 + i * -2), y - 12 - i * 5, d > 0 ? a : Math.PI - a, 13, 4.4, q); } }
}
/** The button inside a nest goes behind the ball, the woven cradle in front of it. */
function nestBack(c: Ctx, n: Scene["nests"][number], time: number) {
  const pale = n.lane === 2 ? ICE : PAPER; if (!n.on) wanted(c, n.x, n.y - 36, pale, time, 999);
  block(c, wobble(dome(n.x, n.y + 2, 27, n.on ? 7 : 14, 9), 0.4, 12, rng(2)), n.on ? RED : pale);
}
function nestFront(c: Ctx, n: Scene["nests"][number]) {
  const { x, y, on } = n, body = wobble(nestShape(x, y), 0.6, 12, rng(9)), q = rng(31), col = on ? RED : INK;
  // Loose straw at both ends, then the bowl, then long pushes of the gouge that follow its curve and cross a little.
  const straw: [number, number, number, number][] = [[-51, -21, -2.5, 13], [-53, -15, -3.02, 10], [-33, -10, -2.3, 13], [51, -21, -0.62, 12], [53, -15, -0.1, 10], [35, -11, -0.9, 12]];
  c.lineCap = "round"; c.strokeStyle = PAPER; c.lineWidth = 9.5; for (const [a, b, t, l] of straw) { path(c, [[x + a, y + b], [x + a + Math.cos(t) * l, y + b + Math.sin(t) * l]], false); c.stroke(); } c.lineCap = "butt";
  outline(c, body, 12); c.fillStyle = col; for (const [a, b, t, l] of straw) cut(c, x + a + Math.cos(t) * l, y + b + Math.sin(t) * l, t + Math.PI, l + 9, 5, q); fill(c, body, col);
  c.save(); path(c, body); c.clip(); c.fillStyle = on || n.lane !== 2 ? PAPER : ICE;
  for (const [row, t] of [0.17, 0.5, 0.81].entries()) for (let i = 0, u = 0.03 + (row % 2) * 0.09; u < 0.95; i++) {
    const len = q.in(0.17, 0.27), p = bowl(x, y, t + (i % 2 ? 0.035 : -0.035), 9, u, Math.min(0.985, u + len)), L: Pt[] = [], Q: Pt[] = [];
    p.forEach(([a, b], j) => { const k = j / 8, w = 2.1 * Math.min(1, k * 3 + 0.06) * (1 - 0.35 * k), lean = (k - 0.5) * (i % 2 ? 5.6 : -5.6); L.push([a, b + lean - w]); Q.unshift([a, b + lean + w]); }); fill(c, [...L, ...Q]); u += len + 0.028;
  }
  c.restore();
}
/** Speed strip: one long arrow set into the snow, with chevrons racing through it and wind above. */
function strip(c: Ctx, b: { x: number; y: number; w: number }, time: number) {
  const p = ribbon(b, 25); outline(c, p, 13); fill(c, p, RED); c.strokeStyle = INK; c.lineWidth = 4.5; c.lineJoin = "round"; path(c, p); c.stroke();
  c.save(); path(c, ribbon(b, 25, 3)); c.clip(); c.fillStyle = PAPER; for (const m of racing(b, time, 27)) if (m.a > 0.1) fill(c, runner(m, b.y + 12.5)); c.restore();
  c.fillStyle = PAPER; for (const [i, m] of racing(b, time, 44, 330).entries()) if (m.a > 0.4) cut(c, m.x - 20, b.y - 9 - ((i * 17) % 27), 0, 36 * m.a, 3.4, rng(i + 2));
}
function spring(c: Ctx, m: Pad, time: number) {
  const { top, jolt, arrows } = launchPad(m, time), { x, y, on } = m, pit = wobble(rect(x - 45, y + 5, 90, 45), 0.6, 24, rng(4));
  block(c, pit, on ? PAPER : INK, 4.5, 9);
  if (on) {
    // Fat turns of wire: the near side red with a key line, the far side a plain dark stroke behind.
    const n = 4, foot = y + 46, step = (foot - top - 13) / n; c.lineCap = "round";
    for (const near of [false, true]) for (let i = 0; i < n; i++) { const yy = foot - i * step - 2, a: Pt[] = near ? [[x - 27, yy], [x + 27, yy - step * 0.55]] : [[x + 27, yy - step * 0.55], [x - 27, yy - step]]; for (const [w, col] of (near ? [[11, INK], [5.5, RED]] : [[4.5, INK]]) as [number, string][]) { c.strokeStyle = col; c.lineWidth = w; path(c, a, false); c.stroke(); } }
    c.lineCap = "butt";
  } else { c.fillStyle = ICE; const q = rng(6); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) cut(c, x, y + 19 + i * 13, s > 0 ? 0.62 : Math.PI - 0.62, 25, 7, q); c.fillStyle = PAPER; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 36, y + 40, 2.6, 0, 7); c.fill(); } }
  const lid = wobble(rect(x - 50, top - 3 + jolt, 100, 14), 0.7, 24, rng(3)); block(c, lid, on ? RED : ICE); c.fillStyle = on ? PAPER : INK; cut(c, x - 43, top + 1.5 + jolt, 0, 52, 3.6, rng(2)); cut(c, x + 18, top + 1.5 + jolt, 0, 14, 3, rng(5));
  for (const { p, a } of arrows) if (a > 0.3) { outline(c, p, 9); fill(c, p, RED); }
}
/** Paper lanterns on a string run from a plate to what it switches on. */
function lanterns(c: Ctx, g: Scene["garlands"][number]) {
  for (const [w, col] of [[6, INK], [2.6, PAPER]] as const) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; path(c, g.wire, false); c.stroke(); }
  for (const b of g.bulbs) { const on = g.lit(b.u), p: Pt[] = [[b.x - 3, b.y], [b.x + 3, b.y], [b.x + 7, b.y + 7], [b.x + 4, b.y + 14], [b.x - 4, b.y + 14], [b.x - 7, b.y + 7]]; outline(c, p, on > 0.45 ? 8 : 4.5); fill(c, p, on > 0.45 ? RED : INK); }
}
function draw(c: Ctx, v: View) {
  const s = scene(v), q = rng(Math.floor(v.time * 8)), still = rng(8);
  memo(c, "lino", 0, FULL, (c) => put(c, (plates[String(room.title)] ??= build(room.title))));
  for (const b of hillside(v.time, (x) => slope(x) - 2, s.hero)) { c.save(); c.globalAlpha = b.dim; sized(c, b, () => ball(c, b, "#a9cbdc", 0)); c.restore(); }
  memo(c, "lino-front", 0, [660, 570, 1080, 410], (c) => put(c, front));
  // The moon is the clock. Every second presses one red cut beside it.
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 10) * Math.PI * 2, done = v.clock / 60 >= i + 1, now = Math.floor(v.clock / 60) === i;
    c.fillStyle = INK; cut(c, MOON.x + Math.cos(a) * (MOON.r + 3), MOON.y + Math.sin(a) * (MOON.r + 3), a, 34, 19, still);
    c.fillStyle = done || now ? RED : PAPER; cut(c, MOON.x + Math.cos(a) * (MOON.r + 7), MOON.y + Math.sin(a) * (MOON.r + 7), a, now ? 26 * ((v.clock % 60) / 60) + 3 : 26, 10, still);
  }
  if (!v.menu) script(c, (Math.max(0, 600 - v.clock) / 60).toFixed(1), MOON.x, MOON.y + 18, 36, 7.5, INK, 0.5);
  c.save(); c.scale(room.z, room.z); memo(c, "lino-ground", 0, ALL, ground);
  // Paths the echoes will take, as chips along the way.
  if (!v.close) memo(c, "lino-routes", takes(v), routes(v), (c) => {
    const still = rng(8);
  v.loop.tracks.forEach((t, i) => {
    c.fillStyle = i % 2 ? RED : PAPER;
    for (let j = 6; j < t.length - 1; j += 9) {
      const a = t[j - 6], b = t[j]; if (Math.hypot(b.x - a.x, b.y - a.y) < 14) continue;
      cut(c, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), 9, 4.2, still);
    }
  });
  });
  // Wind: rising cuts.
  for (const w of s.winds) {
    if (w.on) { c.fillStyle = PAPER; const tall = w.y - w.top + 20; for (let i = 0; i < 11; i++) cut(c, w.x - 58 + ((i * 47) % 116), w.y - ((v.time * 330 + i * 61) % tall), -Math.PI / 2, 58, 7, still, i % 2 ? 0.3 : -0.3); }
    const vent = rect(w.x - 62, w.y - 12, 124, 14); outline(c, vent, 6); fill(c, wobble(vent, 1, 20, still), INK);
    c.fillStyle = w.on ? RED : PAPER; for (let i = 0; i < 6; i++) c.fillRect(w.x - 52 + i * 19, w.y - 8, 10, 5);
  }
  for (const g of s.garlands) lanterns(c, g);
  for (const b of s.belts) strip(c, b, v.time);
  for (const m of s.springs) spring(c, m, v.time);
  // Tram on its cable, and the lift on its chain.
  for (const tm of s.trams) { const { mid, cy } = tm; for (const [w, col] of [[7, PAPER], [3, INK]] as const) { c.strokeStyle = col; c.lineWidth = w; path(c, tm.cable, false); c.stroke(); }
  for (const x of [tm.x + 14, tm.x + 176]) { c.strokeStyle = PAPER; c.lineWidth = 9; path(c, [[x, tm.y], [mid, cy]], false); c.stroke(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }
  c.fillStyle = PAPER; c.beginPath(); c.arc(mid, cy, 13, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(mid, cy, 9, 0, 7); c.fill();
  const car = wobble([[tm.x, tm.y], [tm.x + 190, tm.y], [tm.x + 176, tm.y + 40], [tm.x + 14, tm.y + 40]], 1.4, 26, rng(2)); outline(c, car); fill(c, car, RED);
  c.fillStyle = INK; for (let i = 0; i < 7; i++) c.fillRect(tm.x + 18 + i * 24, tm.y + 11, 4, 24); c.fillRect(tm.x, tm.y - 1, 190, 7); }
  for (const lf of s.lifts) { c.strokeStyle = PAPER; c.lineWidth = 3.5; c.setLineDash([9, 7]); for (const x of [lf.x + 10, lf.x + lf.w - 10]) { path(c, [[x, lf.head], [x, lf.y]], false); c.stroke(); } c.setLineDash([]);
  const deck = wobble(rect(lf.x, lf.y, lf.w, 24), 1.2, 24, rng(6)); outline(c, deck); fill(c, deck, lf.on ? RED : INK);
  c.fillStyle = PAPER; const up = lf.x + lf.w / 2; path(c, [[up - 10, lf.y + 18], [up, lf.y + 7], [up + 10, lf.y + 18]]); c.fill(); }
  // Bridge: planks turn up when the cog has been touched.
  for (const b of s.planks) {
    if (b.on) { const p = wobble(rect(b.x, b.y, b.w, 17), 1, 10, rng(b.i)); outline(c, p, 6); fill(c, p, RED); }
    else { c.strokeStyle = PAPER; c.lineWidth = 3; path(c, wobble(rect(b.x + 2, b.y + 3, b.w - 5, 10), 0.8, 9, rng(b.i))); c.stroke(); }
  }
  // Doors.
  for (const d of s.doors) { const col = d.blue ? ICE : RED;
    const top = d.y - 104, a: Pt[] = [[d.x - 38, d.y - 2], [d.x - 38, top + 38], ...ring(d.x, top + 38, 38, 38, 13, Math.PI, Math.PI * 2), [d.x + 38, d.y - 2]];
    outline(c, a, 13); fill(c, a, INK);
    const inn: Pt[] = [[d.x - 27, d.y - 2], [d.x - 27, top + 40], ...ring(d.x, top + 40, 27, 27, 11, Math.PI, Math.PI * 2), [d.x + 27, d.y - 2]];
    fill(c, inn, d.open ? PAPER : col);
    if (d.open) { c.fillStyle = col; const z = rng(3); for (let i = 0; i < 7; i++) cut(c, d.x, d.y - 28, -Math.PI + (i / 6) * Math.PI, 26, 6, z); }
    else { c.fillStyle = INK; for (const x of [-14, 0, 14]) c.fillRect(d.x + x - 1.5, d.y - 48, 3, 46); }
    c.fillStyle = PAPER; c.beginPath(); c.arc(d.x, top + 32, 15, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    path(c, [[d.x, top + 22], [d.x, top + 32], [d.x + 7, top + 36]], false); c.stroke();
  }
  for (const p of s.plates) plate(c, p, v.time);
  for (const n of s.nests) nestBack(c, n, v.time);
  // Star: needs a ball above and one below.
  for (const t of s.stars) { c.strokeStyle = PAPER; c.lineWidth = 3.5; c.setLineDash([3, 11]); path(c, [[t.x, t.high + 25], [t.x, t.low - 25]], false); c.stroke(); c.setLineDash([]); if (!t.lowOn) wanted(c, t.x, t.low, PAPER, v.time, 999); if (!t.highOn) wanted(c, t.x, t.high, PAPER, v.time, 999); halves(c, t, (lit) => {
  const st = starShape(t.x, t.y - 2, t.on ? 36 : 30, 6, 0.4, 0.26); outline(c, st, 10); fill(c, st, lit ? RED : INK); if (!lit) { c.fillStyle = PAPER; c.beginPath(); c.arc(t.x, t.y - 2, 6, 0, 7); c.fill(); } }); }
  for (const g of s.cogs) { const p = gear(g.x, g.y - 62, 27, 9, g.on ? v.time * 1.6 : 0.2); outline(c, p, 8); fill(c, p, g.on ? RED : INK); c.fillStyle = PAPER; c.beginPath(); c.arc(g.x, g.y - 62, 8, 0, 7); c.fill(); c.fillStyle = PAPER; c.fillRect(g.x - 5, g.y - 34, 10, 34); c.fillStyle = INK; c.fillRect(g.x - 2.5, g.y - 35, 5, 34); }
  for (const b of s.bells) {
    const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0;
    c.strokeStyle = PAPER; c.lineWidth = 11; path(c, [[b.x + 38, b.y - 2], [b.x + 38, b.y - 108], [b.x - 3, b.y - 108]], false); c.stroke(); c.strokeStyle = INK; c.lineWidth = 5.5; c.stroke();
    c.save(); c.translate(b.x, b.y - 106); c.rotate(a);
    const p: Pt[] = [[-5, 2], [-15, 14], [-19, 36], [-27, 48], [27, 48], [19, 36], [15, 14], [5, 2]]; outline(c, p, 8); fill(c, p, b.on ? RED : INK);
    c.fillStyle = PAPER; cut(c, -9, 16, 1.7, 24, 5, rng(2)); c.fillStyle = INK; c.beginPath(); c.arc(0, 53, 6, 0, 7); c.fill(); c.restore();
  }
  // Glass wall and thorns.
  for (const g of s.glass) if (!g.broken) { const p = wobble([[g.x - 11, g.bottom], [g.x - 13, g.top + 26], [g.x, g.top], [g.x + 13, g.top + 26], [g.x + 11, g.bottom]], 1.2, 26, rng(4)); outline(c, p, 9); fill(c, p, ICE); c.strokeStyle = INK; c.lineWidth = 3.4; path(c, p); c.stroke(); c.fillStyle = INK; for (let y = 46; y < g.bottom - g.top - 14; y += 40) cut(c, g.x - 6, g.top + y, 0.9, 17, 4, still); }
  else { const z = rng(6); for (let i = 0; i < 13; i++) { const a = Math.min(g.age, 46), x = g.x - z.in(0, 7) * a * 0.45, y = Math.min(g.bottom - 5, g.top + z.in(20, 200) + a * a * 0.12), t = starShape(x, y, z.in(6, 13), 3, 0.5, z() * 6 + a * 0.05); outline(c, t, 4); fill(c, t, ICE); } }
  for (const b of s.thorns) { if (b.rail) { c.strokeStyle = PAPER; c.lineWidth = 3; c.setLineDash([2, 9]); path(c, b.rail, false); c.stroke(); c.setLineDash([]); } adrift(c, b, () => { for (const p of spikes(b)) { outline(c, p, 9); fill(c, p, RED); } }); }
  // Ring and rope.
  for (const h of s.halos) {
  c.strokeStyle = PAPER; c.lineWidth = 8; path(c, [[h.x, h.head], [h.x, h.y - 26]], false); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
  if (h.pinned) { c.lineWidth = 17; c.strokeStyle = PAPER; c.beginPath(); c.arc(h.x, h.y, 25, 0, 7); c.stroke(); c.lineWidth = 9; c.strokeStyle = RED; path(c, wobble(ring(h.x, h.y, 25), 0.8, 12, rng(5))); c.stroke(); }
  else { c.fillStyle = h.near ? RED : PAPER; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; cut(c, h.x + Math.cos(a) * 112, h.y + Math.sin(a) * 112, a + Math.PI / 2, 13, 6, still, 0.1); } } }
  for (const f of s.balls) if (f.rope) { c.strokeStyle = PAPER; c.lineWidth = 9; path(c, [[f.x, f.y], [f.rope.x, f.rope.y]], false); c.stroke(); c.strokeStyle = INK; c.lineWidth = 4.5; c.setLineDash([11, 3]); c.stroke(); c.setLineDash([]); }
  for (const f of s.shelves) { const p = wobble(rect(f.x, f.y, f.w, 20), 1.6, 18, rng(7)); outline(c, p, 8); fill(c, p, PAPER); c.strokeStyle = INK; c.lineWidth = 3.6; path(c, p); c.stroke(); c.fillStyle = ICE; for (let i = 0; i < 9; i++) cut(c, f.x + 9 + i * 23, f.y + 5, 0.7, 13, 4.5, rng(i)); }
  v.under?.(c);
  c.fillStyle = PAPER; for (const [x, y, z] of powder(v)) { c.beginPath(); c.arc(x, y, z * 1.15, 0, 7); c.fill(); }
  s.blues.forEach((f) => sized(c, f, () => ball(c, f, "#c4dbe4", 0))); s.echoes.forEach((f, i) => sized(c, f, () => dressed(c, f, i % 2 ? RED : ICE, !!v.close, () => ball(c, f, i % 2 ? "#f0c3b8" : "#cfe1e9", v.close ? 0 : i + 1))));
  if (s.twin) { const f = s.twin; sized(c, f, () => dressed(c, f, ICE, true, () => ball(c, f, ICE, 0))); } sized(c, s.hero, () => dressed(c, s.hero, RED, true, () => ball(c, s.hero, null, 0)));
  for (const n of s.nests) nestFront(c, n);
  if (!v.close) { c.save(); c.translate(s.hero.x, s.hero.y); c.scale(1, s.hero.up! < 0 ? -1 : 1); const you = -58 + Math.sin(v.time * 4) * 3; fill(c, [[-13, you - 3], [13, you - 3], [0, you + 15]], PAPER); fill(c, [[-8, you], [8, you], [0, you + 10]], RED); c.restore(); }
  c.restore();
  // Falling snow, cut fresh a few times a second.
  c.fillStyle = PAPER; const z = rng(99); for (let i = 0; i < 46; i++) { const x = (z() * W + Math.sin(v.time + i) * 14) % W, y = (z() * H + v.time * z.in(26, 52)) % H; cut(c, x, y, 0.9, z.in(4, 9), z.in(4, 7), q); }
  if (!v.menu) memo(c, "lino-foot", footing(v), FOOT, (c) => hud(c, v));
  c.globalCompositeOperation = "source-over"; memo(c, "lino-salt", 0, FULL, (c) => c.drawImage(salt, 0, 0, W, H));
}
const r3 = (i: number) => i * 3;
function hud(c: Ctx, v: View) {
  const w = measure(v.caption, 23) + 52, strip = wobble(rect(W / 2 - w / 2, 983, w, 42), 1.6, 26, rng(12)); fill(c, strip, PAPER);
  script(c, v.caption, W / 2, 1015, 23, 4, INK, 0.5);
  let total = 0; const size = 16, cell = room.keys.map(([k, n]) => { const a = measure(k, size) + 20, b = measure(n, size) + 40; const at = total; total += a + b; return { k, n, a, at }; });
  const x0 = (W - total + 26) / 2; c.fillStyle = INK; c.fillRect(0, 1036, W, 44);
  room.keys.forEach(([k, n, id], i) => { const { a, at } = cell[i], x = x0 + at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id];
    fill(c, wobble(rect(x, 1045, a, 27), 0.8, 14, rng(i + 1)), on ? RED : PAPER); script(c, k, x + a / 2, 1067, size, 3, on ? PAPER : INK, 0.5); script(c, n, x + a + 9, 1067, size, 2.7, PAPER); });
}
const ui: Ui = {
  dot: RED,
  snow(c, p) { c.strokeStyle = INK; c.lineWidth = 7; c.lineJoin = "round"; path(c, p); c.stroke(); fill(c, p, PAPER); },
  ray(c, p, a) { c.globalAlpha *= Math.min(1, a * 1.6); fill(c, p, PAPER); },
  card(c, [x, y, w, h]) { fill(c, wobble(rect(x - 7, y - 7, w + 14, h + 14), 2.4, 30, rng(w)), PAPER); fill(c, wobble(rect(x, y, w, h), 1.8, 24, rng(h)), INK); const q = rng(w + h); c.fillStyle = "#33466f"; for (let i = 0; i < (w * h) / 9000; i++) cut(c, q.in(x + 16, x + w - 16), q.in(y + 12, y + h - 12), 0.02, q.in(14, 46), 2.2, q); },
  key(c, [x, y, w, h], on) { fill(c, wobble(rect(x, y, w, h), 1.1, 16, rng(x + y)), on ? RED : PAPER); },
  text: (c, s, x, y, size, align, on) => script(c, s, x, y, size, size * 0.18, on === "key" ? INK : PAPER, align),
};
export const lino: Style = { id: "linocut", name: "Linocut", ui, async load() { plates[String(room.title)] ??= build(room.title); }, draw };
