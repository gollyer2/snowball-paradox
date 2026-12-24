import {
  LIMIT,
  MAX,
  R,
  type Track,
  type Pulse,
  type Level,
  type Control,
  type Frame,
} from "./world.ts";
import { Roller } from "./physics.ts";
import { Circuit } from "./signals.ts";
export class Loop {
  level: Level;
  hero!: Roller;
  twin?: Roller;
  sample() {
    const f = this.hero.sample();
    if (this.twin) f.twin = this.twin.sample();
    return f;
  }
  net!: Circuit;
  tick = 0;
  limit: number;
  tracks: Track[] = [];
  path: Track = [];
  inputs: Control[] = [];
  events: Pulse[] = [];
  actors: Frame[] = [];
  state: "rolling" | "won" | "lost" | "end" = "rolling";
  constructor(level: Level) {
    this.level = level;
    this.limit = level.limit ?? LIMIT;
    this.reset();
  }
  reset() {
    this.hero = new Roller(this.level);
    this.twin = this.level.twin ? new Roller(this.level, 2) : undefined;
    this.net = new Circuit(this.level, this.tracks);
    // A solid shelf is a checkpoint. Other takes (for example a bell run)
    // can start from it without moving that checkpoint.
    if (this.net.floors.length > this.level.floors.length) {
      const step = this.net.floors.at(-1)!;
      this.hero.x = step.x + step.w / 2;
      this.hero.y = step.y - R;
      this.hero.ground = this.net.floors.length - 1;
    }
    this.inputs = [];
    this.state = "rolling";
    this.tick = 0;
    this.events.length = 0;
    this.path = [this.sample()];
    this.actors = [...this.tracks.map((p) => p[0]), this.path[0]];
  }
  retry() {
    this.reset();
  }
  clear() {
    this.tracks = [];
    this.reset();
  }
  undo() {
    this.tracks.pop();
    this.reset();
  }
  record() {
    if (this.state !== "end" || this.tracks.length >= (this.level.echoes ?? MAX)) return false;
    this.tracks.push(this.path);
    this.reset();
    return true;
  }
  // Re-simulate from the same echoes so rewinding also restores physics,
  // glass, moving platforms, charges and timed contacts.
  seek(tick: number) {
    const history = this.inputs.slice(0, Math.max(0, tick));
    this.reset();
    for (const input of history) this.advance(input);
    this.events.length = 0;
  }
  finish() {
    if (this.state !== "rolling") return;
    const p = this.path[this.tick];
    const ring = this.net.socket(p);
    if (ring) {
      // A suspended echo becomes a fixed pivot for the following loops.
      // Pull the echo into the centre of its halo over the next few frames.
      const pinned = { ...p, ...ring, ring, rope: undefined, vy: 0 };
      const start = this.tick;
      while (this.tick < this.limit) {
        this.tick++;
        const a = Math.min(
          1,
          (this.tick - start) / Math.min(12, this.limit - start),
        );
        this.path.push(
          a === 1
            ? pinned
            : {
                ...p,
                rope: undefined,
                x: p.x + (ring.x - p.x) * a,
                y: p.y + (ring.y - p.y) * a,
              },
        );
      }
      this.state = "end";
      return;
    }
    // Save a grounded position exactly where the player chose to stop.
    // Leaving momentum here could roll an echo off a plate after the rewind.
    for (const ball of [this.hero, this.twin]) {
      if (ball && ball.ground >= 0 && !ball.boost) {
        ball.vx = 0;
        ball.dash = 0;
      }
    }
    while (this.state === "rolling") this.advance({ dir: 0 });
  }
  advance(input: Control, replay?: Track) {
    if (this.state !== "rolling") return;
    this.events.length = 0;
    if (!replay) {
      this.inputs.push(input);
      this.hero.step(
        this.tick,
        input,
        this.net,
        this.events,
        this.actors.slice(0, -1),
      );
      this.twin?.step(
        this.tick,
        { ...input, dir: input.dir * (this.level.twin?.mirror ? -1 : 1) },
        this.net,
        this.events,
      );
    }
    this.tick++;
    const p = replay ? replay[this.tick] : this.sample();
    this.path.push(p);
    for (let i = 0; i < this.tracks.length; i++)
      this.actors[i] = this.tracks[i][this.tick];
    this.actors[this.tracks.length] = p;
    this.net.update(this.tick, this.actors, this.events);
    if (this.tick % 60 === 0) this.events.push({ kind: "tick", at: p });
    const goal = this.level.goal;
    const floor = (this.level.size?.h ?? 720) + 30;
    if (
      this.net.open &&
      !this.hero.dead &&
      !this.twin?.dead &&
      !p.flipped &&
      (!p.twin ||
        (Math.abs(p.twin.x - this.level.twin!.goal.x) <= 38 &&
          Math.abs(p.twin.y + R - this.level.twin!.goal.y) < 45)) &&
      Math.abs(p.x - goal.x) <= 36 &&
      Math.abs(p.y + R - goal.y) < 45
    ) {
      this.state = "won";
      this.events.push({ kind: "win", at: goal });
    } else if (
      this.hero.dead ||
      this.twin?.dead ||
      p.y > floor ||
      (p.flipped && p.y < 35) ||
      (p.twin && p.twin.y > floor)
    ) {
      this.state = "lost";
      this.events.push({ kind: "fail", at: p });
    } else if (this.tick === this.limit) this.state = "end";
  }
  performance() {
    const l = new Loop(this.level);
    l.tracks = this.tracks.slice();
    l.reset();
    return l;
  }
}
