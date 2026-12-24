import { LIMIT, R, cliffsOf, swayed, floorY, gravity, launchRise, launchSpeed, type Device, type Frame, type Point, type Control, type Level } from "../src/world.ts";
import type { Loop } from "../src/loop.ts";
import { sampler } from "./level.ts";
import { letters } from "./lettering.ts";
export const W = 1920, H = 1080;
export type Ctx = CanvasRenderingContext2D;
export type View = {
  loop: Loop; tick: number; time: number; hero: Frame; echoes: Frame[];
  /** Ticks gone on a clock that always ends at ten seconds. A room with less time starts part way round. */
  clock: number;
  /** Painted in the room just before the balls, so that nothing in it can cover one. */
  under?: (c: Ctx) => void;
  /** Echoes drawn without their numbers, and a ball drawn without its arrow. */
  close?: boolean;
  caption: string; keys: Control; saved: boolean; watching: boolean; take: number;
  marks: { kind: string; id?: number; x: number; y: number; age: number }[];
  /** A menu is open: leave out the clock, the caption and the keys. */
  menu?: boolean;
};
/** What the menus and the signs in a room are made of. Text is told what it lies on. */
export type Ui = { dot: string; /** Its snow throws a soft shadow, which is slow to draw many times over. */ soft?: boolean; /** A ray of light, cut from whatever the look is made of. */ ray(c: Ctx, p: Pt[], a: number): void; /** A lump of snow. */ snow(c: Ctx, p: Pt[]): void; card(c: Ctx, b: Box): void; key(c: Ctx, b: Box, on: boolean): void; text(c: Ctx, s: string, x: number, y: number, size: number, align: number, on: "card" | "key" | "lit"): void };
export type Style = { id: string; name: string; ui: Ui; load(): Promise<void>; draw(c: Ctx, v: View): void };

