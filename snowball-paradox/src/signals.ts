import type { Frame, Level, Pulse, Sensor } from "./world.ts";
import { R, floorY, type Surface } from "./world.ts";
export function overlaps(p: Frame, s: Sensor) {
  const dx = Math.abs(p.x - s.x),
    dy = p.y + R - s.y;
  return s.kind === "bell"
    ? dx < 39 && dy >= -86 && dy <= 14
    : dx <= 43 && dy >= -10 && dy <= 8 && p.ground >= 0;
}
export class Circuit {
  level: Level;
  active: boolean[] = [];
  seen: number[] = [];
  owners: number[] = [];
  open = false;
  chordUntil = -1;
  lastBloom = -100;
  constructor(level: Level) {
    this.level = level;
    for (const _ of level.sensors) {
      this.active.push(false);
      this.seen.push(-10000);
      this.owners.push(0);
    }
  }
  powered(id?: number) {
    return id === undefined || (id === -1 ? this.open : this.active[id]);
  }
  height(f: Surface, t: number, x = f.x) {
    if (f.kind !== "lift") return floorY(f, t, x);
    if (!this.powered(f.power)) return f.y;
    return floorY(f, Math.max(0, t - this.seen[f.power!]), x);
  }
  update(t: number, balls: Frame[], events: Pulse[]) {
    let newHit = false;
    const { sensors, chord, goal } = this.level;
    for (let i = 0; i < sensors.length; i++) {
      const s = sensors[i];
      let mask = 0;
      for (let j = 0; j < balls.length; j++)
        if (overlaps(balls[j], s)) mask |= 1 << j;
      if (mask & ~this.owners[i]) {
        this.seen[i] = t;
        events.push({ kind: "trip", at: s, id: i });
        newHit = true;
      }
      this.owners[i] = mask;
      this.active[i] =
        s.kind === "plate" ? !!mask : t - this.seen[i] < s.duration;
    }
    if (
      chord &&
      newHit &&
      chord.ids.every((i) => t - this.seen[i] <= chord.window) &&
      chord.ids.some((i) => t === this.seen[i])
    ) {
      this.chordUntil = t + chord.hold;
    }
    const was = this.open;
    this.open =
      (!chord || t < this.chordUntil) &&
      this.active.every((a, i) => a || chord?.ids.includes(i));
    if (!was && this.open) events.push({ kind: "gate", at: goal });
    if (
      newHit &&
      t - this.lastBloom > 90 &&
      (this.seen.filter((n) => t - n <= 76).length >= 2 ||
        (!was && this.open && balls.length >= 3))
    ) {
      events.push({ kind: "bloom", at: goal });
      this.lastBloom = t;
    }
  }
}
