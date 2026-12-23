import { R, floorY, type Frame, type Point, type Control, type Level } from "../src/world.ts";
import type { Loop } from "../src/loop.ts";
import { sampler } from "./level.ts";
import { letters } from "./lettering.ts";
export const W = 1920, H = 1080;
export type Ctx = CanvasRenderingContext2D;
export type View = {
  loop: Loop; tick: number; time: number; hero: Frame; echoes: Frame[];
  caption: string; keys: Control; saved: boolean; watching: boolean; take: number;
  marks: { kind: string; id?: number; x: number; y: number; age: number }[];
};
export type Style = { id: string; name: string; load(): Promise<void>; draw(c: Ctx, v: View): void };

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

// ---- the room being played. Backdrops fill the 1920 by 1080 picture, everything else lives in the room's own units.
export type Box = [number, number, number, number];
export type Ground = { x: number; y: number; w: number; ice: boolean };
export const room = { level: sampler as Level, w: W, h: H, z: 1 };
export let cliffs: Ground[] = [], ledges: Ground[] = [], roofs: Ground[] = [], ALL: Box = [0, 0, W, H];
export function enter(level: Level) {
  const { w, h } = level.size ?? { w: 1280, h: 720 };
  Object.assign(room, { level, w, h, z: W / w }); ALL = [0, 0, w, h];
  const solid = level.floors.filter((f) => ["snow", "ice", "belt"].includes(f.kind)), flat = (f: Level["floors"][number]) => ({ x: f.x, y: f.y, w: f.w, ice: f.kind === "ice" });
  roofs = solid.filter((f) => f.ceiling).map(flat);
  const stand = solid.filter((f) => !f.ceiling).sort((a, b) => a.x - b.x);
  // Ground reaches the bottom of the picture unless something runs underneath it.
  const under = (f: Level["floors"][number]) => level.floors.some((o) => o !== f && !o.ceiling && o.y > f.y + 30 && o.x < f.x + f.w - 6 && o.x + o.w > f.x + 6);
  const deep = (f: Level["floors"][number]) => !under(f) && (f.y > h * 0.7 || f.x <= 0 || f.x + f.w >= w - 4);
  cliffs = []; ledges = stand.filter((f) => !deep(f)).map(flat);
  for (const f of stand.filter(deep)) {
    const g = flat(f), last = cliffs[cliffs.length - 1];
    if (last && last.y === g.y && last.ice === g.ice && Math.abs(last.x + last.w - g.x) < 3) last.w = g.x + g.w - last.x; else cliffs.push(g);
  }
  for (const f of cliffs) { if (f.x <= 0) { f.x -= 20; f.w += 20; } if (f.x + f.w >= w - 4) f.w += 24; }
}
enter(sampler);
/** Danger as outlines: a row of teeth on the ground, or a barbed post hanging in the air. */
export function spikes(b: { x: number; top: number; bottom: number }): Pt[][] {
  const h = b.bottom - b.top;
  if (h < 90 && room.level.floors.some((f) => !f.ceiling && Math.abs(f.y - b.bottom) < 9 && b.x > f.x && b.x < f.x + f.w))
    return ([[-25, 0.74], [25, 0.7], [-9, 1.12], [9, 1.02]] as Pt[]).map(([o, k]) => [[b.x + o - 11, b.bottom + 1], [b.x + o * 1.12, b.bottom - h * k], [b.x + o + 11, b.bottom + 1]]);
  const n = Math.max(2, Math.round((h - 44) / 30)), left: Pt[] = [], right: Pt[] = [], step = (h - 44) / n;
  for (let i = 0; i < n; i++) { const y = b.top + 22 + i * step; right.push([b.x + 8, y], [b.x + 25, y + step * 0.32], [b.x + 8, y + step * 0.7]); left.unshift([b.x - 8, y + step * 0.95], [b.x - 25, y + step * 0.6], [b.x - 8, y + step * 0.26]); }
  return [[[b.x, b.top - 6], ...right, [b.x, b.bottom + 6], ...left]];
}
// ---- snowballs. They pick up snow as they roll, so a long run ends with a visibly bigger ball.
export type Ball = Frame & { k: number };
const heft = new WeakMap<object, number[]>();
export function grown(track: Frame[], tick: number, blue = false) {
  let sums = heft.get(track); if (!sums) heft.set(track, (sums = [0]));
  if (sums.length > track.length) sums.length = track.length;
  for (let i = sums.length; i < track.length; i++) sums.push(sums[i - 1] + (track[i].ground >= 0 ? Math.abs(track[i].spin - track[i - 1].spin) : 0));
  return 1 + 0.42 * (1 - Math.exp(-(blue ? 0 : sums[Math.min(tick, sums.length - 1)] ?? 0) / 48));
}
/** Paints a ball at its grown size, keeping the point it rolls on where it is. */
export function sized(c: Ctx, f: Ball, paint: () => void) {
  const y = f.y + (f.flipped ? -R : R); c.save(); c.translate(f.x, y); c.scale(f.k, f.k); c.translate(-f.x, -y); paint(); c.restore();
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
/** Snowballs rolling down the far hillside, growing all the way. */
export function hillside(time: number, slope: (x: number) => number): Ball[] {
  return [0, 1, 2].map((i) => { const u = (time / 19 + i / 3 + 0.12) % 1, right = i !== 1, x = right ? -70 + u * 2060 : 1990 - u * 2060, k = 0.45 + u * (1.5 + i * 0.25); return { x, y: slope(x) - R, spin: ((right ? 1 : -1) * u * 2060) / (R * (0.5 + k * 0.6)), ground: 0, vy: 0, k }; });
}

export const names = ["Snowball", "Paradox"];
export const keyList: [string, string, keyof Control | "save" | "rewind"][] = [
  ["A D", "Roll", "dir"], ["Space", "Jump", "jump"], ["Shift", "Dash", "dash"], ["Q", "Flip", "flip"], ["W", "Swing", "swing"],
  ["F", "Shelf", "build"], ["V", "Vault", "vault"], ["S", "Park blue", "twin"], ["E", "Save echo", "save"], ["Z", "Rewind", "rewind"],
];
export function scene(v: View) {
  const { loop, tick } = v, { net } = loop, L = room.level, start = v.loop.path;
  const age = (kind: string, x: number, d = 40) => v.marks.find((m) => m.kind === kind && Math.abs(m.x - x) < d)?.age ?? 999;
  const floors = L.floors.map((f) => ({ ...f, y0: f.y, x: net.left(f, tick), y: net.height(f, tick), on: f.kind === "tram" ? net.departure >= 0 : net.powered(f.power) }));
  const of = (kind: string) => floors.filter((f) => f.kind === kind);
  const sensors = L.sensors.map((q, i) => ({ ...q, on: net.active[i], age: net.seen[i] < 0 ? 999 : tick - net.seen[i] })), kind = (k: string) => sensors.filter((q) => q.kind === k);
  const machine = (k: string) => L.machines.filter((m) => m.kind === k).map((m) => ({ ...m, top: m.top ?? 0, on: net.powered(m.power), hit: Math.min(99, age("launch", m.x)) }));
  const hero: Ball = { ...v.hero, k: grown(start, tick) }, twin: Ball | undefined = v.hero.twin && { ...v.hero.twin, k: 1 };
  const echoes: Ball[] = v.echoes.map((e, i) => ({ ...e, k: grown(v.loop.tracks[i], tick) }));
  const shelves = [...net.floors.slice(L.floors.length), ...v.hero.steps ?? []];
  // Several echoes leave blue in the same spot. Draw one ghost per place.
  const blues: Ball[] = [];
  v.echoes.forEach((e) => { if (e.twin && !blues.some((b) => Math.hypot(b.x - e.twin!.x, b.y - e.twin!.y) < 8)) blues.push({ ...e.twin, k: 1 }); });
  const blocks = (L.blocks ?? []).map((b, i) => ({ ...b, broken: !!(((b.lane === 2 ? v.hero.twin : v.hero)?.broken ?? 0) & (1 << i)), age: age("break", b.x, 60) }));
  const door = (at: Point, blue: boolean, open: boolean) => ({ ...at, blue, open });
  return {
    trams: of("tram").map((t) => { const g = (t.travel ?? 0) / (t.distance || 1), x = t.x + t.w / 2, y = t.y - 173, a = L.floors.find((f) => f.kind === "tram")!, x0 = a.x + a.w / 2, y0 = a.y - 173; return { ...t, mid: x, cy: y, cable: [[x0 - 130, y0 + 130 * g], [x0 + (a.distance ?? 0) + 130, y0 - (a.travel ?? 0) - 130 * g]] as Pt[] }; }),
    lifts: of("lift").map((l) => ({ ...l, head: Math.max(8, l.y0 - (l.travel ?? 0) - 220) })), belts: of("belt"),
    planks: of("bridge").flatMap((b) => { const n = Math.max(2, Math.round(b.w / 23.4)); return Array.from({ length: n }, (_, i) => ({ x: b.x + 2 + (i * b.w) / n, y: b.y - (b.rise * (i + 0.5)) / n, w: b.w / n - 3.2, on: b.on, i })); }),
    plates: kind("plate"), stars: kind("star"), nests: kind("nest"), cogs: kind("switch"), bells: kind("bell"),
    springs: [...machine("launcher"), ...machine("reflector")], winds: machine("wind"),
    halos: (L.sockets ?? []).map((a) => ({ ...a, pinned: net.anchors.includes(a), near: net.socket(v.hero) === a, head: Math.max(0, a.y - 194) })),
    glass: blocks.filter((b) => b.glass), thorns: blocks.filter((b) => !b.glass),
    doors: [door(L.goal, false, net.open), ...(L.twin ? [door(L.twin.goal, true, Math.abs(v.hero.twin!.x - L.twin.goal.x) <= 38)] : [])],
    shelves, blues, hero, twin, echoes, balls: [...echoes, hero],
  };
}
export type Scene = ReturnType<typeof scene>;
export { R, floorY, type Frame, type Point };

const store = new Map<string, { key: string; l: Ctx }>(), ids = new WeakMap<object, number>();
let serial = 0;
/** Paint once at the exact screen resolution, then copy pixels until the key changes. */
export function memo(c: Ctx, name: string, key: string | number, box: [number, number, number, number], paint: (l: Ctx) => void) {
  const k = c.getTransform().a, full = k + "|" + room.level.name + "|" + key, x = Math.floor(box[0] * k), y = Math.floor(box[1] * k);
  let m = store.get(name);
  if (!m || m.key !== full) {
    const w = Math.ceil(box[2] * k) + 1, h = Math.ceil(box[3] * k) + 1, el = m?.l.canvas ?? document.createElement("canvas");
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    const l = el.getContext("2d")!; l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1; l.globalCompositeOperation = "source-over"; l.setLineDash([]); l.clearRect(0, 0, w, h); l.setTransform(k, 0, 0, k, -x, -y);
    paint(l); store.set(name, (m = { key: full, l }));
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(m.l.canvas, x, y); c.restore();
}
export const FULL: [number, number, number, number] = [0, 0, W, H], FOOT: [number, number, number, number] = [0, 970, W, 110];
/** Changes whenever the set of saved echoes changes. */
export const takes = (v: View) => v.loop.tracks.map((t) => ids.get(t) ?? (ids.set(t, ++serial), serial)).join();
export const footing = (v: View) => v.caption + v.saved + JSON.stringify(v.keys);
/** Everything a launch pad needs: how far the lid has sprung, and arrows that climb the way it throws. */
export function launchPad(m: { x: number; y: number; on: boolean; hit: number; direction?: number }, time: number) {
  const up = m.on ? 34 * Math.exp(-m.hit / 9) * Math.abs(Math.cos(m.hit * 0.36)) : 0, lean = (m.direction ?? 1) * 0.3;
  const arrows = [0, 1].map((i) => { const u = m.on ? (time * 1.3 + i / 2) % 1 : 0.2 + i * 0.5, d = 34 + u * 46, x = m.x + Math.sin(lean) * d, y = m.y - Math.cos(lean) * d; const at = (a: number, b: number): Pt => [x + a * Math.cos(lean) - b * Math.sin(lean), y + a * Math.sin(lean) + b * Math.cos(lean)]; return { a: m.on ? Math.sin(u * Math.PI) : 1, p: [at(-15, 5), at(0, -9), at(15, 5), at(15, 13), at(0, -1), at(-15, 13)] }; });
  return { top: m.y - up, arrows };
}
