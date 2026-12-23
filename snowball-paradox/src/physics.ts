import {
  R,
  HZ,
  clamp,
  floorY,
  launchSpeed,
  launchRise,
  gravity,
  carriage,
  type Level,
  type Pulse,
  type Control,
  type Frame,
} from "./world.ts";
import type { Circuit } from "./signals.ts";
const approach = (a: number, b: number, k: number) => a + clamp(b - a, -k, k);
export class Roller {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  spin = 0;
  ground: number;
  grace = 6;
  buffer = 0;
  boost = 0;
  constructor(level: Level) {
    this.x = level.spawn.x;
    this.y = level.spawn.y - R;
    this.ground = level.floors.findIndex(
      (f) =>
        this.x >= f.x &&
        this.x <= f.x + f.w &&
        floorY(f, 0, this.x) === level.spawn.y,
    );
  }
  sample(): Frame {
    return {
      x: this.x,
      y: this.y,
      spin: this.spin,
      ground: this.ground,
      vy: this.vy,
    };
  }
  step(t: number, input: Control, net: Circuit, events: Pulse[]) {
    const { floors, goal, machines } = net.level;
    const under = floors[this.ground];
    const grounded = under && (carriage(under) || net.powered(under.power));
    if (grounded) this.grace = 7;
    if (input.jump) this.buffer = 8;
    const dir = clamp(input.dir, -1, 1);
    const ice = grounded && under.kind === "ice";
    if (this.boost <= 0)
      this.vx = approach(
        this.vx,
        dir * 266,
        ice ? (dir ? 17 : 5) : grounded ? (dir ? 31 : 38) : 19,
      );
    const belt = grounded && under.kind === "belt" ? 82 : 0;
    const prevX = this.x,
      prevY = this.y;
    if (this.buffer > 0 && this.grace > 0) {
      this.vy = -642;
      this.buffer = 0;
      this.grace = 0;
      this.ground = -1;
      events.push({ kind: "jump", at: this.sample() });
    }
    this.buffer--;
    this.grace--;
    this.boost--;
    this.vy += gravity / HZ;
    for (const m of machines) {
      if (!net.powered(m.power)) continue;
      if (m.kind === "wind") {
        if (
          Math.abs(this.x - m.x) <= 77 &&
          this.y >= (m.top ?? 0) - 54 &&
          this.y < m.y + 4
        ) {
          const entering = this.vy > 0 && this.ground >= 0;
          this.vy = clamp(((m.top ?? 0) - R - 14 - this.y) * 10, -414, 120);
          if (entering) events.push({ kind: "launch", at: m });
        }
      } else if (
        Math.abs(this.x - m.x) < 32 &&
        Math.abs(this.y + R - m.y) < 18 &&
        this.vy >= 0 &&
        this.boost <= 0
      ) {
        this.vy = -launchRise;
        this.vx = launchSpeed(m);
        // The return spring carries the ball almost to the upper plate before steering resumes.
        this.boost = m.direction === -1 ? 53 : 39;
        this.grace = 0;
        events.push({ kind: "launch", at: m });
      }
    }
    const carry =
      grounded && under.kind === "tram" && this.ground >= 0
        ? net.left(under, t + 1) - net.left(under, t)
        : 0;
    this.x = clamp(this.x + carry + (this.vx + belt) / HZ, 30, 1250);
    const facing = goal.x < net.level.spawn.x ? -1 : 1;
    if (
      !net.open &&
      (this.x - goal.x) * facing > -56 &&
      this.y + R <= goal.y + 42
    ) {
      this.x = goal.x - facing * 56;
      this.vx = facing * Math.min(0, this.vx * facing);
    }
    this.spin += (this.x - prevX - carry) / R;
    this.y += this.vy / HZ;
    const before = this.ground;
    this.ground = -1;
    if (this.vy >= 0) {
      for (let i = 0; i < floors.length; i++) {
        const f = floors[i];
        const left = net.left(f, t + 1);
        if (
          this.x < left - 4 ||
          this.x > left + f.w + 4 ||
          (!carriage(f) && !net.powered(f.power))
        )
          continue;
        const next = net.height(f, t + 1, this.x) - R,
          old = net.height(f, t, prevX) - R;
        if (prevY <= old + 1.25 && (this.y >= next || before === i)) {
          if (this.vy > 185) events.push({ kind: "land", at: this.sample() });
          this.y = next;
          this.ground = i;
          this.vy = 0;
        }
      }
    }
  }
}
