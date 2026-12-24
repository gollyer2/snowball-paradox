import {
  R,
  HZ,
  clamp,
  floorY,
  launchSpeed,
  launchRise,
  gravity,
  supports,
  carriage,
  cliffsOf,
  swayed,
  type Level,
  type Pulse,
  type Control,
  type Frame,
  type Surface,
  type Point,
  type Skill,
} from "./world.ts";
import type { Circuit } from "./signals.ts";
const approach = (a: number, b: number, k: number) => a + clamp(b - a, -k, k);
// Speeds on a strip when rolling with it, resting on it and rolling against it,
// and how many ticks the extra speed runs on for.
const STRIP = { fast: 500, idle: 150, back: -160, run: 18 };
export class Roller {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  spin = 0;
  ground: number;
  grace = 6;
  buffer = 0;
  flipBuffer = 0;
  dashBuffer = 0;
  boost = 0;
  lane: number;
  flipped = false;
  dash = 0;
  // Ticks until the ground can hand out the next dash, so dashing never replaces rolling.
  rest = 0;
  ready = true;
  facing = 1;
  broken = 0;
  dead = false;
  rope?: Point;
  ropeLength = 0;
  angle = 0;
  speed = 0;
  coast = 0;
  steps: Surface[] = [];
  vaulted = false;
  parked = false;
  // How often each move has worked in this run, and the rope let go of last.
  used: Partial<Record<Skill, number>> = {};
  left?: Point;
  constructor(level: Level, lane = 1) {
    this.lane = lane;
    const start = lane === 2 ? level.twin!.spawn : level.spawn;
    this.x = start.x;
    this.y = start.y - R;
    this.facing =
      (lane === 2 ? level.twin!.goal : level.goal).x < this.x ? -1 : 1;
    this.ground = level.floors.findIndex(
      (f) =>
        (!f.lane || f.lane === lane) &&
        !f.ceiling &&
        this.x >= f.x &&
        this.x <= f.x + f.w &&
        floorY(f, 0, this.x) === start.y,
    );
  }
  sample(): Frame {
    return {
      x: this.x,
      y: this.y,
      spin: this.spin,
      ground: this.ground,
      vy: this.vy,
      flipped: this.flipped,
      dash: this.dash > 0,
      rope: this.rope,
      steps: this.steps,
      broken: this.broken,
      vault: this.vaulted,
      parked: this.parked,
    };
  }

