// Two short scenes played close up by whichever look is on: coming home through the door, and what a star is for.
import { Loop } from "./loop.ts";
import { R, ground, type Frame, type Level, type Track } from "./world.ts";
import type { Ctx, Pt, Ui, View } from "../styles/kit.ts";
import { measure } from "../styles/lettering.ts";
import { shows, type Key, type Prop, type Say } from "./gags.ts";
const flat = (name: string, more: Partial<Level>): Level => ({ name, art: 0, task: "", hint: [], size: { w: 480, h: 270 }, spawn: { x: 60, y: 214 }, goal: { x: 356, y: 214 }, floors: [ground(0, 214, 480)], sensors: [], machines: [], ...more });
export type Cue = "roll" | "lift" | "slam" | "open" | "join" | "enter" | "home" | "shut" | "bonk" | "pop" | "gulp" | "burp" | "rumble" | "hop" | "talk" | "boing" | "smash" | "ding" | "tick" | "beep" | "sour" | "choo" | "brush" | "whoosh" | "star" | "sneeze" | "strike" | "vow";
export type Act = { level: Level; loop: Loop; marks: View["marks"]; done: boolean; hint: string; step(): [Cue, number][]; under(c: Ctx, ui: Ui, time: number): void; over?(c: Ctx, ui: Ui): void; says?: Say[];
  /** How far the picture is knocked aside, and how far it leans in on a point. */ cam?(): { x: number; y: number; k: number; at: { x: number; y: number } };
  /** Where in this scene each door of the room comes to stand: the upper one first when there are two, and the height that parts them. */ doors?: { from: { x: number; y: number }; to: { x: number; y: number } }[]; part?: number };
