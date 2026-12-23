import type { Frame, Level, Pulse, Sensor, Point, Track } from "./world.ts";
import { R, clamp, floorY, type Surface } from "./world.ts";
export function overlaps(p: Frame, s: Sensor) {
  if (s.lane === 2) {
    if (!p.twin) return false;
    p = p.twin;
  }
  if (s.kind === "star")
    return (
      p.ground >= 0 &&
      Math.abs(p.x - s.x) <= 68 &&
      (p.flipped ? p.y < s.y : p.y > s.y)
    );
  const dx = Math.abs(p.x - s.x),
    dy = p.y + R - s.y;
  return s.kind === "bell"
    ? dx < 39 && dy >= -86 && dy <= 14
    : dx <= (s.kind === "nest" ? 55 : 43) &&
        dy >= -10 &&
        dy <= 8 &&
        p.ground >= 0;
}
export class Circuit {
  level: Level;
  active: boolean[] = [];
  seen: number[] = [];
  owners: number[] = [];
  open = false;
  chordUntil = -1;
  lastBloom = -100;
  departure = -1;
  floors: Surface[];
  anchors: Point[];
  constructor(level: Level, tracks: Track[] = []) {
    // The last frame of each saved take leaves physical materials for the next one.
    const ends = tracks.map((tr) => tr.at(-1)!);
    this.floors = level.floors.concat(...ends.map((f) => f.steps ?? []));
    this.anchors = [
      ...(level.anchors ?? []),
      ...ends.flatMap((f) => (f.ring ? [f.ring] : [])),
    ];
    this.level = level;
    this.open = !level.sensors.length;
    for (const _ of level.sensors) {
      this.active.push(false);
      this.seen.push(-10000);
      this.owners.push(0);
    }
  }
  socket(p: Frame) {
    if (p.ground >= 0) return;
    return this.level.sockets?.find(
      (a) =>
        !this.anchors.includes(a) &&
        Math.hypot(p.x - a.x, p.y - a.y) <= 118 + R,
    );
  }
  powered(id?: number) {
    return id === undefined || (id === -1 ? this.open : this.active[id]);
  }
  // The trip is latched at the first push. Re-entering the plate can't reset a moving car.
  position(t: number) {
    if (this.departure < 0) return 0;
    const u = clamp((t - this.departure - 60) / 124, 0, 1);
    return u * u * (3 - 2 * u);
  }
  left(f: Surface, t: number) {
    return f.x + (f.distance ?? 0) * this.position(t);
  }
  height(f: Surface, t: number, x = f.x) {
    if (f.kind === "tram") return f.y - this.position(t) * f.travel!;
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
      // A star lights only between two grounded balls on opposite sides.
      if (s.kind === "star") {
        const pair = balls.filter((_, j) => mask & (1 << j));
        if (!pair.some((p) => p.flipped) || !pair.some((p) => !p.flipped))
          mask = 0;
        if (this.active[i]) continue;
      }
      if (mask & ~this.owners[i]) {
        this.seen[i] = t;
        events.push({ kind: "trip", at: s, id: i });
        newHit = true;
      }
      this.owners[i] = mask;
      this.active[i] =
        s.kind === "plate" || s.kind === "nest"
          ? !!mask
          : t - this.seen[i] < s.duration;
    }
    if (
      chord &&
      newHit &&
      chord.ids.every((i) => t - this.seen[i] <= chord.window) &&
      chord.ids.some((i) => t === this.seen[i])
    ) {
      this.chordUntil = t + chord.hold;
    }
    if (this.active[0] && this.departure < 0) this.departure = t;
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