  step(
    t: number,
    input: Control,
    net: Circuit,
    events: Pulse[],
    echoes: Frame[] = [],
  ) {
    const level = net.level;
    const { goal, machines } = level;
    const floors = level.charges
      ? [...net.floors, ...this.steps]
      : level.floors;
    const under = floors[this.ground];
    const grounded = !!under && (carriage(under) || net.powered(under.power));
    const press = (name: Skill) =>
      input[name] &&
      supports(level, name) &&
      (this.used[name] ?? 0) < (level.only?.[name] ?? Infinity);
    const spend = (name: Skill) => {
      this.used[name] = (this.used[name] ?? 0) + 1;
    };
    const ability = (id: number) =>
      events.push({ kind: "ability", at: this.sample(), id });
    const dir = clamp(input.dir, -1, 1);
    if (dir) this.facing = dir;
    this.parked = !!(this.lane === 2 && press("twin") && grounded);
    if (this.parked) {
      this.vx = 0;
      this.buffer = 0;
      return;
    }
    if (grounded) {
      this.grace = 7;
      if (this.dash <= 0 && this.rest <= 0) this.ready = true;
      this.vaulted = false;
    }
    this.rest--;
    if (input.jump) this.buffer = 8;
    // Let a slightly early gravity tap apply on contact, and allow Shift
    // on the same frame the player lets go of the rope.
    if (this.rope && !input.swing) {
      this.left = this.rope;
      this.rope = undefined;
      this.coast = 45;
      ability(2);
    }
    if (press("flip")) this.flipBuffer = 9;
    if (this.flipBuffer > 0 && grounded) {
      this.flipBuffer = 0;
      this.flipped = !this.flipped;
      spend("flip");
      this.ground = -1;
      this.grace = 0;
      this.buffer = 0;
      this.vy = 0;
      ability(1);
    }
    this.flipBuffer = Math.max(0, this.flipBuffer - 1);
    const sign = this.flipped ? -1 : 1;
    if (press("dash")) this.dashBuffer = 8;
    if (this.dashBuffer > 0 && this.ready && !this.rope && !this.boost) {
      this.dashBuffer = 0;
      this.ready = false;
      this.dash = 12;
      this.rest = 40;
      this.vx = 790 * this.facing;
      spend("dash");
      ability(0);
    }
    this.dashBuffer = Math.max(0, this.dashBuffer - 1);
    if (
      press("vault") &&
      !this.rope &&
      !this.vaulted &&
      echoes.some((e) => nearEcho(this, e))
    ) {
      this.vaulted = true;
      spend("vault");
      this.vy = -935 * sign;
      this.ground = -1;
      this.grace = 0;
      this.buffer = 0;
      this.boost = 0;
      ability(5);
    }
    if (
      press("build") &&
      !grounded &&
      !this.rope &&
      this.steps.length < (level.charges ?? 1) &&
      this.y > 110 &&
      this.y < (level.size?.h ?? 720) - 150
    ) {
      const step: Surface = {
        x: clamp(this.x - 110, 0, (level.size?.w ?? 1280) - 220),
        y: this.y + R,
        w: 220,
        rise: 0,
        kind: "snow",
        made: true,
      };
      this.steps = [...this.steps, step];
      spend("build");
      this.ground = floors.length;
      floors.push(step);
      this.vy = 0;
      this.vx = dir * 266;
      this.coast = 0;
      this.grace = 7;
      ability(3);
    }
    if (press("swing") && !this.rope && !this.dash) {
      const a = catchable(this, net.anchors, this.facing, this.left);
      if (a) {
        this.rope = a;
        spend("swing");
        this.ropeLength = Math.hypot(this.x - a.x, this.y - a.y);
        this.angle = Math.atan2(this.x - a.x, this.y - a.y);
        this.speed =
          (this.vx * Math.cos(this.angle) - this.vy * Math.sin(this.angle)) /
          this.ropeLength;
        this.grace = 0;
        this.ground = -1;
        this.buffer = 0;
        ability(2);
      }
    }
    const prevX = this.x,
      prevY = this.y;
    if (this.rope) {
      // Integrate a pendulum with a tangential push from the roll keys.
      // Pay out a little cord for a late grab at the edge of the launch
      // platform. A short rope would miss the low bell or clip the arch.
      if (this.rope === level.sockets?.[0] && this.ropeLength < 255)
        this.ropeLength = Math.min(255, this.ropeLength + 3);
      const a = this.rope,
        L = this.ropeLength;
      this.speed +=
        (-gravity * Math.sin(this.angle) + dir * 470 * Math.cos(this.angle)) /
        (L * HZ);
      this.speed *= 0.997;
      this.angle += this.speed / HZ;
      this.x = a.x + L * Math.sin(this.angle);
      this.y = a.y + L * Math.cos(this.angle);
      this.vx = L * this.speed * Math.cos(this.angle);
      this.vy = -L * this.speed * Math.sin(this.angle);
      this.spin += (this.x - prevX) / R;
      if (this.wall(level, prevX)) {
        // Bump off the rock face instead of swinging into it.
        this.angle = Math.atan2(this.x - a.x, this.y - a.y);
        this.speed *= -0.35;
      }
      this.collide(level, prevX, events, t);
      return;
    }
    const ice = grounded && under.kind === "ice";
    // A strip nearly doubles rolling speed, and lets go of it slowly past the end.
    const strip = grounded && under.kind === "belt";
    if (strip && dir > 0) this.coast = STRIP.run;
    if (this.boost <= 0 && this.dash <= 0)
      this.vx = approach(
        this.vx,
        strip ? (dir > 0 ? STRIP.fast : dir ? STRIP.back : STRIP.idle) : dir * 266,
        strip
          ? 45
          : this.coast > 0 && dir * this.vx > 0
            ? 4
            : this.coast > 0 && !dir && !grounded
              ? 2
            : ice
              ? dir
                ? 17
                : 5
              : grounded
                ? dir
                  ? 31
                  : 38
                : 19,
      );
    if (this.buffer > 0 && this.grace > 0) {
      this.vy = -642 * sign;
      this.buffer = 0;
      this.grace = 0;
      this.ground = -1;
      events.push({ kind: "jump", at: this.sample() });
    }
    this.buffer--;
    this.grace--;
    this.boost = Math.max(0, this.boost - 1);
    this.coast = Math.max(0, this.coast - 1);
    if (this.y < R + 8 && this.vy < 0 && !this.flipped) this.vy = 0;
    if (!this.dash) this.vy += (gravity * sign) / HZ;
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
        this.dash = 0;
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
    this.x = clamp(this.x + carry + this.vx / HZ, 34, (level.size?.w ?? 1280) - 34);
    if (this.wall(level, prevX)) {
      this.vx = 0;
      if (this.dash) this.dash = 1;
    }
    const facing = goal.x < level.spawn.x ? -1 : 1;
    if (
      !net.open &&
      !level.twin &&
      (this.x - goal.x) * facing > -56 &&
      this.y + R <= goal.y + 42
    ) {
      this.x = goal.x - facing * 56;
      this.vx = facing * Math.min(0, this.vx * facing);
    }

    this.y += this.dash ? 0 : this.vy / HZ;
    this.collide(level, prevX, events, t);
    this.spin += ((this.x - prevX - carry) / R) * sign;
    if (this.dash && !--this.dash) this.vx = 266 * Math.sign(this.vx);
    const before = this.ground;
    this.ground = -1;
    if (this.vy * sign >= 0) {
      for (const [i, f] of floors.entries()) {
        const left = net.left(f, t + 1);
        if (
          !!f.ceiling !== this.flipped ||
          (f.lane && f.lane !== this.lane) ||
          this.x < left - 4 ||
          this.x > left + f.w + 4 ||
          (!carriage(f) && !net.powered(f.power))
        )
          continue;
        const next = net.height(f, t + 1, this.x) - R * sign,
          old = net.height(f, t, prevX) - R * sign;
        if (
          (prevY - old) * sign <= 1.25 &&
          ((this.y - next) * sign >= 0 || before === i)
        ) {
          if (this.vy * sign > 185)
            events.push({ kind: "land", at: this.sample() });
          this.y = next;
          this.ground = i;
          this.vy = 0;
          if (before < 0) this.coast = 0;
          break;
        }
      }
    }
  }
  /** The side of a cliff stops a ball whose foot is below the top. */
  wall(level: Level, prevX: number) {
    if (this.flipped) return false;
    for (const c of cliffsOf(level)) {
      if ((c.lane && c.lane !== this.lane) || this.y + R < c.y + 7) continue;
      if (c.x > 0 && prevX <= c.x - R + 6 && this.x > c.x - R) {
        this.x = c.x - R;
        return true;
      }
      const end = c.x + c.w;
      if (
        end < (level.size?.w ?? 1280) &&
        prevX >= end + R - 6 &&
        this.x < end + R
      ) {
        this.x = end + R;
        return true;
      }
    }
    return false;
  }
  collide(level: Level, prevX: number, events: Pulse[], t: number) {
    for (const [i, still] of (level.blocks ?? []).entries()) {
      const off = swayed(still, t + 1),
        b = still.sway
          ? { ...still, x: still.x + off.x, top: still.top + off.y, bottom: still.bottom + off.y }
          : still;
      if (
        (b.lane && b.lane !== this.lane) ||
        this.broken & (1 << i) ||
        this.y + R <= b.top ||
        this.y - R >= b.bottom ||
        Math.abs(this.x - b.x) > R + 11
      )
        continue;
      if (!b.glass) {
        this.dead = true;
        return;
      }
      if (this.dash) {
        this.broken |= 1 << i;
        events.push({ kind: "break", at: { x: b.x, y: this.y } });
      } else {
        this.x = b.x + Math.sign(prevX - b.x) * (R + 11);
        this.vx = 0;
      }
    }
  }
}
export const nearEcho = (p: Point, e: Point) =>
  Math.hypot(p.x - e.x, p.y - e.y) <= 114;
/** The ring a ball can grab from here: one ahead of it first, then any other but the one it just let go. */
export function catchable(p: Point, hooks: Point[], dir: number, left?: Point) {
  const near = hooks.filter(
    (a) =>
      Math.abs(a.x - p.x) <= 265 &&
      p.y - a.y > 40 &&
      Math.hypot(a.x - p.x, a.y - p.y) <= 390,
  );
  return (
    near.find((a) => (a.x - p.x) * dir > 64) ?? near.find((a) => a !== left)
  );
}
