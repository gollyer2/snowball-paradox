import type { Loop } from "./loop.ts";
import type { Frame, Point } from "./world.ts";

export function releaseCue(l: Loop, p: Frame) {
  const halo = l.level.sockets?.find((a) => a === p.rope);
  if (!halo) return p.vy < -140;
  const x = l.net.anchors.length > 1 ? halo.transferX : halo.releaseX;
  return x < halo.x ? p.x <= x : p.x >= x;
}

function forward(l: Loop) {
  return Math.sign(l.level.goal.x - l.level.spawn.x);
}

// A click requests a swing. Physical contact still happens in Roller.step.
// Turn the request into regular roll and rope inputs, so replays and rewind
// use exactly the same physics as a player steering by hand.
export class SwingInput {
  target?: Point;
  next?: Point;
  private letGoAt = Infinity;
  private glide = false;

  reset() {
    this.target = this.next = undefined;
    this.letGoAt = Infinity;
    this.glide = false;
  }
  available(l: Loop) {
    const dir = forward(l);
    const origin = this.target ?? l.hero.rope ?? l.hero;
    return l.level.sockets?.find(
      (a) => l.net.anchors.includes(a) && (a.x - origin.x) * dir > 64,
    );
  }
  start(l: Loop) {
    if (this.target) {
      this.next = this.available(l);
      return true;
    }
    this.target = l.hero.rope ?? this.available(l);
    this.letGoAt = Infinity;
    return !!this.target;
  }
  input(l: Loop, dir: number, held: boolean) {
    const p = l.hero;
    const sign = forward(l);
    if (dir || p.ground >= 0) this.glide = false;
    if (!this.target)
      return { dir: dir || (this.glide ? sign : 0), swing: false };

    if (p.rope) {
      const ready = releaseCue(l, l.actors.at(-1)!);
      // A quick tap (even down + up between two frames) stays queued
      // through the catch. A held press can time its own release.
      if (ready && !Number.isFinite(this.letGoAt))
        this.letGoAt = l.tick + (held && !this.next ? 0 : 6);
      const turningBack = (p.x - p.rope.x) * sign > 0 && p.vx * sign < 0;
      if ((!held || this.next) && (l.tick >= this.letGoAt || turningBack)) {
        this.target = this.next;
        this.next = undefined;
        this.letGoAt = Infinity;
        this.glide = !dir;
        return { dir: dir || sign, swing: false };
      }
    } else if ((this.target.x - p.x) * sign <= 64 || dir === -sign) {
      this.reset();
      return { dir, swing: false };
    } else if (
      this.target === l.level.sockets?.[1] &&
      (Math.abs(this.target.x - p.x) > 160 ||
        l.level.blocks?.some((b, i) => b.glass && !(p.broken & (1 << i))))
    ) {
      // Let the first rope's momentum carry us under the next ring. Don't
      // attach through intact glass when the player queued a second click.
      return { dir: dir || sign, swing: false };
    }
    return { dir: dir || sign, swing: true };
  }
}
