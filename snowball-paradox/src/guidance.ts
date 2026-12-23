import type { Loop } from "./loop.ts";
import { LIMIT } from "./world.ts";
import { overlaps } from "./signals.ts";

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
        : "Roll right. Left-click near the violet wall to dash through it.";
    else if (n && !l.net.active[0])
      msg =
        "Your echo left the plate. Undo it with Backspace, then stop on the diamond.";
    else if (l.net.active[0])
      msg =
        "Stay on the plate. Press C to save this echo or wait for the bell.";
    else
      msg =
        "Roll left to the diamond. In ten seconds, your path becomes an echo.";
  }
  if ((index === 3 || index === 28) && !n)
    msg = l.net.active[0]
      ? "Press C to leave your echo at the signal."
      : "Stop on the left diamond to send the carriage across.";
  if ((index === 3 || index === 28) && n && l.net.position(l.tick) === 1)
    msg = l.net.open
      ? index === 3
        ? "Jump right and left-click at the peak to dash across."
        : "Press V beside your echo and steer right to the clock."
      : l.level.task;
  if (index === 27 && n === 1)
    msg = l.net.active[1]
      ? "Press C to hold the ice bridge open."
      : "Roll right. Let go as the spring throws you toward the high diamond.";
  if (index === 30 && !n)
    msg = waiting
      ? "Press Enter to start on the center diamond."
      : "Stay on the center diamond and press C to leave an echo.";
  if (index === 30 && l.net.open)
    msg = "Drift left out of the wind. Jump from the ledge to the clock.";
  if (index === 2)
    msg = !n
      ? l.net.active[0]
        ? "Press C to leave your echo on the diamond."
        : "Roll left and left-click to dash. Leave your echo on the diamond."
      : "Ride the spring to the cog, then jump to the clock.";
  if (index === 28 && n === 1 && !l.net.active[1])
    msg =
      "Wait on the small left ledge. Jump to the bell when the timer reads 7.5 s.";
  if (waiting && index === 29 && n >= 3)
    msg = "Jump to the right echo. Press V and steer left to the high bell.";
  if (index === 1 && n > 0)
    msg = "Jump to the right cog, left-click to dash, then jump again.";
  if (index === 4 && n >= 2)
    msg = "Ride up again and left-click to dash through the ice.";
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
        ? "Jump left to the outer bell and press C."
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
    msg = "Ride the spring and roll left. Stop by the cog and press C.";
  if (index === 27 && n >= 3)
    msg = "Ride the spring. Press V beside your echo on the cog to vault left.";
  if (index === 29 && n >= 3 && l.net.open)
    msg = "Run along the gold bridge. Left-click to dash across the last gap.";

  if (l.level.skill === "flip") {
    if (l.net.open)
      return p.flipped
        ? "All stars lit. Tap Q over the far bank to fall back down."
        : "All stars lit. Reach the clock.";
    if (index === 5 && !n)
      return overlaps(p, l.level.sensors[0])
        ? "Stop here and press C. Your echo will be one half of the starlight."
        : l.level.task;
    if (index === 5 && n)
      return "Press Q on solid ground. Line up with your echo across the star.";
    if (!n && l.level.sensors.every((s) => l.path.some((f) => overlaps(f, s))))
      return "Press C to record this route. Meet your echo on the opposite side.";
    if (index === 8 && n === 1 && waiting)
      return "The two floor echoes can wait under different stars.";
    if (n && !p.flipped && waiting)
      return "Stars light when you and an echo roll past on opposite sides at the same time.";
  }
  if (l.level.sockets) {
    if (l.net.socket(p))
      return "Press C now to suspend this echo and make a ring for the next loop.";
    const missing = l.level.sockets.some((a) => !l.net.anchors.includes(a));
    if (index === 11 && missing && n)
      return "Jump west into the dotted halo. Press C in the air to leave a ring.";
    if (index === 12 && missing && n)
      return "Jump right into the halo and press C there to leave a ring.";
    if (!missing && index === 12 && l.net.open && p.rope)
      return "Both bells rang. Swing up and let go beyond the thorn.";
    if (!missing && index === 12 && !l.net.open && p.x > 760)
      return "The high bell needs an echo before you swing through the low one.";
    if (
      !missing &&
      index === 11 &&
      !l.tracks.some((tr) => overlaps(tr[LIMIT], l.level.sensors[0]))
    )
      return "The ring is ready. Jump right and leave an echo on the high diamond.";
    if (!missing && index === 11 && p.x < 540 && !l.net.open)
      return "The wind needs an echo on the high diamond.";
    if (
      !missing &&
      !p.rope &&
      p.ground >= 0 &&
      Math.abs(p.x - l.level.goal.x) < 280
    )
      return "Roll to the clock.";
    if (!missing && p.rope)
      return p.vy < -140
        ? "Release E to fly. Hold Z to rewind if you miss."
        : "Keep holding E until you swing up the far side.";
    if (!missing && !p.rope && l.level.charges && n)
      return p.steps?.length || l.net.floors.length > l.level.floors.length
        ? "Jump right from the shelf to reach the clock."
        : p.x > 620
          ? "Make a shelf with F. Jump from it to the door."
          : "Swing with E, then build your last step in the air with F.";
    if (!missing && !p.rope && index === 13)
      return "Hold E to swing. Release, then hold E again to catch the second ring.";
    if (missing && index === 14 && l.net.anchors.length)
      return "Swing, release, dash through the crystal and press C in the far halo.";
    if (!missing && index === 14)
      return "Swing, release, dash through the wall, then hold E again for the far ring.";
    if (!missing && index === 11 && p.x < 540)
      return "Slow down in the wind and drift left to the high clock.";
    if (!missing && !p.rope)
      return "Hold E as you roll toward the gold ring. Release on the upswing.";
    if (missing && index === 13 && l.net.anchors.length)
      return "Swing from your first ring. Release E and press C inside the far halo.";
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
        ? "Press C to save this bell. Your next loop starts back on the ice."
        : "Which way should you send the first echo from this shelf?";
  if (index === 15 && l.net.floors.length > l.level.floors.length)
    return "You start on the ice you saved. Use your new shelf to reach the clock.";
  if (
    l.level.charges &&
    !l.level.sockets &&
    p.steps?.length &&
    p.ground >= l.level.floors.length
  )
    return "Jump onward, or press C here to leave this shelf for your next loop.";
  if (l.level.twin) {
    if (
      l.net.open &&
      l.level.sensors.every((s) =>
        l.tracks.some((tr) => overlaps(tr[LIMIT], s)),
      )
    )
      return "The echoes have the nests. Bring both twins to their clocks.";
    if (l.level.sensors.filter((s) => overlaps(p, s)).length === 2)
      return "Stop and press C to leave this pair in the nests.";
  }
  return msg;
}
