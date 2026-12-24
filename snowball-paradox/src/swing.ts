import type { Loop } from "./loop.ts";
import type { Point } from "./world.ts";
import { Roller, catchable } from "./physics.ts";

/**
 * Turns the W key into a grip on the rope. Tap to grab and tap again to let go,
 * or hold to hang on and let go of the key. A tap just before the ring is in
 * reach still counts. Steering stays with the player the whole time.
 */
export class SwingInput {
  on = false;
  private wait = 0;
  private hung = 0;
  private grip = false;
  reset() {
    this.on = this.grip = false;
    this.wait = this.hung = 0;
  }
  input(l: Loop, tap: boolean, held: boolean, off = false) {
    if (l.hero.rope) {
      this.hung++;
      if (off || (tap && this.hung > 1) || (this.grip && !held)) this.reset();
      else if (held && this.hung > 16) this.grip = true;
      return this.on;
    }
    if (this.hung) this.reset();
    if (tap) {
      this.on = true;
      this.wait = 20;
    }
    if (this.on && !held && --this.wait < 0) this.on = false;
    return this.on;
  }
}
/** A ring close enough to grab right now. */
export const inReach = (l: Loop): Point | undefined =>
  l.hero.rope ? undefined : catchable(l.hero, l.net.anchors, l.hero.facing, l.hero.left);
/** Where the ball would fly if it let go of the rope now. */
export function flight(l: Loop, dir: number) {
  const ghost: Roller = Object.assign(Object.create(Roller.prototype), l.hero, { used: { ...l.hero.used } }), line: Point[] = [];
  for (let i = 0; i < 90; i++) {
    ghost.step(l.tick + i, { dir }, l.net, []);
    if (i % 5 === 4) line.push({ x: ghost.x, y: ghost.y });
    if (ghost.dead || ghost.ground >= 0 || ghost.y > (l.level.size?.h ?? 720)) break;
  }
  return { line, lands: ghost.ground >= 0 };
}
