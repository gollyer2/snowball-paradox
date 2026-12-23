import { Loop } from "./loop.ts";
import { levels } from "./levels.ts";
import { input, routes, type Take } from "./solutions.ts";
import { bindings, HZ, type Pulse } from "./world.ts";

// A walkthrough owns a separate simulation. It has no access to saves or
// the player's recordings, and it wins only by reaching the actual goal.
export class Walkthrough {
  world: Loop;
  takes: Take[];
  paused = false;
  recording = false;
  hold = 0.6;
  fraction = 0;
  shown = -1;
  constructor(index: number) {
    this.world = new Loop(levels[index]);
    this.takes = routes[index];
  }
  get step() {
    return this.world.tracks.length;
  }
  get last() {
    return this.step === this.takes.length - 1;
  }
  get take() {
    return this.takes[this.step];
  }
  get done() {
    return this.world.state === "won";
  }
  get instruction() {
    if (this.done) return "Solved · Return to your own puzzle when ready.";
    if (this.recording)
      return this.world.net.socket(this.world.actors.at(-1)!)
        ? "E   ·   Pin the ring"
        : "E   ·   Save this echo";
    const i = Math.max(0, this.shown);
    const [tick, dir, jump, action] = this.take[i];
    const tap = this.world.tick - tick <= 15;
    const prev = this.take[i - 1]?.[3];
    const words: string[] = [];
    if (tap && prev === "swing" && action !== "swing")
      words.push("Release mouse");
    if (tap && prev === "twin" && action !== "twin") words.push("Release S");
    if (dir) words.push(dir < 0 ? "A   Roll left" : "D   Roll right");
    if (jump && tap) words.push("Space   Jump");
    if (
      action &&
      action !== "record" &&
      (tap || action === "swing" || action === "twin")
    )
      words.push(bindings[action].key + "   " + bindings[action].name);
    return (
      words.join("     +     ") ||
      (i === 0 && !action && tap
        ? "Enter   Start in place"
        : "Let go of the keys and wait")
    );
  }
  update(dt: number, effect: (e: Pulse) => void) {
    const l = this.world;
    if (this.paused || this.done) return;
    if (this.hold > 0) {
      this.hold -= dt;
      return;
    }
    if (this.recording) {
      l.finish();
      if (!l.record()) throw Error("Invalid echo in " + l.level.name);
      this.shown = -1;
      this.hold = 0.6;
      this.recording = false;
      return;
    }
    this.fraction += dt * HZ * 0.68;
    while (this.fraction >= 1 && l.state === "rolling") {
      const last = this.take.at(-1)!;
      if (!this.last && l.tick >= last[0] + (last[3] === "record" ? 0 : 25)) {
        this.recording = true;
        this.hold = 1.1;
        this.fraction = 0;
        return;
      }
      // Freeze for a moment on each change so taps and releases are legible.
      if (this.take[this.shown + 1]?.[0] === l.tick) {
        this.shown++;
        this.hold = 0.42;
        this.fraction = 0;
        return;
      }
      this.fraction--;
      l.advance(input(this.take, l.tick));
      for (const event of l.events) effect(event);
    }
  }
}
