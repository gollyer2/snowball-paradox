import { Loop } from "./loop.ts";
import { levels, chapters } from "./levels.ts";
import { Stage } from "./stage.ts";
import { tones } from "./instruments.ts";
import { Choir } from "./choir.ts";
import { MAX, LIMIT, HZ, abilities } from "./world.ts";
import { save, restore, defaults, complete, MAIN, marked } from "./save.ts";
import { nearEcho } from "./physics.ts";
import { overlaps } from "./signals.ts";
type Page =
  | "menu"
  | "play"
  | "pause"
  | "hint"
  | "settings"
  | "credits"
  | "select"
  | "replay"
  | "won"
  | "full"
  | "outro";
const ui = document.getElementById("ui")!;
const button = (id: string, label: string, main = false, disabled = false) =>
  '<button data-action="' +
  id +
  '" class="' +
  (main ? "main" : "") +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  label +
  "</button>";
const emblem =
  '<div class="emblem"><img alt="" src="' +
  ((window as any).embedded?.crest ?? "./crest.svg") +
  '"></div>';
const num = (n: number) => String(n).padStart(2, "0");
const key = (k: string, s: string) => "<kbd>" + k + "</kbd> " + s;
export class TheGame {
  data = { ...defaults };
  stage: Stage;
  audio = new Choir();
  mode: Page = "menu";
  back: Page = "menu";
  level = 0;
  world = new Loop(levels[0]);
  solved?: Loop;
  keys = new Set<string>();
  jump = false;
  skill = false;
  second = false;
  book = 0;
  get solo() {
    return this.world.level.sensors.length === 0;
  }
  get extra() {
    return this.level >= MAIN;
  }
  get label() {
    return this.extra
      ? "Archive " + (this.level === MAIN ? "A" : "B")
      : "Memory " + num(this.level + 1);
  }
  waiting = true;
  fraction = 0;
  win = 0;
  banner = "";
  ttl = 0;
  pausedFrom: Page = "play";
  listeners = new AbortController();
  constructor(stage: Stage) {
    this.stage = stage;
    try {
      this.data = restore(localStorage, levels.length);
      if (!this.data.started && !localStorage.getItem("snowball-paradox-1"))
        this.data.still = matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
    } catch {}
    const signal = this.listeners.signal;
    window.addEventListener("keydown", (e) => this.down(e), { signal });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code), {
      signal,
    });
    window.addEventListener(
      "blur",
      () => {
        this.keys.clear();
        this.jump = false;
        this.skill = false;
        this.second = false;
        if (this.mode === "play" || this.mode === "replay") this.pause();
      },
      { signal },
    );
    ui.addEventListener(
      "click",
      (e) => {
        const el = (e.target as HTMLElement).closest("button");
        if (el) {
          this.audio.unlock(this.data);
          this.action(el.dataset.action!);
          el.blur();
        }
      },
      { signal },
    );
    ui.addEventListener(
      "input",
      (e) => {
        const el = e.target as HTMLInputElement;
        Object.assign(this.data, {
          [el.name]: el.type === "range" ? +el.value / 100 : el.checked,
        });
        this.audio.unlock(this.data);
        this.persist();
        this.motion();
        if (el.name === "sound") this.audio.ring(69);
      },
      { signal },
    );
    this.show("menu");
  }
  destroy() {
    this.listeners.abort();
    void this.audio.ctx?.close();
  }
  persist() {
    try {
      save(this.data, localStorage);
    } catch {}
  }
  motion() {
    document.documentElement.classList.toggle("still", this.data.still);
  }
  get final() {
    return this.level === MAIN - 1;
  }
  show(page: Page) {
    this.mode = page;
    this.motion();
    this.keys.clear();
    this.jump = false;
    this.skill = false;
    this.second = false;
    const s = this.data,
      b = button,
      back = b("back", "Back", true);
    const sheet = (title: string, html: string) =>
      '<div class="veil"><section class="stack">' +
      emblem +
      "<h2>" +
      title +
      "</h2>" +
      html +
      "</section></div>";
    const { skill, secondary } = this.world.level;
    let html = "";
    switch (page) {
      case "menu":
        this.solved = undefined;
        this.win = 0;
        html =
          '<section class="title">' +
          emblem +
          '<h1>SNOWBALL<span>PARADOX</span></h1><p class="tag">Yesterday is your greatest ally.</p><nav>' +
          (s.started
            ? b("continue", "Continue", true) + b("new", "Start Game")
            : b("new", "Start Game", true) +
              b("continue", "Continue", false, true)) +
          b("select", "Level Select") +
          b("settings", "Settings") +
          b("credits", "Credits") +
          "</nav></section>";
        break;
      case "credits":
        html = sheet(
          "Credits",
          "<p>Snowball Paradox<br>Created for Winter GenJam 2026</p><p>Game design, programming and original Web Audio score created with Codex. Environment paintings made with OpenAI image generation. Powered by Phaser 4.</p><p>Cormorant Garamond &amp; Manrope<br>SIL Open Font License</p>" +
            back,
        );
        break;
      case "settings": {
        const range = (k: "music" | "sound", name: string) =>
          "<label>" +
          name +
          '<input type="range" min="0" max="100" name="' +
          k +
          '" value="' +
          Math.round(s[k] * 100) +
          '"></label>';
        const box = (k: "slow" | "still" | "low" | "hints", name: string) =>
          "<label>" +
          name +
          '<input type="checkbox" name="' +
          k +
          '" ' +
          (s[k] ? "checked" : "") +
          "></label>";
        html = sheet(
          "Settings",
          range("music", "Music") +
            range("sound", "Sound effects") +
            box("slow", "Relaxed pace · 70% speed") +
            box("still", "Reduced motion") +
            box("low", "Fewer particles") +
            box("hints", "Guidance during play") +
            back,
        );
        break;
      }
      case "select": {
        const tabs = chapters
          .map(
            (_, j) =>
              '<button data-action="book' +
              j +
              '" aria-pressed="' +
              (j === this.book) +
              '">' +
              (j === 6 ? "Archive" : num(5 * j + 1) + " – " + num(5 * j + 5)) +
              "</button>",
          )
          .join("");
        const [title, subtitle] = chapters[this.book];
        const start = this.book * 5;
        const cards = levels
          .slice(start, start + 5)
          .map((l, k) => {
            const i = start + k,
              img =
                (window as any).embedded?.["winter" + l.art] ??
                "./winter" + l.art + ".webp";
            const status = marked(s, i) ? "✓" : "";
            return b(
              "level" + i,
              '<img alt="" src="' +
                img +
                '"><b>' +
                (i < MAIN ? num(i + 1) : k ? "B" : "A") +
                "</b><span>" +
                l.name +
                "</span><i>" +
                status +
                "</i>",
            );
          })
          .join("");
        html =
          '<div class="veil"><section class="atlas"><div class="small">Level select &nbsp; · &nbsp; ' +
          levels.slice(0, MAIN).filter((_, i) => marked(s, i)).length +
          " / 30 complete</div>" +
          '<nav class="tabs">' +
          tabs +
          "</nav><h2>" +
          title +
          "</h2><p>" +
          subtitle +
          '</p><div class="grid">' +
          cards +
          "</div>" +
          back +
          "</section></div>";
        break;
      }
      case "pause":
        html = sheet(
          "Time stands still",
          b("resume", "Resume", true) +
            (this.pausedFrom === "play"
              ? b("retry", "Retry loop") +
                b("undo", "Undo echo", false, !this.world.tracks.length) +
                b("restart", "Restart puzzle") +
                b("hint", "Show hint") +
                b("skipLevel", "Skip Level")
              : b("skip", "End replay")) +
            b("select", "Level Select") +
            b("settings", "Settings") +
            b("menu", "Main menu"),
        );
        break;
      case "hint":
        html = sheet(
          this.world.level.name,
          "<p>" +
            this.world.level.hint +
            "</p><p>" +
            (this.solo
              ? "R restarts the run. Relaxed pace in Settings gives you more time to react."
              : "Each ten-second loop leaves a copy of your path. Press E to finish a loop early.") +
            "</p>" +
            b("resume", "Resume", true),
        );
        break;
      case "full":
        html = sheet(
          "Six echoes remain",
          "<p>The clock is full. Retry this loop or undo your most recent echo to make room.</p>" +
            b("undo", "Undo echo", true) +
            b("retry", "Retry loop") +
            b("restart", "Restart puzzle") +
            b("skipLevel", "Skip Level") +
            b("menu", "Main menu"),
        );
        break;
      case "won":
      case "outro": {
        const n = this.world.tracks.length;
        html =
          '<section class="complete ' +
          (page === "outro" ? "end" : "") +
          '"><div class="small">' +
          (page === "outro"
            ? "The final snowfall"
            : this.label +
              " · " +
              (this.solo
                ? (this.world.tick / HZ).toFixed(2) + " seconds"
                : n + (n === 1 ? " echo" : " echoes"))) +
          "</div><h2>" +
          (page === "outro" ? "The kingdom wakes." : "Time flows again.") +
          "</h2>" +
          (page === "outro"
            ? '<p class="tag">Every yesterday brought us here.</p>'
            : "") +
          "<div>" +
          b(
            "next",
            this.final || this.extra ? "Return home" : "Next level",
            true,
          ) +
          b("replay", "Replay solution") +
          b("select", "Level Select") +
          "</div></section>";
        break;
      }
      case "play":
      case "replay":
        html =
          '<div class="head"><div><div class="small">' +
          (page === "replay"
            ? "Solution replay"
            : this.label + (this.extra ? "" : " / 30")) +
          '</div><div class="name">' +
          this.world.level.name +
          '</div></div><div class="time"><strong id="read"></strong><canvas id="clock" width="600" height="54"></canvas></div><div class="corner"><span id="echo"></span>' +
          (page === "play" ? b("hint", "Hint") : b("skip", "End replay")) +
          b("pause", "Ⅱ &nbsp; Pause") +
          '</div></div><div class="task"><span></span></div><div class="controls">' +
          (page === "play"
            ? "<span>" +
              key("A", "") +
              key("D", "Roll") +
              "</span><span>" +
              key("Space", "Jump") +
              "</span>" +
              (skill
                ? '<span class="power">' +
                  key("X", abilities[skill]) +
                  "</span>"
                : "") +
              (secondary
                ? '<span class="power">' +
                  key("Shift", abilities[secondary]) +
                  "</span>"
                : "") +
              (this.solo ? "" : b("finish", key("E", "Finish loop"))) +
              b("retry", key("R", "Retry")) +
              (this.solo ? "" : b("undo", key("⌫", "Undo echo"))) +
              b("skipLevel", key("N", "Skip")) +
              b("pause", key("Esc", "Pause"))
            : b("skip", "Enter · End replay")) +
          "</div>";
        break;
    }
    ui.innerHTML = html;
    if (page === "play" || page === "replay") this.hud();
  }
  start(i: number) {
    this.level = i;
    if (i < MAIN) this.data.current = i;
    this.data.started = true;
    this.persist();
    this.world = new Loop(levels[i]);
    this.solved = undefined;
    this.stage.sparks = [];
    this.stage.rewind = 0;
    this.stage.flare = 0;
    this.stage.spring = 0;
    this.stage.bloom = 0;
    this.waiting = true;
    this.fraction = 0;
    this.win = 0;
    this.ttl = 0;
    this.show("play");
  }
  pause() {
    if (this.win) return;
    this.pausedFrom = this.mode;
    this.show("pause");
  }
  action(id: string) {
    const l = this.world;
    if (
      this.win > 0 &&
      (this.mode === "play" || this.mode === "replay") &&
      id !== "skip"
    )
      return;
    if (id.startsWith("book")) {
      this.book = Number(id.slice(4));
      this.show("select");
      return;
    }
    if (id.startsWith("level")) {
      this.start(+id.slice(5));
      return;
    }
    switch (id) {
      case "new":
        this.start(0);
        break;
      case "continue":
        this.start(this.data.current);
        break;
      case "select":
        this.book = Math.floor(
          (this.mode === "menu" ? this.data.current : this.level) / 5,
        );
        this.back = this.mode;
        this.show("select");
        break;
      case "settings":
      case "credits":
        this.back = this.mode;
        this.show(id);
        break;
      case "back":
        this.show(this.back);
        break;
      case "menu":
        this.show("menu");
        break;
      case "pause":
        this.pause();
        break;
      case "resume":
        this.show(this.pausedFrom);
        break;
      case "hint":
        this.pausedFrom = "play";
        this.show("hint");
        break;
      case "retry":
      case "undo":
      case "restart":
        if (id === "undo" && !l.tracks.length) {
          this.notice("No recorded echoes yet.");
          return;
        }
        this.stage.windBack(l);
        if (id === "undo") l.undo();
        else if (id === "retry") l.retry();
        else l.clear();
        this.audio.rewind();
        this.ttl = 0;
        this.waiting = true;
        this.fraction = 0;
        this.show("play");
        break;
      case "finish":
        if (this.solo || !l.tick || this.stage.rewind) return;
        const stoppedAt = l.tick;
        l.finish();
        this.resolve(stoppedAt);
        break;
      case "replay":
        this.win = 0;
        this.stage.rewind = 0;
        this.stage.sparks = [];
        this.world = this.solved!.performance();
        this.waiting = false;
        this.fraction = 0;
        this.show("replay");
        break;
      case "skipLevel":
        if (this.level + 1 < levels.length) this.start(this.level + 1);
        else {
          this.book = Math.floor(this.level / 5);
          this.back = "menu";
          this.show("select");
        }
        break;
      case "skip":
        this.world = this.solved!;
        this.win = 4;
        this.show(this.final ? "outro" : "won");
        break;
      case "next":
        if (this.final || this.extra) this.show("menu");
        else this.start(this.level + 1);
        break;
    }
  }
  down(e: KeyboardEvent) {
    const k = e.code;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    this.audio.unlock(this.data);
    if (k === "Tab") return;
    if (e.target instanceof HTMLInputElement && k !== "Escape") return;
    if (
      (k === "Enter" || k === "Space") &&
      e.target instanceof HTMLButtonElement
    )
      return;
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Space",
        "Enter",
        "Escape",
        "Backspace",
      ].includes(k)
    )
      e.preventDefault();
    if (e.repeat || (this.win > 0 && ["play", "replay"].includes(this.mode)))
      return;
    if (k === "Escape") {
      if (["play", "replay"].includes(this.mode)) this.pause();
      else if (["pause", "hint"].includes(this.mode)) this.action("resume");
      else if (["credits", "settings", "select"].includes(this.mode))
        this.action("back");
      else if (this.mode === "full") this.action("retry");
      return;
    }
    if (
      k === "KeyN" &&
      (this.mode === "play" ||
        this.mode === "full" ||
        (this.mode === "pause" && this.pausedFrom === "play"))
    ) {
      this.action("skipLevel");
      return;
    }
    if (this.mode === "play") {
      if (k === "KeyR") this.action("retry");
      else if (k === "Backspace") this.action("undo");
      else if (k === "KeyH") this.action("hint");
      else if (k === "KeyE") this.action("finish");
      else if (
        [
          "ArrowLeft",
          "ArrowRight",
          "KeyA",
          "KeyD",
          "Space",
          "Enter",
          ...(this.world.level.skill ? ["KeyX"] : []),
          ...(this.world.level.secondary ? ["ShiftLeft", "ShiftRight"] : []),
        ].includes(k)
      ) {
        this.keys.add(k);
        this.waiting = false;
        this.ttl = 0;
        if (k === "Space") this.jump = true;
        if (k === "KeyX") this.skill = true;
        if (k.startsWith("Shift")) this.second = true;
      }
    } else if (k === "Enter") {
      if (this.mode === "replay") this.action("skip");
      else
        (
          ui.querySelector(
            "button.main,button:not(:disabled)",
          ) as HTMLButtonElement
        )?.click();
    }
  }
  notice(text: string) {
    this.banner = text;
    this.ttl = 2.2;
  }
  hud() {
    const l = this.world,
      n = l.tracks.length;
    const read = document.getElementById("read")!;
    const timeLabel = (Math.ceil((LIMIT - l.tick) / 6) / 10).toFixed(1) + " s";
    if (read.textContent !== timeLabel) read.textContent = timeLabel;
    read.style.color = l.tick > 480 ? "#ffd18d" : "";
    const echo = document.getElementById("echo")!,
      p = l.actors.at(-1)!,
      count = l.level.charges
        ? l.level.charges - (p.steps?.length ?? 0) + " ice left"
        : l.level.twin
          ? p.twin?.parked
            ? "Blue held"
            : l.level.twin.mirror
              ? "Mirrored"
              : "Parallel"
          : l.level.skill === "flip"
            ? p.flipped
              ? "Gravity ↑"
              : "Gravity ↓"
            : l.level.skill === "swing"
              ? p.rope
                ? p.vy < -180
                  ? "Release X"
                  : "Swinging"
                : "Hold X"
              : l.level.skill === "vault" &&
                  n &&
                  l.actors.slice(0, -1).some((q) => nearEcho(p, q)) &&
                  !p.vault
                ? n + (n === 1 ? " echo" : " echoes") + " · X ↟"
                : n + (n === 1 ? " echo" : " echoes");
    if (echo.textContent !== count) echo.textContent = count;
    const c = (
      document.getElementById("clock") as HTMLCanvasElement
    ).getContext("2d")!;
    c.clearRect(0, 0, 600, 54);
    c.fillStyle = "#cee6fa88";
    c.fillRect(1, 10, 598, 2);
    for (let i = 0; i < 11; i++) c.fillRect(i * 59.6 + 1, 4, 2, 14);
    c.fillStyle = "#ffdc96";
    c.fillRect(0, 9, l.tick, 4);
    c.fillRect(l.tick - 2, 2, 5, 50);
    l.tracks.forEach((tr, i) => {
      c.fillStyle = tones[i];
      for (let j = 0; j < tr.length; j += 4)
        if (l.level.sensors.some((s) => overlaps(tr[j], s)))
          c.fillRect(j, 19 + i * 6, 4, 4);
    });
    let msg = l.level.task;
    if (this.level === 0 && this.data.hints) {
      if (n && l.tracks.some((tr) => overlaps(tr[LIMIT], l.level.sensors[0])))
        msg = l.hero.broken
          ? "Jump onto the high step to reach the clock."
          : "Roll right. Press X near the violet wall to dash through it.";
      else if (n && !l.net.active[0])
        msg =
          "Your echo left the plate. Undo it with Backspace, then stop on the diamond.";
      else if (l.net.active[0])
        msg =
          "Stay on the plate. Press E to save this echo or wait for the bell.";
      else
        msg =
          "Roll left to the diamond. In ten seconds, your path becomes an echo.";
    }
    if (this.data.hints && (this.level === 3 || this.level === 28) && !n)
      msg = l.net.active[0]
        ? "Press E to leave your echo at the signal."
        : "Stop on the left diamond to send the carriage across.";
    if (
      this.data.hints &&
      (this.level === 3 || this.level === 28) &&
      n &&
      l.net.position(l.tick) === 1
    )
      msg = l.net.open
        ? this.level === 3
          ? "Jump right and press X at the peak to dash across."
          : "Press X beside your echo and steer right to the clock."
        : l.level.task;
    if (this.data.hints && this.level === 27 && n === 1)
      msg = l.net.active[1]
        ? "Press E to hold the ice bridge open."
        : "Roll right. Let go as the spring throws you toward the high diamond.";
    if (this.data.hints && this.level === 30 && !n)
      msg = this.waiting
        ? "Press Enter to start on the center diamond."
        : "Stay on the center diamond and press E to leave an echo.";
    if (this.data.hints && this.level === 30 && l.net.open)
      msg = "Drift left out of the wind. Jump from the ledge to the clock.";
    if (this.data.hints && this.level === 2)
      msg = !n
        ? l.net.active[0]
          ? "Press E to leave your echo on the diamond."
          : "Dash left with X. Leave your echo on the diamond."
        : "Ride the spring to the cog, then jump to the clock.";
    if (this.data.hints && this.level === 28 && n === 1 && !l.net.active[1])
      msg =
        "Wait on the small left ledge. Jump to the bell when the timer reads 7.5 s.";
    if (this.waiting && this.final && n >= 3 && this.data.hints)
      msg = "Jump to the right echo. Press X and steer left to the high bell.";
    if (this.data.hints && this.level === 1 && n > 0)
      msg =
        "Jump to the right cog, dash through the wall with X, then jump again.";
    if (this.data.hints && this.level === 4 && n >= 2)
      msg = "Ride up again and press X to dash through the ice.";
    if (this.data.hints && this.level === 28 && n === 2)
      msg = "Record a ride on the carriage. Stay aboard at the far end.";
    if (this.data.hints && this.final && n < 3)
      msg = [
        "Leave an echo on the left diamond.",
        "Now leave an echo on the right diamond.",
        "Jump left twice to record the low bell.",
      ][n];
    if (this.data.hints && this.level === 25) {
      msg =
        n === 0
          ? "Jump left to the outer bell and press E."
          : n === 1
            ? "Record the same jump toward the right bell."
            : l.net.open
              ? "Roll right. Jump from the last bell to the clock."
              : "Start with X to vault straight up beside your echoes.";
    }
    if (this.data.hints && this.level === 26 && n === 2)
      msg =
        "Ride with your echo. Press X near the upper plate to vault onto the cog.";
    if (this.data.hints && this.level === 27 && n === 2)
      msg = "Ride the spring and roll left. Stop by the cog and press E.";
    if (this.data.hints && this.level === 27 && n >= 3)
      msg =
        "Ride the spring. Press X beside your echo on the cog to vault left.";
    if (this.data.hints && this.final && n >= 3 && l.net.open)
      msg = "Run along the gold bridge. Dash with Shift across the last gap.";
    if (!this.data.hints && !this.waiting) msg = "";
    if (this.ttl > 0) msg = this.banner;
    if (this.mode === "replay") msg = "";
    if (this.win > 0) msg = "";
    const task = ui.querySelector(".task span") as HTMLElement;
    if (task.textContent !== msg || !task.style.display) {
      task.textContent = msg;
      task.style.display = msg ? "inline-block" : "none";
    }
  }
  resolve(at = this.world.tick) {
    const l = this.world;
    for (const e of l.events) {
      this.stage.effect(e);
      this.audio.pulse(
        e,
        e.kind === "trip" && l.level.sensors[e.id!].kind === "bell",
      );
    }
    if (l.state === "rolling") return;
    if (l.state === "won") {
      this.win = 0.001;
      if (this.mode === "play") {
        this.solved = l;
        complete(this.data, this.level, levels.length);
        this.persist();
      }
      return;
    }
    if (l.state === "end" && l.tracks.length >= MAX) {
      this.show("full");
      return;
    }
    this.stage.windBack(l, at);
    if (l.state === "lost" || this.solo) {
      this.notice(
        this.solo
          ? l.state === "end"
            ? "Time ran out. Move to try again."
            : l.hero.dead
              ? "Avoid the red thorns. Move to try again."
              : "Move to try again. H shows a hint."
          : "Missed the landing. Your echoes are safe.",
      );
      l.retry();
    } else {
      l.record();
      this.notice(
        "Echo " + l.tracks.length + " recorded. Move or press Enter to start.",
      );
    }
    this.audio.rewind();
    this.waiting = true;
    this.jump = false;
    this.skill = false;
    this.second = false;
    this.keys.clear();
    this.fraction = 0;
  }
  frame(dt: number) {
    const l = this.world,
      playing = this.mode === "play" || this.mode === "replay";
    const menu =
      this.mode === "menu" ||
      (["settings", "credits", "select"].includes(this.mode) &&
        this.back === "menu");
    const dir =
      +(this.keys.has("ArrowRight") || this.keys.has("KeyD")) -
      +(this.keys.has("ArrowLeft") || this.keys.has("KeyA"));
    if (playing) {
      this.ttl -= dt;
      if (this.win) {
        this.win += dt;
        if (this.final && this.win >= 1.8 && this.win - dt < 1.8) {
          const finale = [50, 62, 69, 74, 78, 81, 86];
          for (let i = 0; i < finale.length; i++)
            this.audio.ring(finale[i], i * 0.24, 0.09);
        }
        if (this.win > (this.final ? 3.9 : 1.32))
          this.show(this.final ? "outro" : "won");
      } else if (!this.waiting && !this.stage.rewind) {
        this.fraction += dt * HZ * (this.data.slow ? 0.7 : 1);
        while (this.fraction >= 1 && this.mode !== "full" && !this.win) {
          this.fraction--;
          l.advance(
            {
              dir,
              jump: this.jump,
              skill: this.skill,
              hold: this.keys.has("KeyX"),
              second: this.second,
              altHold:
                this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"),
            },
            this.mode === "replay" ? this.solved!.path : undefined,
          );
          this.jump = false;
          this.skill = false;
          this.second = false;
          this.resolve();
        }
      }
      if (this.mode === "play" || this.mode === "replay") this.hud();
    }
    const p = l.actors.at(-1)!;
    this.audio.update(
      menu ? 0 : l.tracks.length,
      playing && !this.win && p.ground >= 0 ? Math.abs(l.hero.vx) : 0,
      l.level.floors[p.ground]?.kind === "ice",
      !playing && !menu && this.mode !== "outro",
    );
    this.stage.draw(
      menu ? null : l,
      dt,
      this.data.low,
      this.data.still,
      this.win,
      this.final && !menu,
    );
  }
}
