// Two short scenes played close up by whichever look is on: coming home through the door, and what a star is for.
import { Loop } from "./loop.ts";
import { R, ground, type Frame, type Level, type Track } from "./world.ts";
import type { Ctx, Pt, Ui, View } from "../styles/kit.ts";
const flat = (name: string, more: Partial<Level>): Level => ({ name, art: 0, task: "", hint: [], size: { w: 480, h: 270 }, spawn: { x: 60, y: 214 }, goal: { x: 356, y: 214 }, floors: [ground(0, 214, 480)], sensors: [], machines: [], ...more });
export type Cue = "roll" | "hop" | "open" | "join" | "enter" | "home";
export type Act = { level: Level; loop: Loop; marks: View["marks"]; done: boolean; hint: string; step(): [Cue, number][]; under(c: Ctx, ui: Ui, time: number): void };
export const porch = flat("Porch", {});
const ease = (u: number) => 1 - (1 - u) ** 3, unit = (n: number) => Math.max(0, Math.min(1, n));

/** The last few metres. Everyone rolls up to the door, it opens, the echoes jump back into the ball, and it goes home. */
export function homecoming(echoes: number): Act {
  const n = echoes, open = 74 + n * 6, join = (i: number) => open + 18 + i * 12, go = open + 26 + n * 12 + (n ? 14 : 0), end = go + 74, floor = 214 - R, door = porch.goal.x, stop = 214;
  const at = (i: number, t: number): { x: number; y: number; size: number } => {
    if (i < 0) {
      const grown = 1 + Array.from({ length: n }, (_, k) => unit((t - join(k) - 12) / 6) * 0.09).reduce((a, b) => a + b, 0), hop = unit((t - open + 26) / 24), out = unit((t - go) / 40), into = unit((t - go - 34) / 34);
      return { x: -60 + (stop + 60) * ease(unit(t / 62)) + (door - stop) * out * out * (3 - 2 * out), y: floor - Math.sin(hop * Math.PI) * 26 * +(hop < 1) - into * 7, size: grown * (1 - ease(into) * 0.999) };
    }
    const wait = 9 + i * 8, rest = stop - (i + 1) * Math.min(46, 210 / n), here = -60 + (rest + 60) * ease(unit((t - wait) / 62)), u = unit((t - join(i)) / 13);
    return { x: here + (stop - here) * u, y: floor - Math.sin(u * Math.PI) * 52, size: u >= 1 ? 0 : 1 - 0.45 * u * u };
  };
  const film = (i: number): Track => { let spin = 0, was = at(i, 0); return Array.from({ length: end + 400 }, (_, t): Frame => { const p = at(i, Math.min(t, end)), up = p.y < floor - 0.5 && p.size > 0.6; spin += (p.x - was.x) / R; const f = { ...p, spin, ground: up ? -1 : 0, vy: (p.y - was.y) * 60 }; was = p; return f; }); };
  const loop = new Loop(porch); loop.tracks = Array.from({ length: n }, (_, i) => film(i)); loop.reset(); loop.path = film(-1); loop.net.open = false;
  const act: Act = {
    level: porch, loop, marks: [], done: false, hint: "",
    step() {
      const t = ++loop.tick, cues: [Cue, number][] = []; for (const m of act.marks) m.age++; act.marks = act.marks.filter((m) => m.age < 80);
      const burst = (x: number, y: number, kind = "launch") => act.marks.unshift({ kind, x, y, age: 0 });
      if (t === 2) cues.push(["roll", 0]); if (t === open - 25) cues.push(["hop", 0]); if (t === open - 1) burst(stop, floor, "land");
      if (t === open) { loop.net.open = true; cues.push(["open", 0]); }
      for (let i = 0; i < n; i++) if (t === join(i) + 12) { cues.push(["join", i]); burst(stop, floor - 6); }
      if (t === go) cues.push(["enter", 0]); if (t === go + 66) { cues.push(["home", 0]); burst(door, floor - 16); burst(door, floor - 40, "break"); }
      if (t >= end + 12) act.done = true; if (t > end + 390) loop.tick = end + 100; return cues;
    },
    under(c, ui, time) {
      const t = loop.tick, a = unit((t - open) / 16), big = unit((t - go) / 60), x = door, y = 214 - 44; if (!a) return;
      c.save(); c.beginPath(); c.rect(0, 0, 480, 214); c.moveTo(x - 40, 214); c.lineTo(x - 40, 214 - 68); c.arc(x, 214 - 68, 40, Math.PI, 0); c.lineTo(x + 40, 214); c.closePath(); c.clip("evenodd");
      for (let i = 0; i < 18; i++) { const long = (i % 2 ? 96 : 150) * a + big * (i % 2 ? 210 : 330), q = (i / 18) * Math.PI * 2 + time * 0.16, w = 0.055 + big * 0.045; c.save(); ui.ray(c, [[x, y], [x + Math.cos(q - w) * long, y + Math.sin(q - w) * long], [x + Math.cos(q + w) * long, y + Math.sin(q + w) * long]] as Pt[], a * 0.75); c.restore(); }
      c.restore();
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