const ease = (u: number) => 1 - (1 - u) ** 3, unit = (n: number) => Math.max(0, Math.min(1, n)), mix = (a: number, b: number, u: number) => a + (b - a) * u, smooth = (u: number) => u * u * (3 - 2 * u);
/** A steady but uneven number from 0 to 1 for each lump of snow. */
const odd = (n: number) => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
const lump = (x: number, y: number, r: number, n: number, turn = 0): Pt[] => Array.from({ length: 16 }, (_, i): Pt => { const a = (i / 16) * Math.PI * 2 + turn, k = r * (0.92 + Math.sin(a * 2 + odd(n) * 6 - turn * 2) * 0.09 + Math.sin(a * 3 + odd(n + 5) * 6 - turn * 3) * 0.08); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
/** The same lumps kept as pictures, so that dozens of them cost no more than one. */
const stamps = new Map<string, HTMLCanvasElement>(), kinds = new Map<Ui, number>(), FULL = 24, ROOM = 1.7;
function stamp(c: Ctx, ui: Ui, x: number, y: number, r: number, n: number, turn = 0) {
  if (!ui.soft) return ui.snow(c, lump(x, y, r, n, turn));
  if (!kinds.has(ui)) kinds.set(ui, kinds.size); const k = Math.round(c.getTransform().a * 100) / 100, id = n % 12, key = kinds.get(ui) + " " + id + " " + k; let p = stamps.get(key);
  if (!p) { p = document.createElement("canvas"); p.width = p.height = Math.ceil(FULL * ROOM * 2 * k); const g = p.getContext("2d")!; g.scale(k, k); ui.snow(g, lump(FULL * ROOM, FULL * ROOM, FULL, id, id)); stamps.set(key, p); }
  const s = r * ROOM; c.drawImage(p, x - s, y - s, s * 2, s * 2);
}
/** One ball and its own door. `side` is where the ball stands: -1 left of the door, 1 right of it. */
type Lane = { blue: boolean; door: { x: number; y: number }; side: number; spot: number; first: { x: number; y: number; flipped?: boolean }; echoes: { x: number; y: number; flipped?: boolean }[]; late: number };

/** The way home. It starts from the very frame the room ended on: every ball where it stood, facing the way it faced.
 *  The echoes fly in and pack on, the ball swells into a great snowball, its fall blows the door open, and it charges through. With blue in the room both do it at once. */
export function homecoming(room: Loop, name = "giant"): Act {
  const L = room.level, end = room.path[room.tick] ?? room.hero, n = room.tracks.length, both = !!(L.twin && end.twin), last = room.tracks.map((t) => t[Math.min(room.tick, t.length - 1)]);
  const which = (blue: boolean) => (blue ? L.twin!.goal : L.goal), who = (f: Frame, blue: boolean) => (blue ? f.twin ?? f : f);
  // It backs off the way it came, so it goes on facing the way it faced.
  const sideOf = (blue: boolean) => { for (let i = room.tick; i > 0; i--) { const q = who(room.path[i], blue).x - who(room.path[i - 1], blue).x; if (Math.abs(q) > 0.2) return -Math.sign(q); } return Math.sign(who(end, blue).x - which(blue).x) || -1; };
  const w = both ? 640 : 480, h = both ? 360 : 270, floor = both ? 310 : 214, shelf = 150, blueUp = both && L.twin!.goal.y <= L.goal.y, upLeft = both && which(blueUp).x <= which(!blueUp).x;
  const lane = (blue: boolean): Lane => {
    const side = sideOf(blue), up = both && blue === blueUp, x = both ? (up === upLeft ? 178 : 462) : 240 - side * 52, door = { x, y: up ? shelf : floor }, g = which(blue);
    const place = (f: Frame) => { const q = who(f, blue); return { x: Math.max(-40, Math.min(w + 40, door.x + q.x - g.x)), y: Math.max(-30, Math.min(door.y + R, door.y + q.y - g.y)), flipped: q.flipped }; };
    return { blue, door, side, spot: door.x + side * (both ? 84 : 100), first: place(end), echoes: last.map(place), late: up ? 0 : both ? 5 : 0 };
  };
  const lanes = both ? [lane(false), lane(true)] : [lane(false)], big = both ? 1.55 : 1.95, rise = both ? 38 : 58;
  // Any other ending is a script. Everything in it is counted from the door, on the side the ball came from.
  const show = name === "giant" ? null : shows[name].play({ n, both, a: both ? 84 : 100, gap: Math.min(both ? 40 : 46, (both ? 66 : 156) / Math.max(1, n)) }), props = show?.props ?? [], D = lanes[0].door, S = lanes[0].side, X = (p: Prop) => D.x + S * p.u, has = (kind: Prop["kind"]) => props.filter((p) => p.kind === kind);
  const level = flat("Porch " + (both ? "two" + +blueUp + +upLeft : lanes[0].side) + (props.length ? name : ""), { size: { w, h }, spawn: { x: 60, y: floor }, goal: lanes[0].door, floors: [ground(0, floor, w), ...(both ? [ground(upLeft ? 0 : w - 356, shelf, 356)] : [])], ...(both ? { twin: { spawn: { x: 60, y: shelf }, goal: lanes[1].door, mirror: false } } : {}), ...staged() } as Partial<Level>);
  /** The machines a scene asks for are the ones from the rooms, so every look already knows how to draw them. */
  function staged(): Partial<Level> {
    if (!props.length || both) return {}; const belt = has("belt")[0], roof: Level["floors"] = has("roof").map(() => ({ ...ground(0, floor - 174, w, "ice"), ceiling: true })), x0 = belt ? X(belt) - belt.w! / 2 : 0;
    return { floors: [...(belt ? [ground(0, floor, x0), ground(x0, floor, belt.w!, "belt"), ground(x0 + belt.w!, floor, w - x0 - belt.w!)] : [ground(0, floor, w, has("ice").length ? "ice" : "snow")]), ...roof],
      sensors: [...has("bell").map((p) => ({ kind: "bell" as const, x: X(p), y: floor, duration: 30 })), ...has("star").map((p) => ({ kind: "star" as const, x: X(p), y: -200, duration: 600 }))],
      machines: [...has("spring").map((p) => ({ kind: "launcher" as const, x: X(p), y: floor, power: -2, direction: 1 as const })), ...has("fan").map((p) => ({ kind: "wind" as const, x: X(p), y: floor, power: -2, top: 40 }))],
      blocks: has("glass").map((p) => ({ x: X(p), top: -300, bottom: -200, glass: true })), sockets: has("ring").map((p) => ({ x: X(p), y: floor - p.h!, releaseX: 0, transferX: 0 })) };
  }
  const join = (i: number) => 58 + i * Math.min(9, 40 / Math.max(1, n)), top = join(Math.max(0, n - 1)) + 10, slam = top + 16, charge = slam + 32, home = charge + 15, shut = home + 34, stop = shut + 16;
  const packed = (t: number) => { let k = 0; for (let i = 0; i < Math.max(1, n); i++) k += unit((t - join(i)) / 7); return (k / Math.max(1, n)) * unit((t - 20) / 30); };
  const end_ = show ? show.stop : stop;
  const along = (keys: Key[], u0: number, h0: number, t: number) => {
    let p = { t: 0, u: u0, h: h0, size: 1 }; for (const [at, u, h = 0, arc = 0, how, size = p.size] of keys) {
      if (t < at) { const q = unit((t - p.t) / (at - p.t)), e = how === "in" ? q * q : how === "out" ? 1 - (1 - q) ** 2 : how === "lin" ? q : smooth(q); return { u: mix(p.u, u, e), h: mix(p.h, h, q) + arc * 4 * q * (1 - q), size: mix(p.size, size, q) }; } p = { t: at, u, h, size };
    } return p;
  };
  const played = (l: Lane, who: number, keys: Key[], t: number): Spot => {
    const from = who < 0 ? l.first : l.echoes[who], q = along(keys, (from.x - l.door.x) * l.side, l.door.y - R - from.y, t); return { x: l.door.x + l.side * q.u + (show!.strain?.(who, t) ?? 0), y: l.door.y - R - q.h, size: q.size, up: q.h > 1 && !show!.flip?.(who, t), whirl: show!.whirl?.(who, t) ?? 0, flipped: (from.flipped && t < 12) || show!.flip?.(who, t), rope: who < 0 && show!.rope && t >= show!.rope[0] && t < show!.rope[1] ? { x: l.door.x + l.side * show!.rope[2], y: l.door.y - R - show!.rope[3] } : undefined, look: show!.look?.(who, t), slide: show!.slide?.(who, t) };
  };
  /** Where a door is. In one ending it has a will of its own, and after a knock it trembles. */
  const doorAt = (l: Lane, t: number) => { const q = show?.door ? along(show.door, 0, 0, t) : { u: 0, h: 0 }, b = show?.bonks?.findLast((at) => t >= at && t < at + 16); return { x: l.door.x + l.side * q.u + (b === undefined ? 0 : Math.sin((t - b) * 1.9 + 1.5) * -l.side * 4 * (1 - (t - b) / 16)), y: l.door.y - q.h }; };
  const isOpen = (t: number) => (show ? show.open.some(([a, b]) => t >= a && t < b) : t >= slam && t < shut);
  type Spot = { x: number; y: number; size: number; up: boolean; whirl: number; flipped?: boolean; rope?: { x: number; y: number }; look?: number; slide?: boolean };
  const ball = (l: Lane, t0: number): Spot => {
    const t = t0 - l.late * +(t0 > 30), base = l.door.y - R, size0 = 1 + (big - 1) * smooth(packed(t));
    if (t < 24) { const u = unit(t / 20); return { x: mix(l.first.x, l.spot, smooth(u)), y: mix(l.first.y, base, u) - Math.sin(u * Math.PI) * 20, size: 1, up: u < 1, whirl: 0 }; }
    if (t < slam) { const a = smooth(unit((t - 28) / 26)), over = smooth(unit((t - top) / 7)) * 14, drop = unit((t - slam + 8) / 8) ** 2; return { x: l.spot, y: base - (a * rise + over) * (1 - drop) + Math.sin(t * 0.2) * 2 * a * (1 - drop), size: size0, up: t > 28, whirl: a * (0.12 + 0.3 * packed(t)) }; }
    if (t < charge) { const u = smooth(unit((t - slam - 12) / 17)); return { x: l.spot + l.side * u * 26, y: base, size: big, up: false, whirl: 0 }; }
    const u = unit((t - charge) / (home - charge)), from = l.spot + l.side * 26; return { x: mix(from, l.door.x, u * u * (1.6 - 0.6 * u)), y: base - 5 * u, size: u >= 1 ? 0.001 : big * (1 - 0.55 * unit((u - 0.62) / 0.38)), up: false, whirl: 0 };
  };
  const echo = (l: Lane, i: number, t: number): Spot => {
    const from = l.echoes[i], off = 8 + i * 3, on = join(i), u = unit((t - off) / (on - off)), c = ball(l, t), dx = from.x - l.spot, dy = from.y - (l.door.y - R - rise), far = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - l.side * Math.PI * 2.3 * u ** 2.2;
    const wide = both ? 54 : 74, r = u < 0.6 ? mix(far, wide, smooth(u / 0.6)) : mix(wide, 0, ((u - 0.6) / 0.4) ** 2), hub = { x: mix(l.spot, c.x, u), y: mix(l.door.y - R - rise, c.y, u) };
    return { x: hub.x + Math.cos(a) * r, y: Math.min(l.door.y - R, hub.y + Math.sin(a) * r * mix(1, 0.8, u)), size: u >= 1 ? 0 : 1 - 0.4 * u * u, up: u > 0, whirl: 0.25 * +(u > 0), flipped: from.flipped && u < 0.2 };
  };
  const film = (at: (l: Lane, t: number) => Spot): Track => {
    const was = lanes.map((l) => at(l, 0)), spin = lanes.map((_, k) => (k ? 0 : end.spin));
    return Array.from({ length: end_ + 400 }, (_, t): Frame => {
      const [red, blue] = lanes.map((l, k): Frame => { const p = at(l, Math.min(t, end_)), old = was[k]; spin[k] += (p.slide ? 0 : (p.x - old.x) / (R * Math.max(0.5, p.size))) - l.side * p.whirl; was[k] = p; return { x: p.x, y: p.y, size: p.size, spin: spin[k], ground: p.up ? -1 : 0, vy: (p.y - old.y) * 60, face: -l.side * (p.look ?? 1), flipped: p.flipped, rope: p.rope, broken: show?.smash !== undefined && t >= show.smash ? 1 : 0 }; });
      return blue ? { ...red, twin: blue } : red;
    });
  };
  const loop = new Loop(level); loop.tracks = last.map((_, i) => { const keys = show?.echo(i); return film((l, t) => (keys ? played(l, i, keys, t) : echo(l, i, t))); }); loop.reset(); loop.path = film((l, t) => (show ? played(l, -1, show.ball, t) : ball(l, t))); loop.net.open = false; if (props.length && !both) loop.net.anchors = level.sockets ?? [];
  const inside = (c: Ctx) => { c.beginPath(); c.rect(0, 0, w, floor); if (both) c.rect(upLeft ? 0 : w - 360, shelf, 360, 50); for (const { door: d } of lanes) { c.moveTo(d.x - 40, d.y); c.lineTo(d.x - 40, d.y - 68); c.arc(d.x, d.y - 68, 40, Math.PI, 0); c.lineTo(d.x + 40, d.y); c.closePath(); } c.clip("evenodd"); };
  const act: Act = {
    level, loop, marks: [], done: false, hint: "", part: both ? shelf + 34 : undefined,
    doors: lanes.map((l) => ({ from: which(l.blue), to: l.door })).sort((a, b) => a.to.y - b.to.y),
    step() {
      const t = ++loop.tick, cues: [Cue, number][] = []; for (const m of act.marks) m.age++; act.marks = act.marks.filter((m) => m.age < 80);
      if (show) {
        if (props.length && !both) {
          for (const [at, k] of show.rings ?? []) if (Math.round(at) === t) { loop.net.seen[k] = t; loop.net.active[k] = true; } else if (t === Math.round(at) + 30) loop.net.active[k] = false;
          for (const [k, p] of has("star").entries()) { const q = along(p.keys!, p.u, 0, t), star = level.sensors[has("bell").length + k]; star.x = D.x + S * q.u; star.y = floor - R - q.h; loop.net.active[has("bell").length + k] = true; }
          for (const [k, p] of has("glass").entries()) { const q = along(p.keys!, p.u, 260, t), b = level.blocks![k]; b.bottom = floor - q.h; b.top = b.bottom - 96; }
          for (const [k, p] of has("fan").entries()) level.machines[has("spring").length + k].power = t >= p.on![0] && t < p.on![1] ? 0 : -2;
          for (const [k] of has("spring").entries()) level.machines[k].power = 0;
          if (has("fan").length || has("spring").length) loop.net.active[0] = true;
        }
        const was = loop.net.open, now = isOpen(t); loop.net.open = now; if (now !== was) cues.push([now ? "open" : "shut", 0]); if (t === 1) cues.push(["roll", 0]);
        for (const [at, cue, i = 0] of show.cues ?? []) if (Math.round(at) === t) cues.push([cue, i]); for (const [at, , who, text] of show.says) if (Math.round(at) === t) cues.push(["talk", (who + 3) * 100 + text.length]); if (show.flash.some((at) => Math.round(at) === t)) cues.push(["home", 0]);
        for (const [k, l] of lanes.entries()) { const g = doorAt(l, t); if (k) level.twin!.goal = g; else level.goal = g; for (const [at, u, h2 = 0] of show.puffs ?? []) if (Math.round(at) === t) for (const kind of ["launch", "break"]) act.marks.unshift({ kind, x: l.door.x + l.side * u, y: l.door.y - R - h2, age: 0 }); }
        if (t >= end_) act.done = true; if (t > end_ + 390) loop.tick = end_ + 100; return cues;
      }
      if (t === 1) cues.push(["roll", 0]); if (t === 26) cues.push(["lift", 0]);
      for (let i = 0; i < n; i++) if (t === Math.round(join(i))) cues.push(["join", i]);
      for (const [k, l] of lanes.entries()) { const burst = (x: number, y: number, kind = "launch") => act.marks.unshift({ kind, x, y, age: 0 }), at = l.door.y - R;
        if (t === 28 + l.late) burst(l.spot, at); if (t === slam + l.late) { burst(l.spot - 14, at, "land"); burst(l.spot + 14, at, "break"); cues.push(["slam", k]); } if (t === charge + l.late) burst(l.spot + l.side * 30, at); if (t === home + l.late) { burst(l.door.x, at - 10); burst(l.door.x, at - 34, "break"); } if (t === shut + l.late) burst(l.door.x, at, "land"); }
      if (t === slam) { loop.net.open = true; cues.push(["open", 0]); } if (t === charge) cues.push(["enter", 0]); if (t === home) cues.push(["home", 0]); if (t === shut) { loop.net.open = false; cues.push(["shut", 0]); }
      if (t >= stop) act.done = true; if (t > stop + 390) loop.tick = stop + 100; return cues;
    },
    cam() {
      const t = loop.tick, jolt = (from: number, strong: number, long: number) => (t >= from && t < from + long ? strong * (1 - (t - from) / long) ** 2 : 0), q = show ? (show.quakes ?? []).reduce((a, [at, strong]) => a + jolt(at, strong, 16), 0) : jolt(slam, 9, 16) + jolt(home, 7, 18), f = show?.flash[0] ?? 0, lean = show ? smooth(unit((t - f + 26) / 26)) * (1 - ease(unit((t - f) / 22))) : t < home ? smooth(unit((t - slam - 14) / (home - slam - 14))) : 1 - ease(unit((t - home) / 22));
      return { x: Math.sin(t * 2.4) * q, y: Math.cos(t * 3.1) * q * 1.2, k: 1 + lean * (both ? 0.05 : 0.14), at: both ? { x: w / 2, y: h / 2 } : { x: lanes[0].door.x, y: lanes[0].door.y - 44 } };
    },
    under(c, ui, time) {
      const t = loop.tick; for (const l of lanes) {
        const s = show ? t : t - l.late, burst = (at: number) => unit((s - at) / 8) * (1 - unit((s - at - 8) / 26)), g = show ? doorAt(l, t) : l.door;
        const a = show ? Math.max(0, ...show.open.map(([from, to]) => unit((s - from) / 9) * (1 - unit((s - to + 8) / 10)))) : unit((s - slam) / 9) * (1 - unit((s - shut + 8) / 10)), flash = show ? Math.max(0, ...show.flash.map(burst)) : burst(home); if (!a) continue; const x = g.x, y = g.y - 44, reach = both ? 0.42 : 1;
        c.save(); inside(c); if (both && l.door.y === shelf) { c.beginPath(); c.rect(0, 0, w, shelf); c.clip(); }
        for (let i = 0; i < 18; i++) { const long = ((i % 2 ? 96 : 150) * (show ? 0.72 : 1) * a + 420 * flash) * reach, q = (i / 18) * Math.PI * 2 + time * 0.3, v = 0.055 + flash * 0.05; c.save(); ui.ray(c, [[x, y], [x + Math.cos(q - v) * long, y + Math.sin(q - v) * long], [x + Math.cos(q + v) * long, y + Math.sin(q + v) * long]] as Pt[], a * 0.75); c.restore(); }
        c.restore();
      }
    },
    over(c, ui) {
      if (show) return acted(c, ui); const t = loop.tick, few = both ? 0.6 : 1; for (const [k, l] of lanes.entries()) {
        const s = t - l.late * +(t > 30), at = ball(l, t), base = l.door.y;
        // Loose snow is drawn up off the ground and packs on.
        if (s > 26 && s < top) for (let i = 0; i < 26 * few; i++) { const from = 28 + (i / (26 * few)) * (top - 46), u = (s - from) / 18; if (u <= 0 || u >= 1) continue; const side = i % 2 ? 1 : -1, x0 = l.spot + side * (30 + odd(i + k * 40) * 110), a = u * u, x = mix(x0, at.x, a) + side * Math.sin(u * Math.PI) * 14, y = mix(base - 2, at.y, a); ui.snow(c, lump(x, y, mix(2 + odd(i * 3) * 5, 2, u), i, u * 5)); }
        // The fall: a ring runs out along the ground and lumps are thrown up.
        const d = s - slam; if (d >= 0 && d < 30) for (let i = 0; i < 18 * few; i++) { const go = (i / (18 * few) - 0.5) * 2, x = l.spot + Math.sign(go) * 22 * big + go * d * (3 + odd(i) * 2.4), y = base - 4 - Math.max(0, (3.2 + odd(i * 5) * 4.2) * d - 0.24 * d * d); ui.snow(c, lump(x, y, (3 + odd(i * 7) * 7) * (1 - d / 32), i + 60, d * 0.2)); }
        // Through the door: a burst towards the player, and a broken ring of light round it.
        const e = s - home; if (e >= 0 && e < 40) {
          const u = e / 40, r = 30 + ease(u) * (both ? 130 : 260); if (u < 0.8) for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, q = 0.06, thick = 7 * (1 - u / 0.8); const p = (rr: number, aa: number): Pt => [l.door.x + Math.cos(aa) * rr, base - 44 + Math.sin(aa) * rr]; ui.snow(c, [p(r, a - q), p(r + thick, a - q), p(r + thick, a + q), p(r, a + q)]); }
          for (let i = 0; i < 28 * few; i++) { const a = odd(i + 200 + k * 50) * Math.PI * 2, v = (2.2 + odd(i * 11) * 5.6) * few, x = l.door.x + Math.cos(a) * v * e, y = base - 44 + Math.sin(a) * v * e + 0.05 * e * e, near = odd(i * 13); ui.snow(c, lump(x, y, (2.5 + near * near * e * 0.75) * Math.min(1, (42 - e) / 10), i + 120, e * 0.1 * (near - 0.5))); }
        }
      }
      speak(c, ui, act.says!);
    },
  };
  if (show) act.says = show.says; else act.says = [[slam + 6, home - 2, -1, "SNOWBALL!"]];
  const heaps = { ui: null as Ui | null, all: new Map<string, HTMLCanvasElement>() };
  /** Loose snow, the burst at the door and what everyone says. */
  function acted(c: Ctx, ui: Ui) {
    const t = loop.tick; for (const l of lanes) {
      const calm = show!.calm && t >= show!.calm[0] && t < show!.calm[1], pour = (c: Ctx) => show!.snow?.(t, (u, up, r, id, turn = 0) => stamp(c, ui, l.door.x + l.side * u, l.door.y - up, r, id, turn));
      if (!calm) pour(c); else { // A heap that lies still is one picture.
        const k = c.getTransform().a, key = l.blue + " " + k; if (heaps.ui !== ui) { heaps.ui = ui; heaps.all.clear(); } const x = l.door.x - 270, y = l.door.y - 130; let p = heaps.all.get(key);
        if (!p) { p = document.createElement("canvas"); p.width = Math.ceil(540 * k); p.height = Math.ceil(170 * k); const g = p.getContext("2d")!; g.scale(k, k); g.translate(-x, -y); pour(g); heaps.all.set(key, p); } c.drawImage(p, x, y, p.width / k, p.height / k);
      }
      for (const at of show!.flash) { const e = t - at; if (e >= 0 && e < 40) for (let i = 0; i < (both ? 14 : 24); i++) { const a = odd(i + 200) * Math.PI * 2, v = (2.2 + odd(i * 11) * 5.6) * (both ? 0.6 : 1), near = odd(i * 13); stamp(c, ui, l.door.x + Math.cos(a) * v * e, l.door.y - 44 + Math.sin(a) * v * e + 0.05 * e * e, (2.5 + near * near * e * 0.6) * Math.min(1, (42 - e) / 10), i, e * 0.1 * (near - 0.5)); } }
    }
    for (const [from, to, u, h2, text, tilt = 0] of show!.signs ?? []) if (t >= from && t < to) for (const l of lanes) { const z = 1920 / w, long = measure(text, 38) + 56, q = unit((t - from) / 7), pop = from ? q * (1 + Math.sin(q * Math.PI) * 0.3) : 1; c.save(); c.translate(l.door.x + l.side * u, l.door.y - h2); c.scale(pop / z, pop / z); c.rotate(tilt); ui.key(c, [-long / 2, -62, long, 66], true); ui.text(c, text, 0, -15, 38, 0.5, "lit"); c.restore(); }
    speak(c, ui, show!.says);
  }
  function speak(c: Ctx, ui: Ui, says: Say[]) {
    const t = loop.tick, z = 1920 / w; for (const [from, to, who, line] of says) if (t >= from && t < to) for (const [k, l] of lanes.entries()) {
      // Blue does whatever red does. It has nothing to add.
      if (k && who !== -1) continue; const text = k ? "Same." : line, f = who === -3 ? null : who === -2 ? { ...doorAt(l, t), size: 1 } : frameOf(who, t, k), size = 34, long = measure(text, size) + 44, up = who === -2 ? 116 : f ? 26 + 32 * ((f.size ?? 1) - 1) + (both ? 6 : 8) : 0;
      // Someone sits right on top of the speaker: the words go beside it instead.
      if (f && who !== -2 && !k) { const top = [-1, ...loop.tracks.keys()].some((o) => { const g = o === who ? null : frameOf(o, t, 0); return g && (g.size ?? 1) > 0.1 && Math.abs(g.x - f.x) < 24 && f.y - g.y > 20 && f.y - g.y < 60; }); if (top) { const x = f.x * z + l.side * (long / 2 + 110), y = f.y * z; c.save(); c.scale(1 / z, 1 / z); ui.snow(c, [[f.x * z + l.side * 96, y], [f.x * z + l.side * 124, y - 13], [f.x * z + l.side * 124, y + 13]]); ui.key(c, [x - long / 2, y - 30, long, 60], false); ui.text(c, text, x, y + 12, size, 0.5, "key"); c.restore(); continue; } }
      const px = (f ? f.x : w * 0.5 - l.side * 60) * z, py = Math.max(96, (f ? f.y - up : 74) * z), aside = f && who !== -2 ? Math.sign(f.x - l.door.x) * long * 0.28 : 0, x = Math.max(long / 2 + 24, Math.min(1920 - long / 2 - 24, px + aside)), q = unit((t - from) / 7), pop = q < 1 ? q * (1 + Math.sin(q * Math.PI) * 0.35) : 1 - unit((t - to + 4) / 4) * 0.5;
      c.save(); c.scale(1 / z, 1 / z); c.translate(px, py); c.scale(pop, pop); c.translate(-px, -py); const tip = Math.max(x - long / 2 + 30, Math.min(x + long / 2 - 30, px)); if (f) ui.snow(c, [[tip - 13, py - 16], [tip + 13, py - 16], [px, py + 12]]); c.translate(x, py); ui.key(c, [-long / 2, -72, long, 60], false); ui.text(c, text, 0, -30, size, 0.5, "key"); c.restore();
    }
  }
  const frameOf = (who: number, t: number, k: number) => { const f = (who < 0 ? loop.path : loop.tracks[who])[t]; return k ? f.twin! : f; };
  return act;
}

const sky = flat("Star", { spawn: { x: 46, y: 214 }, goal: { x: 420, y: 214 }, floors: [ground(0, 214, 480), { ...ground(60, 46, 290, "ice"), ceiling: true }], sensors: [{ kind: "star", x: 226, y: 126, duration: 600 }] });
/** One ball on the floor, one on the ceiling: played with the real rules, over and over. */
export function starLesson(): Act {
  const loop = new Loop(sky); while (loop.state === "rolling") { if (loop.hero.x > 206 && Math.abs(loop.hero.vx) < 5) { loop.finish(); break; } loop.advance({ dir: loop.hero.x < 206 ? 1 : 0 }); } loop.record();
  let rest = 0; const act: Act = {
    level: sky, loop, marks: [], done: false, hint: "",
    step() {
      for (const m of act.marks) m.age++; act.marks = act.marks.filter((m) => m.age < 80); const t = loop.tick, h = loop.hero;
      if (rest) { if (!--rest) { loop.reset(); act.marks = []; } return []; }
      const on = loop.net.active[0]; loop.advance({ dir: t < 90 ? +(h.x < 86) : t < 196 ? 0 : t < 330 ? +(h.x < 212) : 1, flip: t === 180 || (h.flipped && h.x > 330 && !!on) });
      for (const e of loop.events) if (e.kind !== "tick") act.marks.unshift({ kind: e.kind, id: e.id, x: e.at.x, y: e.at.y, age: 0 });
      act.hint = on ? "Both at once. The star stays lit, and the door opens." : t < 170 ? "Your echo stops on the floor under it. That lights the lower half." : "Now you. Q, then roll along the ceiling to the place above it.";
      if (loop.state !== "rolling") rest = 90; const cues: [Cue, number][] = loop.events.some((e) => e.kind === "trip") ? [["join", 2]] : []; return cues;
    },
    under() {},
  };
  act.hint = "Your echo stops on the floor under it. That lights the lower half."; return act;
}
