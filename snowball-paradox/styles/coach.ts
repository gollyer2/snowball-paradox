// Tells a player what to do next. Each line stays up until its job is done.
import { Loop } from "../src/loop.ts";
import type { Track } from "../src/world.ts";
import { sampler } from "./level.ts";
type Line = [string, ((l: Loop, parked: boolean) => boolean)?];
const near = (a: number, b: number, d: number) => Math.abs(a - b) < d;
const blue = (l: Loop) => l.twin!.x;
export const coach: Line[][] = [
  [
    ["A rolls left. Tap Shift to dash through the glass.", (l) => l.hero.broken > 0],
    ["Keep rolling left, then stop on the plate.", (l) => l.net.active[0]],
    ["Good. The plate switched the spring on. E saves this run as an echo."],
  ],
  [
    ["Tap Q to fall up onto the ceiling.", (l) => l.hero.flipped],
    ["A rolls left. Pass over your echo to light the star.", (l) => l.net.active[1]],
    ["Now D. Go back right and stop above the nest.", (l) => near(l.hero.x, 400, 45)],
    ["Q drops you into the nest.", (l) => l.net.active[2]],
    ["Good. E saves this run."],
  ],
  [
    ["Tap S to free blue, then hold D. You both roll.", (l) => near(blue(l), 640, 50)],
    ["Tap S to park blue in the nest.", (l, parked) => parked && l.net.active[3]],
    ["D again. The spring throws you up to the cog.", (l) => l.net.active[4]],
    ["Keep going and jump off the end with Space.", (l) => !!l.net.socket(l.hero.sample())],
    ["E now. It hangs an echo in the ring."],
  ],
  [
    ["Hold D. The strip speeds you up. Jump over the spring with Space.", (l) => l.hero.ground === 3],
    ["Stop on the tram and ride it across.", (l) => l.net.left(sampler.floors[3], l.tick) > 990],
    ["Hold D onto the ice. Jump the thorns early.", (l) => l.net.active[5]],
    ["Stop on the lift and ride it up.", (l) => l.hero.ground === 5 && l.net.height(sampler.floors[5], l.tick) < 658],
    ["Hold D into the far spring.", (l) => l.hero.boost > 0 && l.hero.y < 620],
    ["Here comes the bell.", (l) => l.net.seen[7] > 0],
    ["Rung. E saves this run."],
  ],
  [
    ["Wait here until your echo drops into the nest.", (l) => l.tick > 215 && l.net.active[2]],
    ["Tap V to vault off your echo, then D to the bell.", (l) => l.net.seen[6] > 0],
    ["Rung. E saves this run."],
  ],
  [
    ["Tap S to free blue, then hold D to blue's door.", (l) => near(blue(l), 800, 34)],
    ["Tap S to park blue there. Keep rolling.", (l, parked) => parked],
    ["Up the spring, then tap W to swing from the ring.", (l) => !!l.hero.rope],
    ["Hold D. You let go by yourself.", (l) => !l.hero.rope && l.hero.x > 1300],
    ["Now Shift. Dash over to the wind.", (l) => l.hero.x > 1775],
    ["Let go. The wind lifts you.", (l) => l.hero.y < 360],
    ["A rolls left, over the bell and the bridge.", (l) => l.hero.ground === 13 && l.hero.x < 1330],
    ["Jump off the end with Space.", (l) => l.hero.ground < 0 && l.hero.x < 1300 && l.hero.vy > -190],
    ["F now. It makes a shelf in the air.", (l) => l.hero.steps.length > 0],
    ["Jump up with Space and stop at the clock.", (l) => near(l.hero.x, 1100, 36) && l.hero.y < 190],
    ["Stay here until the clock opens."],
  ],
];
/** Which step comes next, judged by what the saved echoes manage on their own. */
export function stageOf(tracks: Track[]) {
  const l = new Loop(sampler), on = new Set<number>();
  let open = false;
  l.tracks = tracks.slice(); l.reset();
  while (l.state === "rolling") {
    l.advance({ dir: 0, twin: true });
    l.net.active.forEach((a, i) => { if (a) on.add(i); });
    open ||= l.net.open;
  }
  const done = [on.has(0), on.has(1) && on.has(2), on.has(3) && on.has(4) && l.net.anchors.length > 0, on.has(5) && on.has(7), on.has(6) && open];
  const i = done.indexOf(false);
  return i < 0 ? 5 : i;
}
