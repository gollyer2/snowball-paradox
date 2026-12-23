import type { Loop } from "./loop.ts";
import { LIMIT, type Frame } from "./world.ts";
import { overlaps } from "./signals.ts";

export function releaseCue(l: Loop, p: Frame) {
  const halo = l.level.sockets?.find((a) => a === p.rope);
  if (!halo) return p.vy < -140;
  const x = l.net.anchors.length > 1 ? halo.transferX : halo.releaseX;
  return x < halo.x ? p.x <= x : p.x >= x;
}

function archGuide(l: Loop, p: Frame) {
  const high = l.level.sensors[0];
  const ring = l.net.anchors.length > 0;
  // Players can make the ring before the bell. Count actual bell contacts,
  // since a saved attempt may have missed it entirely.
  const recorded = l.tracks.some((tr) => tr.some((f) => overlaps(f, high)));
  if (l.net.socket(p)) return "Press E now to turn this echo into a rope ring.";
  if (!recorded) {
    if (l.net.seen[0] >= 0 && p.x < 160)
      return p.ground === 2
        ? "High bell rung. Press E here to save the jump."
        : "Land on the small left ledge and press E to save the bell.";
    return "Jump left with A + Space. Press E on the high ledge to save the bell.";
  }
  if (!ring)
    return p.ground < 0
      ? "Hold D toward the dotted halo. Press E as soon as it lights up."
      : "Hold D. Jump near the right edge, then press E inside the dotted halo.";
  if (p.rope) {
    if (releaseCue(l, p))
      return "Release the mouse now. Keep holding D to reach the clock.";
    return "Keep holding D and left click through the low bell and under the red tip.";
  }
  if (l.net.open) return "Both bells rang. Hold D all the way to the clock.";
  if (p.x > 660)
    return l.net.seen[1] >= 0
      ? "The bells need to ring within 3 seconds. Wait for the high echo or retry with R."
      : "Missed the low bell. Press R, then hold D and left click from the start.";
  return "Hold D and left click from the start. Let the ring catch you without jumping.";
}

