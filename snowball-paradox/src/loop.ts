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
  tracks: Track[] = [];
  path: Track = [];
  events: Pulse[] = [];
  actors: Frame[] = [];
  state: "rolling" | "won" | "lost" | "end" = "rolling";
  constructor(level: Level) {
    this.level = level;
    this.reset();
  }
  reset() {
    this.hero = new Roller(this.level);
    this.twin = this.level.twin ? new Roller(this.level, 2) : undefined;
    this.net = new Circuit(this.level);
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
    if (this.state !== "end" || this.tracks.length >= MAX) return false;
    this.tracks.push(this.path);
    this.reset();
    return true;
  }
  finish() {
    while (this.state === "rolling") this.advance({ dir: 0 });
  }
  advance(input: Control, replay?: Track) {
    if (this.state !== "rolling") return;
    this.events.length = 0;
    if (!replay) {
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
      p.y > 750 ||
      p.y < 35 ||
      (p.twin && p.twin.y > 750)
    ) {
      this.state = "lost";
      this.events.push({ kind: "fail", at: p });
    } else if (this.tick === LIMIT) this.state = "end";
  }
  performance() {
    const l = new Loop(this.level);
    l.tracks = this.tracks.slice();
    l.reset();
    return l;
  }
}
