import type { Practice } from "./practice.ts";
import type { Loop } from "./loop.ts";
import { controlBar, updateBar } from "./controls.ts";

export function markers(l: Loop) {
  const pos = (label: string, x: number, y: number, cls: string) =>
    '<div class="point-label ' +
    cls +
    '" style="left:' +
    Math.max(4, Math.min(96, x / 12.8)) +
    "%;top:" +
    Math.max(15, (y - 77) / 7.2) +
    '%">' +
    label +
    "</div>";
  return (
    pos("You", l.hero.x, l.hero.y + 19, "you") +
    pos("Exit", l.level.goal.x, l.level.goal.y - 74, "exit")
  );
}

export function lessonView(p: Practice, returning: boolean) {
  return (
    '<section class="trainer"><header class="head"><div><div class="small">Practice · ' +
    p.world.level.name +
    '</div><div class="coachTitle" id="stepName"></div></div>' +
    '<div class="corner"><button data-action="repeatLesson">Restart lesson</button><button data-action="leaveLesson">' +
    (returning ? "Back to puzzle" : "Play now") +
    " · Esc</button></div></header>" +
    '<div id="trail"></div><div class="instruction"><div class="trainingKey"><small id="turn"></small><b id="tryKey"></b></div>' +
    '<div class="lessonCopy"><div id="why"></div><div id="how"></div></div>' +
    '<button data-action="leaveLesson" id="goPlay" hidden>' +
    (returning ? "Resume puzzle" : "Play puzzle") +
    " · Enter</button></div>" +
    '<div class="controls fixed">' +
    controlBar() +
    "</div></section>"
  );
}
export function drawLesson(p: Practice) {
  const root = document.querySelector<HTMLElement>(".trainer")!;
  const l = p.world;
  const phase = p.done
    ? "done"
    : p.running
      ? "moving"
      : p.cooldown
        ? "saved"
        : "waiting";
  const set = (id: string, v: string) => {
    const el = document.getElementById(id)!;
    if (el.textContent !== v) el.textContent = v;
  };
  const id = p.number + "-" + phase + "-" + p.feedback;
  if (root.dataset.frame === id) return;
  root.dataset.frame = id;
  root.dataset.phase = phase;
  const step = p.step;
  set("stepName", p.done ? "You reached the clock" : step.title);
  set(
    "turn",
    p.done
      ? "Practice"
      : p.cooldown
        ? "Loop " + (p.loop + 1)
        : "Step " + (p.number + 1) + " / " + p.total,
  );
  set("tryKey", p.done ? "Complete" : p.cooldown ? "Echo saved" : step.key);
  set(
    "why",
    p.done
      ? "Now try it in real time. Hold A or D to roll and use the same controls you just practiced."
      : step.why,
  );
  const prompt =
    step.control === "swing" ? "Click once or tap W" : "Tap " + step.key;
  set(
    "how",
    p.feedback ||
      (p.done
        ? "Press T anytime to practice again."
        : p.cooldown
          ? "Time rewound. Your echo will repeat your moves."
          : p.running
            ? "Watch the move. Time will pause at the next step."
            : step.control === "swing"
              ? prompt + " to try this swing. Practice handles timing."
              : prompt +
                " to try it here.   ·   In live play, " +
                p.liveKeys[0].toLowerCase() +
                p.liveKeys.slice(1) +
                "."),
  );
  document.getElementById("goPlay")!.hidden = !p.done;
  updateBar(l, p.done ? [] : [step.control], step.key);
  const trail = document.getElementById("trail")!;
  trail.innerHTML = "";
  if (!p.waiting) return;
  const path = p.preview();
  const lines = [path, path.flatMap((f) => (f.twin ? [f.twin] : []))]
    .map((frames, n) => {
      if (!frames.length) return "";
      const end = frames.at(-1)!;
      const points = frames
        .filter((_, i) => !(i % 3) || i === frames.length - 1)
        .map((f) => Math.round(f.x) + "," + Math.round(f.y))
        .join(" ");
      const color = n ? "#a4efff" : "#ffdc90";
      return (
        '<g stroke="' +
        color +
        '" fill="none" stroke-width="3"><polyline points="' +
        points +
        '" stroke-linecap="round" stroke-dasharray="2 10"/><circle cx="' +
        end.x +
        '" cy="' +
        end.y +
        '" r="23" stroke-width="2.5"/><circle cx="' +
        end.x +
        '" cy="' +
        end.y +
        '" r="5" fill="' +
        color +
        '"/></g>'
      );
    })
    .join("");
  trail.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 1280 720">' +
    lines +
    "</svg>" +
    (p.number === 0 ? markers(l) : "");
}
