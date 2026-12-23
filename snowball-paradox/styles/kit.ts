import { R, floorY, type Frame, type Point, type Control } from "../src/world.ts";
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

// The bottom three floors and the right terrace are cliffs, the rest are ledges.
export const cliffs = [
  { x: -20, y: 940, w: 780 }, { x: 1206, y: 860, w: 344 }, { x: 1704, y: 690, w: 240 },
];
export const ledges = [7, 8, 9, 11, 12, 14, 15].map((i) => sampler.floors[i]);
export const roof = sampler.floors[6];
export const names = ["Snowball", "Paradox"];
export const keyList: [string, string, keyof Control | "save" | "rewind"][] = [
  ["A D", "Roll", "dir"], ["Space", "Jump", "jump"], ["Shift", "Dash", "dash"], ["Q", "Flip", "flip"], ["W", "Swing", "swing"],
  ["F", "Shelf", "build"], ["V", "Vault", "vault"], ["S", "Hold blue", "twin"], ["E", "Save echo", "save"], ["Z", "Rewind", "rewind"],
];
export function scene(v: View) {
  const { loop, tick } = v, { net } = loop, L = sampler;
  const mark = (kind: string, id?: number) => v.marks.find((m) => m.kind === kind && (id === undefined || m.id === id));
  const carry = (i: number) => ({ x: net.left(L.floors[i], tick), y: net.height(L.floors[i], tick), w: L.floors[i].w, on: net.powered(L.floors[i].power) });
  const sensor = (i: number) => ({ ...L.sensors[i], on: net.active[i], age: net.seen[i] < 0 ? 999 : tick - net.seen[i] });
  const socket = L.sockets![0];
  const shelves = [...net.floors.slice(L.floors.length), ...v.hero.steps ?? []];
  // Several echoes leave blue in the same spot. Draw one ghost per place.
  const blues: Frame[] = [];
  v.echoes.forEach((e) => { if (e.twin && !blues.some((b) => Math.hypot(b.x - e.twin!.x, b.y - e.twin!.y) < 8)) blues.push(e.twin); });
  return {
    tram: { ...carry(3), on: net.departure >= 0 }, lift: carry(5), bridge: { ...carry(13) }, belt: L.floors[1], ice: L.floors[4],
    plate: sensor(0), star: sensor(1), nest: sensor(2), blueNest: sensor(3), cogs: [sensor(4), sensor(5)], bells: [sensor(6), sensor(7)],
    spring: { ...L.machines[0], on: net.powered(0), hit: v.marks.find((m) => m.kind === "launch" && Math.abs(m.x - 690) < 40)?.age ?? 99 },
    kicker: { ...L.machines[1], on: net.powered(5), hit: v.marks.find((m) => m.kind === "launch" && Math.abs(m.x - 1752) < 40)?.age ?? 99 },
    wind: { ...L.machines[2], on: net.powered(0) },
    halo: { ...socket, pinned: net.anchors.length > 0, near: !!net.socket(v.hero) },
    glass: { ...L.blocks![0], broken: !!(v.hero.broken ?? 0), age: mark("break")?.age ?? 999 }, thorn: L.blocks![1],
    door: { ...L.goal, open: net.open, age: mark("gate")?.age ?? 999, won: loop.state === "won" }, blueDoor: { ...L.twin!.goal, open: Math.abs(v.hero.twin!.x - L.twin!.goal.x) <= 38 },
    shelves, blues, hero: v.hero, twin: v.hero.twin!, echoes: v.echoes,
  };
}
export type Scene = ReturnType<typeof scene>;
export { R, floorY, type Frame, type Point };

const store = new Map<string, { key: string; l: Ctx }>(), ids = new WeakMap<object, number>();
let serial = 0;
/** Paint once at the exact screen resolution, then copy pixels until the key changes. */
export function memo(c: Ctx, name: string, key: string | number, box: [number, number, number, number], paint: (l: Ctx) => void) {
  const k = c.getTransform().a, full = k + "|" + key, x = Math.floor(box[0] * k), y = Math.floor(box[1] * k);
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
