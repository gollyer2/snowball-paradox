// Linocut. Three blocks: ice blue, vermilion and a Prussian key block. Everything pale is bare paper.
import { W, H, R, rng, layer, put, fill, path, wobble, rect, ring, gear, starShape, ridge, heightAt, noise, scene, memo, takes, footing, FULL, FOOT, script, cliffs, ledges, roofs, room, ALL, spikes, sized, powder, hillside, launchPad, keyList, type Ctx, type Pt, type Rng, type Style, type View, type Frame } from "./kit.ts";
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
  carve(k, () => {
    for (let y = 770; y < 1090; y += 13)
      for (let x = r.in(-40, 90); x < W; x += r.in(120, 330)) if (r() < 0.6) cut(k, x, y + r.near(0, 6), r.near(0, 0.05), r.in(70, 240), r.in(3, 8), r);
  });
  for (const [x, y, h] of [[1090, 905, 190], [1030, 935, 260], [1160, 930, 210], [800, 950, 240], [742, 930, 170], [1652, 830, 250], [1600, 850, 180]]) fir(k, b, x, y, h, r);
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
  const plate = layer(); plate.fillStyle = PAPER; plate.fillRect(0, 0, W, H); put(plate, b, 3, -2); put(plate, k);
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
function ball(c: Ctx, f: Frame, tint: string | null, n: number, line = INK) {
  c.save(); c.translate(f.x, f.y);
  if (f.dash) { c.fillStyle = PAPER; const q = rng(4); for (let i = -2; i < 3; i++) cut(c, -14, i * 8, Math.PI, 90 - Math.abs(i) * 18, 5, q); }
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
function spring(c: Ctx, m: { x: number; y: number; on: boolean; hit: number; direction?: number }, time: number) {
  const { top, arrows } = launchPad(m, time), { x, y, on } = m, pit = rect(x - 45, y + 2, 90, 52);
  // A window cut to bare paper, so the inked coil and the lid stand clear of the rock.
  outline(c, pit, 10); fill(c, pit, PAPER); c.strokeStyle = INK; c.lineWidth = 4; path(c, pit); c.stroke();
  c.save(); c.lineJoin = "bevel"; c.lineWidth = 5.5; c.strokeStyle = INK; path(c, Array.from({ length: 6 }, (_, i) => [x + (i % 2 ? 25 : -25), y + 48 - (i / 5) * (y + 38 - top)] as Pt), false); c.stroke(); c.restore();
  const lid = wobble(rect(x - 48, top - 2, 96, 15), 0.8, 24, rng(3)); outline(c, lid, 11); fill(c, lid, on ? RED : ICE); c.strokeStyle = INK; c.lineWidth = 4; path(c, lid); c.stroke();
  c.fillStyle = on ? PAPER : INK; for (let i = -2; i < 3; i++) c.fillRect(x + i * 18 - 2.5, top + 2, 5, 8);
  for (const { p, a } of arrows) { if (a < 0.25) continue; outline(c, p, 8); fill(c, p, on ? RED : INK); }
}
function draw(c: Ctx, v: View) {
  const s = scene(v), q = rng(Math.floor(v.time * 8)), still = rng(8);
  memo(c, "lino", 0, FULL, (c) => put(c, (plates[String(room.z === 1)] ??= build(room.z === 1))));
  for (const b of hillside(v.time, (x) => 812 + Math.sin(x * 0.005) * 14)) { c.save(); c.globalAlpha = 0.42; sized(c, b, () => ball(c, b, "#a9cbdc", 0)); c.restore(); }
  // The moon is the clock. Every second presses one red cut beside it.
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 10) * Math.PI * 2, done = v.tick / 60 >= i + 1, now = Math.floor(v.tick / 60) === i;
    c.fillStyle = INK; cut(c, MOON.x + Math.cos(a) * (MOON.r + 3), MOON.y + Math.sin(a) * (MOON.r + 3), a, 34, 19, still);
    c.fillStyle = done || now ? RED : PAPER; cut(c, MOON.x + Math.cos(a) * (MOON.r + 7), MOON.y + Math.sin(a) * (MOON.r + 7), a, now ? 26 * ((v.tick % 60) / 60) + 3 : 26, 10, still);
  }
  script(c, (Math.max(0, 600 - v.tick) / 60).toFixed(1), MOON.x, MOON.y + 18, 36, 7.5, INK, 0.5);
  c.save(); c.scale(room.z, room.z); memo(c, "lino-ground", 0, ALL, ground);
  // Paths the echoes will take, as chips along the way.
  memo(c, "lino-routes", takes(v), ALL, (c) => {
    const still = rng(8);
  v.loop.tracks.forEach((t, i) => {
    c.fillStyle = i % 2 ? RED : PAPER;
    for (let j = 6; j < 600; j += 9) {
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
  // Belt.
  for (const b of s.belts) { c.fillStyle = PAPER; c.fillRect(b.x, b.y - 2, b.w, 34); fill(c, wobble(rect(b.x + 2, b.y + 1, b.w - 4, 27), 1.5, 22, still), INK);
  c.fillStyle = PAPER; for (let i = 0; i < b.w / 22; i++) { const x = b.x + 4 + ((i * 24 + v.time * 82) % (b.w - 16)), y = b.y + 6; path(c, [[x, y], [x + 8, y + 8], [x, y + 17], [x + 5, y + 17], [x + 13, y + 8], [x + 5, y]]); c.fill(); } }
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
  // Plate and nests.
  for (const pl of s.plates) { const pad = wobble(rect(pl.x - 43, pl.y - (pl.on ? 5 : 12), 86, pl.on ? 7 : 14), 0.8, 16, rng(1)); outline(c, pad, 5); fill(c, pad, pl.on ? RED : INK); }
  for (const n of s.nests) { const col = INK;
    c.fillStyle = PAPER; c.beginPath(); c.ellipse(n.x, n.y - 2, 53, 15, 0, 0, Math.PI); c.fill();
    const z = rng(n.x); c.fillStyle = n.on ? RED : col; for (let i = 0; i < 15; i++) { const u = (i % 5) / 4 - 0.5, row = Math.floor(i / 5); cut(c, n.x + u * (84 - row * 20) - 13, n.y - 4 + row * 6 - Math.abs(u) * 14, u * -0.8 + z.near(0, 0.24), 28, 4.6, z); }
  }
  // Star: needs a ball above and one below.
  for (const t of s.stars) { c.strokeStyle = PAPER; c.lineWidth = 3.5; c.setLineDash([3, 11]); path(c, [[t.x, t.y - 78], [t.x, t.y + 80]], false); c.stroke(); c.setLineDash([]);
  const st = starShape(t.x, t.y - 2, t.on ? 36 : 27, 6, 0.4, 0.26); outline(c, st, 10); fill(c, st, t.on ? RED : INK); if (!t.on) { c.fillStyle = PAPER; c.beginPath(); c.arc(t.x, t.y - 2, 6, 0, 7); c.fill(); } }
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
  for (const b of s.thorns) for (const p of spikes(b)) { outline(c, p, 9); fill(c, p, RED); }
  // Ring and rope.
  for (const h of s.halos) {
  c.strokeStyle = PAPER; c.lineWidth = 8; path(c, [[h.x, h.head], [h.x, h.y - 26]], false); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke();
  if (h.pinned) { c.lineWidth = 17; c.strokeStyle = PAPER; c.beginPath(); c.arc(h.x, h.y, 25, 0, 7); c.stroke(); c.lineWidth = 9; c.strokeStyle = RED; path(c, wobble(ring(h.x, h.y, 25), 0.8, 12, rng(5))); c.stroke(); }
  else { c.fillStyle = h.near ? RED : PAPER; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; cut(c, h.x + Math.cos(a) * 112, h.y + Math.sin(a) * 112, a + Math.PI / 2, 13, 6, still, 0.1); } } }
  for (const f of s.balls) if (f.rope) { c.strokeStyle = PAPER; c.lineWidth = 9; path(c, [[f.x, f.y], [f.rope.x, f.rope.y]], false); c.stroke(); c.strokeStyle = INK; c.lineWidth = 4.5; c.setLineDash([11, 3]); c.stroke(); c.setLineDash([]); }
  for (const f of s.shelves) { const p = wobble(rect(f.x, f.y, f.w, 20), 1.6, 18, rng(7)); outline(c, p, 8); fill(c, p, PAPER); c.strokeStyle = INK; c.lineWidth = 3.6; path(c, p); c.stroke(); c.fillStyle = ICE; for (let i = 0; i < 9; i++) cut(c, f.x + 9 + i * 23, f.y + 5, 0.7, 13, 4.5, rng(i)); }
  c.fillStyle = PAPER; for (const [x, y, z] of powder(v)) { c.beginPath(); c.arc(x, y, z * 1.15, 0, 7); c.fill(); }
  s.blues.forEach((f) => ball(c, f, "#c4dbe4", 0)); s.echoes.forEach((f, i) => sized(c, f, () => ball(c, f, i % 2 ? "#f0c3b8" : "#cfe1e9", i + 1)));
  if (s.twin) ball(c, s.twin, ICE, 0); sized(c, s.hero, () => ball(c, s.hero, null, 0));
  c.fillStyle = PAPER; const you = s.hero.y - 56 + Math.sin(v.time * 4) * 3; path(c, [[s.hero.x - 13, you - 3], [s.hero.x + 13, you - 3], [s.hero.x, you + 15]]); c.fill(); c.fillStyle = RED; path(c, [[s.hero.x - 8, you], [s.hero.x + 8, you], [s.hero.x, you + 10]]); c.fill();
  c.restore();
  // Falling snow, cut fresh a few times a second.
  c.fillStyle = PAPER; const z = rng(99); for (let i = 0; i < 46; i++) { const x = (z() * W + Math.sin(v.time + i) * 14) % W, y = (z() * H + v.time * z.in(26, 52)) % H; cut(c, x, y, 0.9, z.in(4, 9), z.in(4, 7), q); }
  memo(c, "lino-foot", footing(v), FOOT, (c) => hud(c, v));
  c.globalCompositeOperation = "source-over"; memo(c, "lino-salt", 0, FULL, (c) => c.drawImage(salt, 0, 0, W, H));
}
const r3 = (i: number) => i * 3;
function hud(c: Ctx, v: View) {
  const w = measure(v.caption, 19) + 48, strip = wobble(rect(W / 2 - w / 2, 983, w, 42), 1.6, 26, rng(12)); fill(c, strip, PAPER);
  script(c, v.caption, W / 2, 1012, 19, 3.5, INK, 0.5);
  let total = 0; const size = 14, cell = keyList.map(([k, n]) => { const a = measure(k, size) + 20, b = measure(n, size) + 40; const at = total; total += a + b; return { k, n, a, at }; });
  const x0 = (W - total + 26) / 2; c.fillStyle = INK; c.fillRect(0, 1036, W, 44);
  keyList.forEach(([k, n, id], i) => { const { a, at } = cell[i], x = x0 + at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id];
    fill(c, wobble(rect(x, 1045, a, 27), 0.8, 14, rng(i + 1)), on ? RED : PAPER); script(c, k, x + a / 2, 1066, size, 2.7, on ? PAPER : INK, 0.5); script(c, n, x + a + 9, 1066, size, 2.4, PAPER); });
}
export const lino: Style = { id: "linocut", name: "Linocut", async load() { plates[String(room.z === 1)] ??= build(room.z === 1); }, draw };
