import type { Loop } from "./loop.ts";
import { bindings, skills, supports, type Skill } from "./world.ts";
import { nearEcho } from "./physics.ts";

const labels: Record<Skill, string> = {
  dash: "Dash",
  flip: "Gravity",
  swing: "Swing",
  build: "Ice",
  twin: "Hold blue",
  vault: "Vault",
};
const rules: Record<Skill, string> = {
  dash: "Dash in the direction you face. Touch a surface to recharge.",
  flip: "Switch between floor and ceiling while on a surface. I also works.",
  swing:
    "Click once to swing from a gold ring. Hold to time the release yourself.",
  build: "Make a shelf in the air. Save it with E to start there next loop.",
  twin: "Hold S to park the blue twin. Let go to move both again.",
  vault: "Launch the white ball higher by pressing V beside a saved echo.",
};

export function unavailable(l: Loop, skill: Skill): string {
  const p = l.hero;
  switch (skill) {
    case "dash":
      return p.rope
        ? "Release the rope before dashing."
        : p.boost
          ? "Wait for the launcher to let go."
          : !p.ready
            ? "Land to recharge your dash."
            : "";
    case "flip":
      return !supports(l.level, skill)
        ? "Gravity needs an ice ceiling. This puzzle has none."
        : p.ground < 0
          ? "Land before changing gravity."
          : "";
    case "swing":
      if (!supports(l.level, skill))
        return "Swing needs a gold ring. This puzzle has no halos.";
      if (p.rope) return "";
      if (!l.net.anchors.length)
        return "Make a ring first. Jump into the dotted halo and press E.";
      if (
        !l.net.anchors.some(
          (a) => (a.x - p.x) * Math.sign(l.level.goal.x - l.level.spawn.x) > 64,
        )
      )
        return "No ring ahead. Retry with R or pin another dotted halo with E.";
      return "";
    case "build":
      if (!l.level.charges)
        return "This puzzle has no ice charges. F makes a shelf where ice is supplied.";
      if (p.steps.length >= l.level.charges)
        return "Ice spent. Press E to save the shelf and get fresh ice.";
      if (p.rope) return "Release the rope before building.";
      return p.ground >= 0
        ? "Jump first. Press F in midair to build a shelf."
        : p.y <= 110 || p.y >= 570
          ? "Build closer to the middle of the screen."
          : "";
    case "twin":
      return !l.twin
        ? "S holds the blue twin still. There’s only one snowball here."
        : l.twin.ground < 0
          ? "Blue stops when it lands. Keep S held."
          : "";
    case "vault":
      return !l.tracks.length
        ? "Vault needs an echo. Press E to save a path first."
        : p.rope
          ? "Release the rope before vaulting."
          : p.vaulted
            ? "Land before vaulting again."
            : !l.actors.slice(0, -1).some((q) => nearEcho(p, q))
              ? "Move next to a saved echo to vault."
              : "";
  }
}

export const key = (k: string, s: string) => "<kbd>" + k + "</kbd> " + s;
export function controlBar() {
  const item = (name: string, label: string, hint: string, action?: string) => {
    const tag = action ? "button" : "span";
    return (
      "<" +
      tag +
      ' data-control="' +
      name +
      '"' +
      (action ? ' data-action="' + action + '"' : "") +
      ' data-tip="' +
      hint +
      '">' +
      label +
      "</" +
      tag +
      ">"
    );
  };
  return (
    item(
      "roll",
      key("A", "") + key("D", "Roll"),
      "Hold A or D to roll left or right. Arrow keys also work.",
    ) +
    item("jump", key("Space", "Jump"), "Jump from a solid surface.") +
    item(
      "echo",
      key("E", "Save echo"),
      "Save this path and start the next loop. Your echo repeats your moves.",
      "finish",
    ) +
    skills
      .map(
        (k) =>
          '<span class="power" ' +
          (k === "swing" ? 'id="swingKey" ' : "") +
          'data-control="' +
          k +
          '" data-tip="' +
          rules[k] +
          '">' +
          key(k === "swing" ? "Click / W" : bindings[k].key, labels[k]) +
          "</span>",
      )
      .join("") +
    item(
      "rewind",
      key("Z", "Rewind"),
      "Hold to rewind a mistake. Release to stop time.",
    ) +
    item(
      "retry",
      key("R", "Retry"),
      "Restart this loop and keep every echo.",
      "retry",
    ) +
    item(
      "undo",
      key("⌫", "Undo"),
      "Backspace removes the newest echo and anything it built.",
      "undo",
    ) +
    item(
      "skip",
      key("N", "Skip"),
      "Try the next puzzle. You can come back any time.",
      "skipLevel",
    )
  );
}
export function updateBar(l: Loop, active: string[] = [], direction = "") {
  for (const name of skills) {
    const el = document.querySelector<HTMLElement>(
      '[data-control="' + name + '"]',
    );
    if (!el) continue;
    const why = unavailable(l, name);
    el.classList.toggle("unavailable", !!why);
    const message = why || rules[name];
    if (el.dataset.tip !== message) el.dataset.tip = message;
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-control]")) {
    if (el.dataset.control === "roll") {
      el.querySelectorAll("kbd").forEach((k) =>
        k.classList.toggle("using", k.textContent === direction),
      );
    } else el.classList.toggle("using", active.includes(el.dataset.control!));
  }
}

export function handbook() {
  const row = (keys: string, why: string) =>
    "<div>" + key(keys, "") + "<span>" + why + "</span></div>";
  return (
    '<div class="premise">Roll the white snowball through the gold clock door. Every ten seconds, time rewinds. A copy of you repeats your last run. Use these echoes to do two things at once.</div>' +
    '<div class="reference">' +
    "<section><h3>Playing a loop</h3>" +
    row("A / D", "Hold to roll. Use Space to jump.") +
    row(
      "E",
      "Save your path and restart early. An echo can hold a plate for you.",
    ) +
    row(
      "Z",
      "Hold to rewind a mistake. Let go to pause, then move or press Enter.",
    ) +
    row("R", "Retry the current loop. Keep your saved echoes.") +
    row("⌫", "Remove the last echo with Backspace.") +
    row("N", "Skip to the next puzzle.") +
    "</section>" +
    "<section><h3>Abilities</h3>" +
    row("Shift", "Dash forward through violet glass.") +
    row(
      "Q",
      "Flip gravity from a surface in rooms with an ice ceiling. I also works.",
    ) +
    row(
      "Click / W",
      "Swing from a gold ring. Make one by saving with E inside a dotted halo.",
    ) +
    row("F", "Spend one ice charge in midair to build a shelf.") +
    row("S", "Hold to park the blue twin.") +
    row("V", "Vault up beside a saved echo.") +
    "</section></div>" +
    '<div class="reference-tip">Dim keys need something first. Hover to see what’s missing. Press T to practice or H for a hint.</div>'
  );
}