export function rng(seed: number) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(f, {
    in: (lo: number, hi: number) => lo + f() * (hi - lo),
    near: (m: number, s: number) => m + (f() + f() + f() - 1.5) * s,
  });
}
export type Rng = ReturnType<typeof rng>;
export const SCALE = 4 / 3;
export function layer(w = W, h = H, k = SCALE) {
  const el = document.createElement("canvas");
  el.width = Math.round(w * k); el.height = Math.round(h * k);
  const c = el.getContext("2d")!;
  c.scale(k, k);
  return c;
}
export const put = (c: Ctx, l: Ctx, x = 0, y = 0, w = W, h = H) => c.drawImage(l.canvas, x, y, w, h);
export type Pt = [number, number];
export function path(c: Ctx, p: Pt[], close = true) {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
}
export function fill(c: Ctx, p: Pt[], color?: string | CanvasPattern | CanvasGradient) {
  if (color) c.fillStyle = color;
  path(c, p); c.fill();
}
/** Walk an outline and push each step off the line, like a hand following a ruler. */
export function wobble(p: Pt[], amp: number, step: number, r: Rng, close = true): Pt[] {
  const out: Pt[] = [];
  const n = close ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
    const d = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.round(d / step));
    for (let j = 0; j < k; j++)
      out.push([ax + ((bx - ax) * j) / k + r.near(0, amp), ay + ((by - ay) * j) / k + r.near(0, amp)]);
  }
  if (!close) out.push(p[p.length - 1]);
  return out;
}
export const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function ring(x: number, y: number, rx: number, ry = rx, n = 28, a0 = 0, a1 = Math.PI * 2): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (a1 - a0 > 6.2 ? n : n - 1);
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as Pt;
  });
}
export function gear(x: number, y: number, r: number, teeth: number, turn = 0, depth = 0.24): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i < teeth; i++)
    for (const [f, k] of [[-0.3, 1 - depth], [-0.2, 1], [0.2, 1], [0.3, 1 - depth]]) {
      const a = turn + ((i + f) / teeth) * Math.PI * 2;
      p.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]);
    }
  return p;
}
/** A flat-bottomed button seen from the side, its top corners rounded. */
export function dome(x: number, y: number, w: number, h: number, r = h * 0.8): Pt[] {
  const k = Math.min(r, h), q = Math.min(r * 1.5, w);
  return [[x - w, y], ...ring(x - w + q, y - h + k, q, k, 7, Math.PI, Math.PI * 1.5), ...ring(x + w - q, y - h + k, q, k, 7, Math.PI * 1.5, Math.PI * 2), [x + w, y]];
}
/** The front of a nest is a bowl that curls up on both sides of the ball. t runs from its rim (0) to its underside (1). */
export function bowl(x: number, y: number, t: number, n = 27, a0 = 0, a1 = 1): Pt[] {
  return Array.from({ length: n }, (_, i) => { const u = a0 + ((a1 - a0) * i) / (n - 1), a = Math.PI * (1 - u), s = Math.sin(a); return [x + Math.cos(a) * (57 - 5 * t * s), y - 25 + s * (18 + 29 * t) - Math.max(0, Math.abs(u * 2 - 1) - 0.86) * 22 * (1 - t)] as Pt; });
}
export const nestShape = (x: number, y: number): Pt[] => [...bowl(x, y, 0), ...bowl(x, y, 1).reverse()];
/** A strip lies flush with the ground and is cut like an arrow: notched behind, pointed ahead. */
export const ribbon = (b: { x: number; y: number; w: number }, h = 24, k = 0): Pt[] => [[b.x + k, b.y + k * 0.6], [b.x + b.w - 12 - k * 0.4, b.y + k * 0.6], [b.x + b.w - k, b.y + h / 2], [b.x + b.w - 12 - k * 0.4, b.y + h - k * 0.6], [b.x + k, b.y + h - k * 0.6], [b.x + 11 + k, b.y + h / 2]];
export const chevron = (x: number, y: number, w: number, h: number, t = w * 0.52): Pt[] => [[x - w / 2, y - h / 2], [x - w / 2 + t, y - h / 2], [x + w / 2, y], [x - w / 2 + t, y + h / 2], [x - w / 2, y + h / 2], [x + w / 2 - t, y]];
/** A chevron racing along a strip. It grows in at the notch and shrinks away into the point. */
export const runner = (m: { x: number; a: number }, y: number, h = 17): Pt[] => { const k = 0.25 + 0.75 * m.a; return chevron(m.x, y, 19 * k, h * k, 9 * k); };
export function starShape(x: number, y: number, r: number, n = 5, inner = 0.45, turn = -Math.PI / 2): Pt[] {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = turn + (i * Math.PI) / n, k = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * k, y + Math.sin(a) * k] as Pt;
  });
}
export function ridge(r: Rng, x0: number, x1: number, base: number, high: number, peaks: number, rough = 0.5): Pt[] {
  // Uneven peaks joined by broken slopes, never a sine wave.
  const key: Pt[] = [];
  for (let i = 0; i <= peaks * 2; i++) {
    const t = i / (peaks * 2);
    key.push([x0 + (x1 - x0) * t + (i % (peaks * 2) ? r.near(0, ((x1 - x0) / peaks) * 0.35) : 0), i % 2 ? base - high * r.in(0.5, 1) : base - high * r.in(0.02, 0.32)]);
  }
  let p = key;
  for (let k = 0, amp = (high * rough) / 4; k < 3; k++, amp /= 2)
    p = p.flatMap((a, i) => {
      const b = p[i + 1];
      return b ? [a, [(a[0] + b[0]) / 2 + r.near(0, amp), (a[1] + b[1]) / 2 + r.near(0, amp)] as Pt] : [a];
    });
  return p.sort((a, b) => a[0] - b[0]);
}
export const heightAt = (p: Pt[], x: number) => {
  for (let i = 1; i < p.length; i++)
    if (p[i][0] >= x) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i];
      return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
    }
  return p[p.length - 1][1];
};
export function noise(w: number, h: number, seed: number, paint: (v: number, r: Rng) => [number, number, number, number]) {
  const el = document.createElement("canvas"); el.width = w; el.height = h;
  const c = el.getContext("2d")!, d = c.createImageData(w, h), r = rng(seed);
  for (let i = 0; i < d.data.length; i += 4) d.data.set(paint(r(), r), i);
  c.putImageData(d, 0, 0);
  return el;
}
export function script(c: Ctx, s: string, x: number, y: number, size: number, width: number, color: string, align = 0, track = 1.5) {
  c.strokeStyle = color; c.lineWidth = width; c.lineJoin = "round"; c.lineCap = "round";
  for (const st of letters(s, x, y, size, align, track)) { path(c, st, false); c.stroke(); }
}