export function guidance(
  l: Loop,
  index: number,
  waiting: boolean,
  hints: boolean,
) {
  if (!hints) return waiting ? l.level.task : "";
  const n = l.tracks.length,
    p = l.actors.at(-1)!;
  let msg = l.level.task;
  if (index === 0) {
    if (n && l.tracks.some((tr) => overlaps(tr[LIMIT], l.level.sensors[0])))
      msg = l.hero.broken
        ? "Jump onto the high step to reach the clock."
        : !l.net.active[0] && l.hero.x > 500
          ? "Wait at the edge for your echo to raise the bridge."
          : "Roll right. Press Shift near the violet wall to dash through it.";
    else if (n && !l.net.active[0])
      msg =
        "Your echo left the plate. Undo it with Backspace, then stop on the diamond.";
    else if (l.net.active[0])
      msg =
        "Stay on the plate. Press E to save an echo. It repeats your path every loop.";
    else
      msg = "Hold A to reach the left diamond. Press E there to leave an echo.";
  }
  if ((index === 3 || index === 28) && !n)
    msg = l.net.active[0]
      ? "Press E to leave your echo at the signal."
      : "Stop on the left diamond to send the carriage across.";
  if ((index === 3 || index === 28) && n && l.net.position(l.tick) === 1)
    msg = l.net.open
      ? index === 3
        ? "Jump right and press Shift at the peak to dash across."
        : "Press V beside your echo and steer right to the clock."
      : l.level.task;
  if (index === 27 && n === 1)
    msg = l.net.active[1]
      ? "Press E to hold the ice bridge open."
      : "Roll right. Let go as the spring throws you toward the high diamond.";
  if (index === 30 && !n)
    msg = waiting
      ? "Press Enter to start on the center diamond."
      : "Stay on the center diamond and press E to leave an echo.";
  if (index === 30 && l.net.open)
    msg = "Drift left out of the wind. Jump from the ledge to the clock.";
  if (index === 2)
    msg = !n
      ? l.net.active[0]
        ? "Press E to leave your echo on the diamond."
        : "Roll left and press Shift to dash. Leave your echo on the diamond."
      : "Ride the spring to the cog, then jump to the clock.";
  if (index === 28 && n === 1 && !l.net.active[1])
    msg =
      "Wait on the small left ledge. Jump to the bell when the timer reads 7.5 s.";
  if (waiting && index === 29 && n >= 3)
    msg = "Jump to the right echo. Press V and steer left to the high bell.";
  if (index === 1 && n > 0)
    msg = "Jump to the right cog, press Shift to dash, then jump again.";
  if (index === 4 && n >= 2)
    msg = "Ride up again and press Shift to dash through the ice.";
  if (index === 28 && n === 2)
    msg = "Record a ride on the carriage. Stay aboard at the far end.";
  if (index === 29 && n < 3)
    msg = [
      "Leave an echo on the left diamond.",
      "Now leave an echo on the right diamond.",
      "Jump left twice to record the low bell.",
    ][n];
  if (index === 25) {
    msg =
      n === 0
        ? "Jump left to the outer bell and press E."
        : n === 1
          ? "Record the same jump toward the right bell."
          : l.net.open
            ? "Roll right. Jump from the last bell to the clock."
            : "Start with V to vault straight up beside your echoes.";
  }
  if (index === 26 && n === 2)
    msg =
      "Ride with your echo. Press V near the upper plate to vault onto the cog.";
  if (index === 27 && n === 2)
    msg = "Ride the spring and roll left. Stop by the cog and press E.";
  if (index === 27 && n >= 3)
    msg = "Ride the spring. Press V beside your echo on the cog to vault left.";
  if (index === 29 && n >= 3 && l.net.open)
    msg = "Run along the gold bridge. Press Shift to dash across the last gap.";

  if (l.level.skill === "flip") {
    if (l.net.open)
      return p.flipped
        ? "All stars lit. Tap Q over the far bank to fall back down."
        : "All stars lit. Reach the clock.";
    if (index === 5 && !n)
      return overlaps(p, l.level.sensors[0])
        ? "Stop here and press E. Your echo will be one half of the starlight."
        : l.level.task;
    if (index === 5 && n)
      return "Press Q on solid ground. Line up with your echo across the star.";
    if (!n && l.level.sensors.every((s) => l.path.some((f) => overlaps(f, s))))
      return "Press E to record this route. Meet your echo on the opposite side.";
    if (index === 8 && n === 1 && waiting)
      return "The two floor echoes can wait under different stars.";
    if (n && !p.flipped && waiting)
      return "Stars light when you and an echo roll past on opposite sides at the same time.";
  }
  if (index === 12) return archGuide(l, p);
  if (l.level.sockets) {
    if (l.net.socket(p))
      return "Press E now to suspend this echo and make a ring for the next loop.";
    const missing = l.level.sockets.some((a) => !l.net.anchors.includes(a));
    if (index === 11) {
      const diamond = l.level.sensors[0];
      if (!l.tracks.some((tr) => overlaps(tr[LIMIT], diamond)))
        return overlaps(p, diamond)
          ? "Press E to leave an echo powering the wind."
          : "Jump right and leave an echo on the high diamond to power the wind.";
      if (missing)
        return "Jump left into the dotted halo. Press E in the air to leave a ring.";
    }
    const [first, second] = l.level.sockets;
    if (p.rope) {
      if (!releaseCue(l, p))
        return "Keep holding the mouse until you swing up the far side.";
      if (p.rope === first && second) {
        if (index === 14)
          return "Release the mouse now. Tap Shift at the violet wall.";
        return missing
          ? "Release the mouse now. Press E inside the far halo."
          : "Release now, then hold left click again for the second ring.";
      }
      return l.level.charges
        ? "Release the mouse. Tap F near the top of your flight to make a shelf."
        : "Release the mouse to fly. Hold Z to rewind if you miss.";
    }
    if (missing && !l.net.anchors.length) {
      return "Jump toward the first dotted halo. Press E in midair to make a ring.";
    }
    if (
      p.ground >= 0 &&
      p.ground < l.level.floors.length &&
      Math.abs(p.x - l.level.goal.x) < 280
    )
      return "Roll to the clock.";
    if (index === 11 && p.x < 540)
      return "Slow down in the wind and drift left to the high clock.";
    if (l.level.charges && n)
      return p.steps?.length || l.net.floors.length > l.level.floors.length
        ? "Jump right from the shelf to reach the clock."
        : p.x > 620
          ? "Make a shelf with F. Jump from it to the door."
          : "Hold left click to swing, then build your last step in the air with F.";
    if (second && p.x > first.x) {
      if (index === 14 && !p.broken)
        return "Tap Shift to dash through the violet crystal.";
      if (missing)
        return "Keep holding D. Save the second ring with E in the far halo.";
      if (p.x < second.x)
        return "Hold left click again to catch the second ring.";
    }
    if (l.level.goal.x > first.x && p.x > (second ?? first).x)
      return "Keep holding D to reach the clock.";
    return "Hold left click as you roll toward the gold ring. Release on the upswing.";
  }
  if (
    index === 17 &&
    l.net.floors.length > l.level.floors.length &&
    !p.steps?.length
  )
    return l.tracks.some((tr) =>
      tr.some((f) => overlaps(f, l.level.sensors[0])),
    )
      ? "Go right to the second bell while your echo goes left."
      : overlaps(p, l.level.sensors[0])
        ? "Press E to save this bell. Your next loop starts back on the ice."
        : "Which way should you send the first echo from this shelf?";
  if (l.level.charges && !l.level.sockets) {
    const saved = l.net.floors.length - l.level.floors.length;
    const finalShelf = saved >= (index === 19 ? 2 : 1);
    if (p.steps?.length && p.ground >= l.level.floors.length) {
      if (!finalShelf)
        return "Press E to save this shelf and start here next loop.";
      if (index === 19)
        return "Tap Shift near the right edge to dash through the glass.";
      return index === 16
        ? "Jump left from the edge of this shelf to reach the clock."
        : "Jump right from the edge of this shelf.";
    }
    if (finalShelf && !p.steps?.length)
      return index === 16
        ? "Jump left. Tap F as you fall back to the height of your first shelf."
        : "Jump right and tap F at the peak to build another step.";
  }
  if (l.level.twin) {
    const held = (s: (typeof l.level.sensors)[number]) =>
      l.tracks.some((tr) => overlaps(tr[LIMIT], s));
    if (l.level.sensors.every(held))
      return "Your echoes will fill the nests. Bring both twins to their clocks.";
    const occupied = l.level.sensors.filter((s) => overlaps(p, s));
    if (occupied.length === 2) {
      if (occupied.every(held))
        return "Your echoes have these nests. Release S near the edge and jump both across.";
      return "Stop and press E to leave this pair in the nests.";
    }
  }
  return msg;
}
