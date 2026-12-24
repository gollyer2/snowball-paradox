// Knows how every room can be solved: which step a player is on, and the path that step takes.
import { Loop } from "./loop.ts";
import { overlaps } from "./signals.ts";
import { stageOf as finale } from "../styles/coach.ts";
import { measure } from "../styles/lettering.ts";
import { sampler } from "../styles/level.ts";
import type { Room } from "./campaign.ts";
import { type Track } from "./world.ts";

/** x, y is where the ball is when the key goes down. at is the middle of the sign. */
/** A sign stands with its foot at x, y on the path. Its board is centred on cx, at. */
export type Sign = { x: number; y: number; cx: number; at: number; up: number; text: string };
export type Box = [left: number, top: number, right: number, bottom: number];
/** The last room is wider and drawn smaller, so its signs are made bigger. */
export const signScale = (room: Room) => (room.level === sampler ? 1.5 : 1);
export const board = (s: Sign, f: number): Box => { const w = measure(s.text, 15 * f) / 2 + 12 * f; return [s.cx - w, s.at - 15 * f, s.cx + w, s.at + 15 * f]; };
export const meet = (a: Box, b: Box, gap = 0) => a[0] < b[2] + gap && b[0] < a[2] + gap && a[1] < b[3] + gap && b[1] < a[3] + gap;
/** Whether the post of a sign runs behind the board of another. */
export const crosses = (s: Sign, b: Box) => { for (let i = 1; i < 20; i++) { const k = i / 20, x = s.x + (s.cx - s.x) * k, y = s.y + (s.at - s.y) * k; if (x > b[0] - 3 && x < b[2] + 3 && y > b[1] - 3 && y < b[3] + 3) return true; } return false; };
/** What a set of saved echoes manages while nobody else moves. */
function gains(room: Room, tracks: Track[]) {
  const l = new Loop(room.level), got = new Set<string>();
  l.tracks = tracks.slice(); l.reset();
  l.net.floors.slice(room.level.floors.length).forEach((_, i) => got.add("shelf" + i));
  l.net.anchors.forEach((a) => got.add("ring" + a.x));
  const stars = room.level.sensors.map((s, i) => [s, i] as const).filter(([s]) => s.kind === "star");
  while (l.state === "rolling") {
    l.advance({ dir: 0, twin: true });
    for (const t of tracks) for (const [s, i] of stars) if (overlaps(t[l.tick], s)) got.add("star" + i + (t[l.tick].flipped ? "up" : "down"));
    l.net.active.forEach((a, i) => { if (a && ["bell", "switch"].includes(room.level.sensors[i].kind)) got.add("hit" + i); });
  }
  l.net.active.forEach((a, i) => { if (a && ["plate", "nest"].includes(room.level.sensors[i].kind)) got.add("held" + i); });
  return got;
}
export type Way = { line: { x: number; y: number }[]; blue: { x: number; y: number }[]; signs: Sign[] };
export class Guide {
  room: Room;
  private solved?: Track[];
  private needs?: string[][];
  constructor(room: Room) { this.room = room; }
  /** The echoes of the worked solution, one for each step but the last. */
  get tracks() {
    if (this.solved) return this.solved;
    const l = new Loop(this.room.level);
    for (const take of this.room.takes.slice(0, -1)) {
      while (l.state === "rolling") { if (l.tick === take.end) l.finish(); else l.advance(take.at(l.tick)); }
      if (!l.record()) throw Error("No echo in " + this.room.name);
    }
    return (this.solved = l.tracks.slice());
  }
  stage(mine: Track[]) {
    if (this.room.level === sampler) return finale(mine);
    const sol = this.tracks;
    if (!this.needs) { let had = gains(this.room, []); this.needs = sol.map((_, k) => { const now = gains(this.room, sol.slice(0, k + 1)), fresh = [...now].filter((g) => !had.has(g)); had = now; return fresh; }); }
    const got = gains(this.room, mine);
    // A step that switches nothing on is done once some echo ends up where its own echo did.
    const k = this.needs.findIndex((need, i) => need.length ? !need.every((g) => got.has(g)) : !mine.some((t) => Math.hypot(t.at(-1)!.x - sol[i].at(-1)!.x, t.at(-1)!.y - sol[i].at(-1)!.y) < 170));
    return k < 0 ? sol.length : k;
  }
  /** The route of one step, with the key to press at each place. */
  path(k: number): Way { return (this.ways[k] ??= this.trace(k)); }
  private ways: Way[] = [];
  /** Gives every sign the nearest free spot: clear of the other signs, their posts, the doors and the lines at the top and bottom. */
  private place(signs: Sign[]) {
    const f = signScale(this.room), L = this.room.level, w = 1280 * f, done: Sign[] = [];
    const doors = [L.goal, ...(L.twin ? [L.twin.goal] : [])].map((g): Box => [g.x - 34, g.y - 92, g.x + 34, g.y]);
    for (const s of signs) {
      let best = Infinity, spot = { cx: s.x, at: s.y - 92 * f };
      for (const go of [s.up, -s.up]) for (const far of [92, 60, 126, 160, 194]) for (const dx of [0, -40, 40, -80, 80, -120, 120]) {
        const t: Sign = { ...s, cx: s.x + dx * f, at: s.y + go * far * (f > 1 ? 1.15 : 1) }, half = board(t, f)[2] - t.cx;
        t.cx = Math.max(half + 6, Math.min(w - half - 6, t.cx)); const b = board(t, f);
        let cost = Math.abs(far - 92) + Math.abs(t.cx - s.x) * 0.8 + (go === s.up ? 0 : 30);
        if (b[1] < 48 * f || b[3] > 640 * f) cost += 4000;
        for (const o of done) { const q = board(o, f); if (meet(b, q, 5)) cost += 3000; if (crosses(t, q) || crosses(o, b)) cost += 2000; }
        for (const d of doors) if (meet(b, d)) cost += 1000;
        for (const o of signs) if (o !== s && meet(b, [o.x - 15, o.y - 15, o.x + 15, o.y + 15])) cost += 200;
        if (cost < best) { best = cost; spot = t; }
      }
      s.cx = spot.cx; s.at = spot.at; done.push(s);
    }
  }
  private trace(k: number): Way {
    const take = this.room.takes[k], l = new Loop(this.room.level), signs: Sign[] = [], last = k === this.room.takes.length - 1;
    l.tracks = this.tracks.slice(0, k); l.reset();
    let dir = 0, twin = this.room.parked, swing = false;
    const sign = (text: string, p = l.sample() as { x: number; y: number }) => { const same = signs[signs.length - 1]; if (same && Math.hypot(same.x - p.x, same.y - p.y) < 14 && text !== "E") { if (text === "W") same.text = "W"; else same.text += ", then " + text; return; } signs.push({ x: p.x, y: p.y, cx: p.x, at: p.y, up: (p as { flipped?: boolean }).flipped ? 1 : -1, text }); };
    while (l.state === "rolling" && l.tick !== take.end) {
      const c = take.at(l.tick), at = l.tick;
      if (c.flip) sign("Q"); if (c.vault) sign("V");
      if (c.dir !== dir) { if (c.dir) sign(c.dir > 0 ? "D" : "A"); else { let n = at; while (n < (take.end ?? l.limit) && !take.at(n).dir) n++; if (n - at > 10 && n < (take.end ?? l.limit)) sign("Wait"); } dir = c.dir; }
      if (c.jump) sign("Space"); if (c.dash) sign("Shift"); if (c.build) sign("F");
      if (c.swing && !swing) sign("W"); swing = !!c.swing;
      if (l.twin && !!c.twin !== twin) { twin = !!c.twin; sign(twin ? "S stops blue" : "S frees blue", l.twin); }
      l.advance(c);
    }
    if (!last) sign("E");
    this.place(signs);
    const line = l.path.map((f) => ({ x: f.x, y: f.y })), blue = l.twin ? l.path.map((f) => ({ x: f.twin!.x, y: f.twin!.y })) : [];
    return { line, blue, signs };
  }
}