export type KeyId = keyof Control | "save" | "rewind" | "restart" | "help" | "menu";
export const keyList: [string, string, KeyId][] = [
  ["A D", "Roll", "dir"], ["Space", "Jump", "jump"], ["Shift", "Dash", "dash"], ["Q", "Flip", "flip"], ["W", "Swing", "swing"],
  ["F", "Shelf", "build"], ["V", "Vault", "vault"], ["S", "Stop blue", "twin"], ["E", "Save echo", "save"], ["Z", "Rewind", "rewind"],
];
// ---- the room being played. Backdrops fill the 1920 by 1080 picture, everything else lives in the room's own units.
export type Box = [number, number, number, number];
export type Ground = { x: number; y: number; w: number; ice: boolean };
export const room = { level: sampler as Level, w: W, h: H, z: 1, title: false, keys: [] as [string, string, KeyId][] };
export let cliffs: Ground[] = [], ledges: Ground[] = [], roofs: Ground[] = [], ALL: Box = [0, 0, W, H];
export function enter(level: Level, title = false, keys = keyList) {
  const { w, h } = level.size ?? { w: 1280, h: 720 };
  Object.assign(room, { level, w, h, z: W / w, title, keys }); ALL = [0, 0, w, h];
  const solid = level.floors.filter((f) => ["snow", "ice", "belt"].includes(f.kind)), flat = (f: Level["floors"][number]) => ({ x: f.x, y: f.y, w: f.w, ice: f.kind === "ice" });
  roofs = solid.filter((f) => f.ceiling).map(flat);
  const stand = solid.filter((f) => !f.ceiling).sort((a, b) => a.x - b.x);
  cliffs = cliffsOf(level).map(({ x, y, w, ice }) => ({ x, y, w, ice })); ledges = stand.filter((f) => !cliffs.some((g) => g.y === f.y && f.x >= g.x && f.x + f.w <= g.x + g.w)).map(flat);
  for (const f of cliffs) { if (f.x <= 0) { f.x -= 20; f.w += 20; } if (f.x + f.w >= w - 4) f.w += 24; }
  garlands = wiring(level);
}
/** A string of lights from every plate to what it switches on. `u` runs from the plate to the machine. */
export type Garland = { id: number; to: Point; wire: Pt[]; hooks: Pt[]; bulbs: { x: number; y: number; u: number; a: number }[] };
export let garlands: Garland[] = [];
function wiring(L: Level) {
  const out: Garland[] = [];
  L.sensors.forEach((q, id) => {
    if (q.kind !== "plate") return;
    const uses = [...L.machines.filter((m) => m.power === id).map((m) => ({ x: m.x, y: m.y, l: m.x - 50, r: m.x + 50, rise: 0 })), ...L.floors.filter((f) => f.power === id).map((f) => ({ x: f.x + f.w / 2, y: f.y, l: f.x, r: f.x + f.w, rise: f.rise ?? 0 }))];
    for (const m of uses) {
      const go = Math.sign(m.x - q.x) || 1, x0 = q.x + go * 52, x1 = go > 0 ? m.l : m.r, span = (x1 - x0) * go, end = go > 0 ? m.y : m.y - m.rise, flat = Math.abs(end - q.y) < 8; // A sloping bridge is met at its near end.
      if (span < 44 || span > 620) continue; // Side by side, or too far to follow by eye.
      // Along one floor the string is pinned to the front of it. Between two heights it hangs free.
      const n = flat ? Math.max(1, Math.round(span / 92)) : 1, y0 = flat ? q.y + 47 : q.y + 5, y1 = flat ? y0 : end + 5, sag = flat ? 11 : 22 + span * 0.09;
      const at = (u: number): Pt => { const k = u * n - Math.min(n - 1, Math.floor(u * n)); return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + sag * 4 * k * (1 - k)]; };
      const wire = Array.from({ length: n * 12 + 1 }, (_, i) => at(i / (n * 12))), many = Math.max(3, Math.round(span / 30.7 / n) * n);
      const bulbs = Array.from({ length: many }, (_, i) => { const u = (i + 0.5) / many, [x, y] = at(u), [ax, ay] = at(u - 0.004), [bx, by] = at(u + 0.004); return { x, y, u, a: Math.atan2((by - ay) * go, (bx - ax) * go) }; });
      out.push({ id, to: { x: m.x, y: m.y }, wire: flat ? [[q.x + go * 40, q.y + 4], ...wire, [x1 + go * 6, end + 26]] : wire, hooks: flat ? Array.from({ length: n + 1 }, (_, i) => at(i / n)) : [], bulbs });
    }
  });
  return out;
}
enter(sampler);
type Spiky = { x: number; top: number; bottom: number };
/** Teeth that hang from a ceiling. */
export const hung = (b: Spiky) => b.bottom - b.top < 90 && room.level.floors.some((f) => f.ceiling && Math.abs(f.y - b.top) < 9 && b.x > f.x && b.x < f.x + f.w);
/** Danger as outlines: a row of teeth on the ground or the ceiling, or a barbed post in the air. */
export function spikes(b: Spiky): Pt[][] {
  const h = b.bottom - b.top;
  if (hung(b)) return ([[-25, 0.74], [25, 0.7], [-9, 1.12], [9, 1.02]] as Pt[]).map(([o, k]) => [[b.x + o - 11, b.top - 1], [b.x + o * 1.12, b.top + h * k], [b.x + o + 11, b.top - 1]]);
  if (h < 90 && room.level.floors.some((f) => !f.ceiling && Math.abs(f.y - b.bottom) < 9 && b.x > f.x && b.x < f.x + f.w))
    return ([[-25, 0.74], [25, 0.7], [-9, 1.12], [9, 1.02]] as Pt[]).map(([o, k]) => [[b.x + o - 11, b.bottom + 1], [b.x + o * 1.12, b.bottom - h * k], [b.x + o + 11, b.bottom + 1]]);
  const n = Math.max(2, Math.round((h - 44) / 30)), left: Pt[] = [], right: Pt[] = [], step = (h - 44) / n;
  for (let i = 0; i < n; i++) { const y = b.top + 22 + i * step; right.push([b.x + 8, y], [b.x + 25, y + step * 0.32], [b.x + 8, y + step * 0.7]); left.unshift([b.x - 8, y + step * 0.95], [b.x - 25, y + step * 0.6], [b.x - 8, y + step * 0.26]); }
  return [[[b.x, b.top - 6], ...right, [b.x, b.bottom + 6], ...left]];
}
// ---- snowballs. They pick up snow as they roll, so a long run ends with a visibly bigger ball.
export type Ball = Frame & { k: number; go: number; rush: number; snug?: boolean } & Partial<Dress>; // snug: lying in a nest
/** What gives a plain ball its swagger. tails: the two short ends of its scarf, behind it. look: which way its goggles point, -1 to 1.
 *  up: 1 on the floor, -1 on the ceiling, in between while it turns over. sq: above 0 pressed flat, below 0 stretched. */
