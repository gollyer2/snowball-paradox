// Two short scenes played close up by whichever look is on: coming home through the door, and what a star is for.
import { Loop } from "./loop.ts";
import { R, ground, type Frame, type Level, type Track } from "./world.ts";
import type { Ctx, Pt, Ui, View } from "../styles/kit.ts";
const flat = (name: string, more: Partial<Level>): Level => ({ name, art: 0, task: "", hint: [], size: { w: 480, h: 270 }, spawn: { x: 60, y: 214 }, goal: { x: 356, y: 214 }, floors: [ground(0, 214, 480)], sensors: [], machines: [], ...more });
export type Cue = "roll" | "lift" | "slam" | "open" | "join" | "enter" | "home" | "shut";
export type Act = { level: Level; loop: Loop; marks: View["marks"]; done: boolean; hint: string; step(): [Cue, number][]; under(c: Ctx, ui: Ui, time: number): void; over?(c: Ctx, ui: Ui): void;
  /** How far the picture is knocked aside, and how far it leans in on a point. */ cam?(): { x: number; y: number; k: number; at: { x: number; y: number } };
  /** Where in this scene each door of the room comes to stand: the upper one first when there are two, and the height that parts them. */ doors?: { from: { x: number; y: number }; to: { x: number; y: number } }[]; part?: number };
const ease = (u: number) => 1 - (1 - u) ** 3, unit = (n: number) => Math.max(0, Math.min(1, n)), mix = (a: number, b: number, u: number) => a + (b - a) * u, smooth = (u: number) => u * u * (3 - 2 * u);
/** A steady but uneven number from 0 to 1 for each lump of snow. */
const odd = (n: number) => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
const lump = (x: number, y: number, r: number, n: number, turn = 0): Pt[] => Array.from({ length: 16 }, (_, i): Pt => { const a = (i / 16) * Math.PI * 2 + turn, k = r * (0.92 + Math.sin(a * 2 + odd(n) * 6 - turn * 2) * 0.09 + Math.sin(a * 3 + odd(n + 5) * 6 - turn * 3) * 0.08); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
/** One ball and its own door. `side` is where the ball stands: -1 left of the door, 1 right of it. */
type Lane = { blue: boolean; door: { x: number; y: number }; side: number; spot: number; first: { x: number; y: number; flipped?: boolean }; echoes: { x: number; y: number; flipped?: boolean }[]; late: number };

/** The way home. It starts from the very frame the room ended on: every ball where it stood, facing the way it faced.
 *  The echoes fly in and pack on, the ball swells into a great snowball, its fall blows the door open, and it charges through. With blue in the room both do it at once. */
export function homecoming(room: Loop): Act {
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
  const level = flat("Porch " + (both ? "two" + +blueUp + +upLeft : lanes[0].side), { size: { w, h }, spawn: { x: 60, y: floor }, goal: lanes[0].door, floors: [ground(0, floor, w), ...(both ? [ground(upLeft ? 0 : w - 356, shelf, 356)] : [])], ...(both ? { twin: { spawn: { x: 60, y: shelf }, goal: lanes[1].door, mirror: false } } : {}) } as Partial<Level>);
  const join = (i: number) => 58 + i * Math.min(9, 40 / Math.max(1, n)), top = join(Math.max(0, n - 1)) + 10, slam = top + 16, charge = slam + 32, home = charge + 15, shut = home + 34, stop = shut + 16;
  const packed = (t: number) => { let k = 0; for (let i = 0; i < Math.max(1, n); i++) k += unit((t - join(i)) / 7); return (k / Math.max(1, n)) * unit((t - 20) / 30); };
  type Spot = { x: number; y: number; size: number; up: boolean; whirl: number; flipped?: boolean };
  const ball = (l: Lane, t0: number): Spot => {
    const t = t0 - l.late * +(t0 > 30), base = l.door.y - R, size0 = 1 + (big - 1) * smooth(packed(t));
    if (t < 24) { const u = unit(t / 20); return { x: mix(l.first.x, l.spot, smooth(u)), y: mix(l.first.y, base, u) - Math.sin(u * Math.PI) * 20, size: 1, up: u < 1, whirl: 0 }; }
    if (t < slam) { const a = smooth(unit((t - 28) / 26)), over = smooth(unit((t - top) / 7)) * 14, drop = unit((t - slam + 8) / 8) ** 2; return { x: l.spot, y: base - (a * rise + over) * (1 - drop) + Math.sin(t * 0.2) * 2 * a * (1 - drop), size: size0, up: t > 28, whirl: a * (0.12 + 0.3 * packed(t)) }; }
    if (t < charge) { const u = smooth(unit((t - slam - 12) / 17)); return { x: l.spot + l.side * u * 26, y: base, size: big, up: false, whirl: 0 }; }
    const u = unit((t - charge) / (home - charge)), from = l.spot + l.side * 26; return { x: mix(from, l.door.x, u * u * (1.6 - 0.6 * u)), y: base - 5 * u, size: u >= 1 ? 0.001 : big * (1 - 0.55 * unit((u - 0.62) / 0.38)), up: false, whirl: 0 };
  };
  const echo = (l: Lane, i: number, t: number): Spot => {
    const from = l.echoes[i], off = 8 + i * 3, on = join(i), u = unit((t - off) / (on - off)), c = ball(l, t), dx = from.x - l.spot, dy = from.y - (l.door.y - R - rise), far = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - l.side * Math.PI * 2.3 * u ** 1.4;
    const wide = both ? 54 : 74, r = u < 0.6 ? mix(far, wide, smooth(u / 0.6)) : mix(wide, 0, ((u - 0.6) / 0.4) ** 2), hub = { x: mix(l.spot, c.x, u), y: mix(l.door.y - R - rise, c.y, u) };
    return { x: hub.x + Math.cos(a) * r, y: Math.min(l.door.y - R, hub.y + Math.sin(a) * r * mix(1, 0.8, u)), size: u >= 1 ? 0 : 1 - 0.4 * u * u, up: u > 0, whirl: 0.25 * +(u > 0), flipped: from.flipped && u < 0.2 };
  };
  const film = (at: (l: Lane, t: number) => Spot): Track => {
    const was = lanes.map((l) => at(l, 0)), spin = lanes.map((_, k) => (k ? 0 : end.spin));
    return Array.from({ length: stop + 400 }, (_, t): Frame => {
      const [red, blue] = lanes.map((l, k): Frame => { const p = at(l, Math.min(t, stop)), old = was[k]; spin[k] += (p.x - old.x) / (R * Math.max(0.5, p.size)) - l.side * p.whirl; was[k] = p; return { x: p.x, y: p.y, size: p.size, spin: spin[k], ground: p.up ? -1 : 0, vy: (p.y - old.y) * 60, face: -l.side, flipped: p.flipped }; });
      return blue ? { ...red, twin: blue } : red;
    });
  };
  const loop = new Loop(level); loop.tracks = last.map((_, i) => film((l, t) => echo(l, i, t))); loop.reset(); loop.path = film(ball); loop.net.open = false;
  const inside = (c: Ctx) => { c.beginPath(); c.rect(0, 0, w, floor); if (both) c.rect(upLeft ? 0 : w - 360, shelf, 360, 50); for (const { door: d } of lanes) { c.moveTo(d.x - 40, d.y); c.lineTo(d.x - 40, d.y - 68); c.arc(d.x, d.y - 68, 40, Math.PI, 0); c.lineTo(d.x + 40, d.y); c.closePath(); } c.clip("evenodd"); };
  const act: Act = {
    level, loop, marks: [], done: false, hint: "", part: both ? shelf + 34 : undefined,
    doors: lanes.map((l) => ({ from: which(l.blue), to: l.door })).sort((a, b) => a.to.y - b.to.y),
    step() {
      const t = ++loop.tick, cues: [Cue, number][] = []; for (const m of act.marks) m.age++; act.marks = act.marks.filter((m) => m.age < 80);
      if (t === 1) cues.push(["roll", 0]); if (t === 26) cues.push(["lift", 0]);
      for (let i = 0; i < n; i++) if (t === Math.round(join(i))) cues.push(["join", i]);
      for (const [k, l] of lanes.entries()) { const burst = (x: number, y: number, kind = "launch") => act.marks.unshift({ kind, x, y, age: 0 }), at = l.door.y - R;
        if (t === 28 + l.late) burst(l.spot, at); if (t === slam + l.late) { burst(l.spot - 14, at, "land"); burst(l.spot + 14, at, "break"); cues.push(["slam", k]); } if (t === charge + l.late) burst(l.spot + l.side * 30, at); if (t === home + l.late) { burst(l.door.x, at - 10); burst(l.door.x, at - 34, "break"); } if (t === shut + l.late) burst(l.door.x, at, "land"); }
      if (t === slam) { loop.net.open = true; cues.push(["open", 0]); } if (t === charge) cues.push(["enter", 0]); if (t === home) cues.push(["home", 0]); if (t === shut) { loop.net.open = false; cues.push(["shut", 0]); }
      if (t >= stop) act.done = true; if (t > stop + 390) loop.tick = stop + 100; return cues;
    },
    cam() {
      const t = loop.tick, jolt = (from: number, strong: number, long: number) => (t >= from && t < from + long ? strong * (1 - (t - from) / long) ** 2 : 0), q = jolt(slam, 9, 16) + jolt(home, 7, 18), lean = t < home ? smooth(unit((t - slam - 14) / (home - slam - 14))) : 1 - ease(unit((t - home) / 22));
      return { x: Math.sin(t * 2.4) * q, y: Math.cos(t * 3.1) * q * 1.2, k: 1 + lean * (both ? 0.05 : 0.14), at: both ? { x: w / 2, y: h / 2 } : { x: lanes[0].door.x, y: lanes[0].door.y - 44 } };
    },
    under(c, ui, time) {
      const t = loop.tick; for (const l of lanes) {
        const s = t - l.late, a = unit((s - slam) / 9) * (1 - unit((s - shut + 8) / 10)), flash = unit((s - home) / 8) * (1 - unit((s - home - 8) / 26)); if (!a) continue; const x = l.door.x, y = l.door.y - 44, reach = both ? 0.42 : 1;
        c.save(); inside(c); if (both && l.door.y === shelf) { c.beginPath(); c.rect(0, 0, w, shelf); c.clip(); }
        for (let i = 0; i < 18; i++) { const long = ((i % 2 ? 96 : 150) * a + 420 * flash) * reach, q = (i / 18) * Math.PI * 2 + time * 0.3, v = 0.055 + flash * 0.05; c.save(); ui.ray(c, [[x, y], [x + Math.cos(q - v) * long, y + Math.sin(q - v) * long], [x + Math.cos(q + v) * long, y + Math.sin(q + v) * long]] as Pt[], a * 0.75); c.restore(); }
        c.restore();
      }
    },
    over(c, ui) {
      const t = loop.tick, few = both ? 0.6 : 1; for (const [k, l] of lanes.entries()) {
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
    },
  };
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