export type Dress = { tails: Pt[][]; look: number; up: number; sq: number };
/** Worked out from the last second of the run, so rewinding, pausing and echoes all show the same thing. */
export function dress(track: Frame[], tick: number, time: number, blue = false): Dress {
  const at = (i: number) => { const f = track[Math.max(0, Math.min(track.length - 1, i))]; return blue ? f.twin ?? f : f; }, from = tick - 50, first = at(from);
  let look = 0, face = first.face ?? 0, up = first.flipped ? -1 : 1, sq = 0, dq = 0, lift = 0, was = first;
  for (let i = from; i > 0 && !face; i--) { const d = at(i).x - at(i - 1).x; if (Math.abs(d) > 0.2) face = Math.sign(d); }
  let turn = (look = face ||= 1);
  for (let i = from + 1; i <= tick; i++) {
    const f = at(i), dx = f.x - was.x, t = time * 60 + i - tick, side = f.flipped ? -1 : 1; if (f.face) face = f.face; else if (Math.abs(dx) > 0.2) face = Math.sign(dx);
    up += (side - up) * 0.2; look += (face * (Math.abs(dx) < 0.2 && !f.face && t % 260 > 215 ? -0.5 : 1) - look) * 0.16; turn += (face - turn) * 0.25;
    if (f.ground >= 0 && was.ground < 0) dq += Math.min(0.075, Math.abs(was.vy) / 9000); if (f.ground < 0 && was.ground >= 0) dq -= 0.055;
    dq += -0.16 * sq - 0.24 * dq; sq += dq; lift += ((f.ground >= 0 ? 0 : Math.max(-10, Math.min(12, f.vy * side * 0.02))) - lift) * 0.35;
    was = f;
  }
  // The ends hang behind the ball and lift a little when it flies. On a ceiling the whole scarf is simply the other way up.
  const tails = ([[-15, 24], [-4, 27]] as Pt[]).map(([dx, dy]) => { const a = [-12, 8], b = [-17 + dx * 0.4, 15 - lift * 0.5], e = [-14 + dx, dy - lift * 1.6], m = [2 * b[0] - (a[0] + e[0]) / 2, 2 * b[1] - (a[1] + e[1]) / 2]; return Array.from({ length: 6 }, (_, i): Pt => { const u = i / 5, q = (k: number) => (1 - u) ** 2 * a[k] + 2 * u * (1 - u) * m[k] + u * u * e[k]; return [was.x + q(0) * turn, was.y + q(1) * up]; }); });
  return { tails, look, up, sq: Math.max(-0.16, Math.min(0.16, sq)) };
}
/** A chain of points as a band of cloth: wide at the neck, a little wider at the end, cut like a swallow's tail. */
export function cloth(p: Pt[], w: number): Pt[] {
  const a: Pt[] = [], b: Pt[] = [], n = p.length - 1; let end: Pt = p[n];
  p.forEach(([x, y], i) => { const [x0, y0] = p[Math.max(0, i - 1)], [x1, y1] = p[Math.min(n, i + 1)], d = Math.hypot(x1 - x0, y1 - y0) || 1, k = (w / 2) * (0.78 + 0.5 * (i / n)), nx = (-(y1 - y0) / d) * k, ny = ((x1 - x0) / d) * k; a.push([x + nx, y + ny]); b.unshift([x - nx, y - ny]); if (i === n) end = [x - ((x1 - x0) / d) * w * 0.7, y - ((y1 - y0) / d) * w * 0.7]; });
  return [...a, end, ...b];
}
/** Ski goggles on a ball at (0, 0): the strap, the frame, the lens and the light on it. They stay level while the ball rolls. */
export function goggles(f: Partial<Dress>) {
  const look = f.look ?? 1, up = f.up ?? 1, cx = look * 7.5, cy = -5.5 * up, w = 12.4 - Math.abs(look) * 1.4;
  const oval = (e: number): Pt[] => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.62); return [cx + q(c) * (w + e), cy + up * (q(s) * (7 + e) - (s > 0.6 && Math.abs(c) < 0.45 ? 2.6 : 0))] as Pt; });
  const bend = (y: number): Pt[] => Array.from({ length: 9 }, (_, i) => { const x = -18.6 + (i / 8) * 37.2; return [x, cy + up * (y + 2.2 * (1 - (x / 19) ** 2))] as Pt; });
  return { strap: [...bend(-3.4), ...bend(3).reverse()], frame: oval(2.4), lens: oval(0), glint: [[cx - w * 0.52, cy - 5.4 * up], [cx - w * 0.12, cy - 5.4 * up], [cx - w * 0.44, cy + 4.6 * up], [cx - w * 0.78, cy + 4.6 * up]] as Pt[] };
}
/** The scarf where it goes round the ball. */
export const collar = (f: Partial<Dress>, dy = 0): Pt[] => ring(0, (f.up ?? 1) * (-15 + dy), 27, 27 * (f.up ?? 1), 11, 0.72, Math.PI - 0.72);
/** Paints a spike where it is now. What it is made of was painted once, where it starts. */
export const adrift = (c: Ctx, b: { dx: number; dy: number }, paint: () => void) => { c.save(); c.translate(b.dx, b.dy); paint(); c.restore(); };
const heft = new WeakMap<object, number[]>();
export function grown(track: Frame[], tick: number, blue = false) {
  let sums = heft.get(track); if (!sums) heft.set(track, (sums = [0]));
  if (sums.length > track.length) sums.length = track.length;
  for (let i = sums.length; i < track.length; i++) sums.push(sums[i - 1] + (track[i].ground >= 0 ? Math.abs(track[i].spin - track[i - 1].spin) : 0));
  return 1 + 0.42 * (1 - Math.exp(-(blue ? 0 : sums[Math.min(tick, sums.length - 1)] ?? 0) / 48));
}
/** Which way a ball is heading, and 0 to 1 for how far past plain rolling speed it is. A dash counts as full. */
function pace(track: Frame[], tick: number) {
  const a = track[tick - 1], b = track[tick], v = a && b ? (b.x - a.x) * 60 : 0;
  let go = 0; for (let i = tick; i > 0 && !go; i--) { const d = (track[i]?.x ?? 0) - (track[i - 1]?.x ?? 0); if (track[i] && track[i - 1] && Math.abs(d) > 0.2) go = Math.sign(d); }
  return { go: go || 1, rush: b?.dash ? 1 : Math.max(0, Math.min(1, (Math.abs(v) - 300) / 180)) };
}
/** Paints a ball at its grown size, keeping the point it rolls on where it is. */
export function sized(c: Ctx, f: Ball, paint: () => void) {
  const y = f.y + (f.flipped ? -R : R); const q = f.sq ?? 0; c.save(); c.translate(f.x, y); c.scale(f.k * (1 + q * 0.8), f.k * (1 - q)); c.translate(-f.x, -y); paint(); c.restore();
}
/** Loose snow thrown up behind a rolling ball, and bursts where one lands. */
export function powder(v: View): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const t of [v.loop.path, ...v.loop.tracks]) for (let i = 1; i < 30; i += 2) {
    const n = v.tick - i, a = t[n], b = t[n - 1]; if (!a || !b || a.ground < 0) continue;
    const go = a.x - b.x; if (Math.abs(go) < 1.2) continue;
    const q = rng(n * 77 + 5), s = a.flipped ? -1 : 1, u = i / 30;
    out.push([a.x - Math.sign(go) * (8 + i * q.in(0.4, 1.3)), a.y + s * (R - 2 - i * q.in(0.5, 1.9) + i * i * 0.045), (1 - u) * q.in(1.8, 5.4)]);
  }
  for (const m of v.marks) if (["land", "launch", "break"].includes(m.kind) && m.age < 26) { const q = rng(Math.round(m.x * 3 + m.y)); for (let i = 0; i < 12; i++) { const s = q.in(-3.4, 3.4); out.push([m.x + s * m.age, m.y + R - 3 - q.in(0.6, 3.2) * m.age + m.age * m.age * 0.09, (1 - m.age / 26) * q.in(2, 6)]); } }
  return out;
}
/** The part of a finished picture that stands in front of the far hill: whatever the stencil covers. Painted again after the rolling snowballs. */
export function standing(picture: (c: Ctx) => void, stencil: Pt[][], edge = 0) {
  const l = layer(); l.fillStyle = l.strokeStyle = "#000"; l.lineWidth = edge * 2; l.lineJoin = "round"; for (const p of stencil) { path(l, p); l.fill(); if (edge) l.stroke(); }
  l.globalCompositeOperation = "source-in"; picture(l); l.globalCompositeOperation = "source-over"; return l;
}
/** Height at x along a line of points that runs from left to right. */
export const heightOn = (line: Pt[], x: number) => { let i = 1; while (i < line.length - 1 && line[i][0] < x) i++; const [a, b] = [line[i - 1], line[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
/** Snowballs rolling down the far hillside, growing all the way. They fade out behind anything the player has to read. */
export function hillside(time: number, slope: (x: number) => number, hero: Point): (Ball & { dim: number })[] {
  const L = room.level, busy: Point[] = [hero, ...L.sensors.map((q) => ({ x: q.x, y: q.y - (q.kind === "star" ? 0 : 30) })), ...L.machines, L.goal, ...(L.sockets ?? []), ...(L.twin ? [L.twin.goal, L.twin.spawn] : []), L.spawn];
  return [0, 1, 2].map((i) => { const u = (time / 19 + i / 3 + 0.12) % 1, right = i !== 1, x = right ? -70 + u * 2060 : 1990 - u * 2060, k = 0.34 + u * (0.72 + i * 0.14), y = slope(x) - R, near = Math.min(...busy.map((p) => Math.hypot(p.x * room.z - x, p.y * room.z - y))); return { x, y, spin: ((right ? 1 : -1) * u * 2060) / (R * (0.5 + k * 0.6)), ground: 0, vy: 0, k, go: right ? 1 : -1, rush: 0, dim: Math.max(0, Math.min(1, (near - 80) / 70)) }; });
}

export const names = ["Snowball", "Paradox"];

export function scene(v: View) {
  const { loop, tick } = v, { net } = loop, L = room.level, start = v.loop.path;
  const age = (kind: string, x: number, d = 40) => v.marks.find((m) => m.kind === kind && Math.abs(m.x - x) < d)?.age ?? 999;
  const floors = L.floors.map((f) => ({ ...f, y0: f.y, x: net.left(f, tick), y: net.height(f, tick), on: f.kind === "tram" ? net.departure >= 0 : net.powered(f.power) }));
  const of = (kind: string) => floors.filter((f) => f.kind === kind);
  const sensors = L.sensors.map((q, i) => ({ ...q, on: net.active[i], age: net.seen[i] < 0 ? 999 : tick - net.seen[i], call: Math.min(...L.machines.filter((m) => m.power === i).map((m) => age("dead", m.x)), 999) })), kind = (k: string) => sensors.filter((q) => q.kind === k);
  // `dead` counts from the moment a ball last rolled over a machine that had no power.
  const machine = (k: string) => L.machines.filter((m) => m.kind === k).map((m) => ({ ...m, top: m.top ?? 0, on: net.powered(m.power), wake: sensors[m.power]?.age ?? 999, hit: Math.min(99, age("launch", m.x)), dead: age("dead", m.x) }));
  const snug = (f: Frame) => sensors.some((q) => q.kind === "nest" && Math.hypot(q.x - f.x, q.y - R - f.y) < 42);
  const calm = { go: 1, rush: 0 }, hero: Ball = { ...v.hero, k: grown(start, tick) * (v.hero.size ?? 1), ...pace(start, tick), snug: snug(v.hero), ...dress(start, tick, v.time) }, twin: Ball | undefined = v.hero.twin && { ...v.hero.twin, k: v.hero.twin.size ?? 1, ...calm, ...dress(start, tick, v.time, true) };
  const echoes: Ball[] = v.echoes.map((e, i) => ({ ...e, k: grown(v.loop.tracks[i], tick) * (e.size ?? 1), ...pace(v.loop.tracks[i], tick), snug: snug(e), ...dress(v.loop.tracks[i], tick, v.time + i * 0.7) }));
  const shelves = [...net.floors.slice(L.floors.length), ...v.hero.steps ?? []];
  // Several echoes leave blue in the same spot. Draw one ghost per place.
  const blues: Ball[] = [];
  v.echoes.forEach((e) => { if (e.twin && e.twin.size !== 0 && !blues.some((b) => Math.hypot(b.x - e.twin!.x, b.y - e.twin!.y) < 8)) blues.push({ ...e.twin, k: e.twin.size ?? 1, ...calm }); });
  // A star needs a ball on the floor under it and one on the ceiling over it. These are the two places.
  const surface = (x: number, y: number, roof: boolean) => { const all = L.floors.filter((f) => !!f.ceiling === roof && x > f.x - 4 && x < f.x + f.w + 4 && (roof ? f.y < y : f.y > y)).map((f) => f.y); return all.length ? (roof ? Math.max(...all) + R : Math.min(...all) - R) : y + (roof ? -100 : 100); };
  const near = (q: Point, roof: boolean) => [...v.echoes, v.hero].some((f) => f.ground >= 0 && Math.abs(f.x - q.x) <= 68 && !!f.flipped === roof && (roof ? f.y < q.y : f.y > q.y));
  const blocks = (L.blocks ?? []).map((b, i) => { const o = swayed(b, tick); return { ...b, dx: o.x, dy: o.y, rail: (b.sway?.dy ? [[b.x, b.top + b.sway.dy - 12], [b.x, b.bottom]] : null) as Pt[] | null, broken: !!(((b.lane === 2 ? v.hero.twin : v.hero)?.broken ?? 0) & (1 << i)), age: age("break", b.x, 60) }; });
  const door = (at: Point, blue: boolean, open: boolean) => ({ ...at, blue, open });
  return {
    trams: of("tram").map((t) => { const g = (t.travel ?? 0) / (t.distance || 1), x = t.x + t.w / 2, y = t.y - 173, a = L.floors.find((f) => f.kind === "tram")!, x0 = a.x + a.w / 2, y0 = a.y - 173; return { ...t, mid: x, cy: y, cable: [[x0 - 130, y0 + 130 * g], [x0 + (a.distance ?? 0) + 130, y0 - (a.travel ?? 0) - 130 * g]] as Pt[] }; }),
    lifts: of("lift").map((l) => ({ ...l, head: Math.max(8, l.y0 - (l.travel ?? 0) - 220) })), belts: of("belt"),
    planks: of("bridge").flatMap((b) => { const n = Math.max(2, Math.round(b.w / 23.4)); return Array.from({ length: n }, (_, i) => ({ x: b.x + 2 + (i * b.w) / n, y: b.y - (b.rise * (i + 0.5)) / n, w: b.w / n - 3.2, on: b.on, i })); }),
    plates: kind("plate"), stars: kind("star").map((q) => ({ ...q, low: surface(q.x, q.y, false), high: surface(q.x, q.y, true), lowOn: q.on || near(q, false), highOn: q.on || near(q, true) })), nests: kind("nest"), cogs: kind("switch"), bells: kind("bell"),
    springs: [...machine("launcher"), ...machine("reflector")], winds: machine("wind"),
    halos: (L.sockets ?? []).map((a) => ({ ...a, pinned: net.anchors.includes(a), near: net.socket(v.hero) === a, head: Math.max(0, a.y - 194) })),
    glass: blocks.filter((b) => b.glass), thorns: blocks.filter((b) => !b.glass),
    doors: [door(L.goal, false, net.open && (!!v.close || !L.twin || Math.abs(v.hero.twin!.x - L.twin.goal.x) <= 38)), ...(L.twin ? [door(L.twin.goal, true, v.close ? net.open : Math.abs(v.hero.twin!.x - L.twin.goal.x) <= 38)] : [])],
    shelves, blues, hero, twin, echoes, balls: [...echoes, hero],
    // Lights run out from the plate when it goes down. A dead machine sends a blink back to ask for it.
    garlands: garlands.map((g) => {
      const q = sensors[g.id], first = (net.owners[g.id] & (net.owners[g.id] - 1)) === 0, call = age("dead", g.to.x);
      const lit = (u: number) => q.on ? +(!first || q.age >= u * 20) : call < 84 ? Math.max(0, 1 - Math.abs(1 - u - ((call % 28) / 28) * 1.3 + 0.15) * 6) : 0;
      return { ...g, on: q.on, call, lit, key: q.on && (!first || q.age > 21) ? "on" : !q.on && call >= 84 ? "off" : "run" + (q.on ? q.age : call) };
    }),
  };
}
export type Scene = ReturnType<typeof scene>;
export { R, floorY, type Frame, type Point };

const store = new Map<string, { key: string; l: Ctx }>(), ids = new WeakMap<object, number>();
let serial = 0;
/** Paint once at the exact screen resolution, then copy pixels until the key changes. Move the canvas first and the copy moves with it. */
export function memo(c: Ctx, name: string, key: string | number, box: [number, number, number, number], paint: (l: Ctx) => void) {
  const { a: k, e, f } = c.getTransform(), full = k + "|" + room.level.name + "|" + key, x = Math.floor(box[0] * k), y = Math.floor(box[1] * k);
  let m = store.get(name);
  if (!m || m.key !== full) {
    const w = Math.ceil(box[2] * k) + 1, h = Math.ceil(box[3] * k) + 1, el = m?.l.canvas ?? document.createElement("canvas");
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    const l = el.getContext("2d")!; l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1; l.globalCompositeOperation = "source-over"; l.setLineDash([]); l.clearRect(0, 0, w, h); l.setTransform(k, 0, 0, k, -x, -y);
    paint(l); store.set(name, (m = { key: full, l }));
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(m.l.canvas, x + e, y + f); c.restore();
}
/** The part of the room that holds these points, so a layer is no bigger than what is painted on it. */
export function around(points: Iterable<Pt>, edge: number): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 = Math.max(0, x0 - edge); y0 = Math.max(0, y0 - edge); return x1 < x0 ? [0, 0, 1, 1] : [x0, y0, Math.min(room.w, x1 + edge) - x0, Math.min(room.h, y1 + edge) - y0];
}
/** Where the saved echoes have been, and where the strings of lights hang. */
export const routes = (v: View) => around(v.loop.tracks.flatMap((t) => t.filter((_, i) => i % 6 === 0).map((f): Pt => [f.x, f.y])), 30);
export const lightBox = () => around(garlands.flatMap((g) => g.wire), 36);
/** The two halves of a star light one at a time. */
export function halves(c: Ctx, t: { x: number; y: number; lowOn: boolean; highOn: boolean }, paint: (on: boolean) => void) {
  if (t.lowOn === t.highOn) return paint(t.lowOn); paint(false); c.save(); c.beginPath(); c.rect(t.x - 70, t.highOn ? t.y - 90 : t.y, 140, 90); c.clip(); paint(true); c.restore();
}
export const clockOf = (l: Loop, tick: number) => LIMIT - l.limit + tick;
export const FULL: [number, number, number, number] = [0, 0, W, H], FOOT: [number, number, number, number] = [0, 970, W, 110];
/** Changes whenever the set of saved echoes changes. */
export const takes = (v: View) => v.loop.tracks.map((t) => ids.get(t) ?? (ids.set(t, ++serial), serial)).join();
export const footing = (v: View) => v.caption + v.saved + JSON.stringify(v.keys);
/** Where a launch pad's lid is, and the marks that climb along the path it throws a ball on. */
export type Pad = Device & { on: boolean; hit: number; wake: number; dead: number };
export function launchPad(m: Pad, time: number) {
  const up = m.on ? 36 * Math.exp(-m.hit / 9) * Math.abs(Math.cos(m.hit * 0.36)) + 9 * Math.exp(-m.wake / 8) * Math.abs(Math.sin(m.wake * 0.45)) : 0, side = launchSpeed(m);
  const arrows = !m.on ? [] : [0, 1, 2].map((i) => {
    const u = (time * 0.85 + i / 3) % 1, t = 0.055 + u * 0.2, x = m.x + side * t, y = m.y - launchRise * t + (gravity / 2) * t * t, a = Math.atan2(side, launchRise - gravity * t), cos = Math.cos(a), sin = Math.sin(a), k = 1 - u * 0.25;
    const at = (p: number, q: number): Pt => [x + k * (p * cos - q * sin), y + k * (p * sin + q * cos)];
    return { a: Math.min(1, Math.sin(u * Math.PI) * 1.6), x, y, turn: a, k, p: [at(-16, 6), at(0, -9), at(16, 6), at(16, 15), at(0, 0), at(-16, 15)] };
  });
  return { top: m.y - up, jolt: m.dead < 40 ? Math.sin(m.dead * 1.5) * 3.4 * Math.exp(-m.dead / 9) : 0, arrows };
}
/** Marks that race along a strip: each has a place, and fades in and out at the ends. */
export function racing(b: { x: number; w: number }, time: number, gap: number, speed = 210) {
  const n = Math.max(2, Math.round(b.w / gap)), step = b.w / n;
  return Array.from({ length: n }, (_, i) => { const d = (i * step + time * speed) % b.w; return { x: b.x + d, u: d / b.w, a: Math.min(1, d / 16, (b.w - d) / 16) }; });
}
