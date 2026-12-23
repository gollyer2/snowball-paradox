import { Walkthrough } from "./walkthrough.ts";
import { Practice, topics } from "./practice.ts";
import { drawLesson, lessonView, markers } from "./trainer.ts";
import {
  controlBar,
  handbook,
  key,
  unavailable,
  updateBar,
} from "./controls.ts";
import { Loop } from "./loop.ts";
import { levels, chapters } from "./levels.ts";
import { Stage } from "./stage.ts";
import { tones } from "./instruments.ts";
import { Choir } from "./choir.ts";
import {
  MAX,
  LIMIT,
  HZ,
  bindings,
  skillKeys,
  supports,
  type Skill,
  type Control,
} from "./world.ts";
import { save, restore, defaults, complete, MAIN, marked } from "./save.ts";
import { nearEcho } from "./physics.ts";
import { guidance } from "./guidance.ts";
import { SwingInput, releaseCue } from "./swing.ts";
import { overlaps } from "./signals.ts";
type Page =
  | "menu"
  | "play"
  | "pause"
  | "hint"
  | "demo"
  | "practice"
  | "settings"
  | "credits"
  | "basics"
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
const timeLeft = (tick: number) =>
  (Math.ceil((LIMIT - tick) / 6) / 10).toFixed(1) + " s";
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
  pressed = new Set<Skill>();
  rewinding = false;
  rescue?: Control[];
  book = 0;
  get extra() {
    return this.level >= MAIN;
  }
  get label() {
    return this.extra
      ? "Archive " + (this.level === MAIN ? "A" : "B")
      : "Memory " + num(this.level + 1);
  }
  demo?: Walkthrough;
  practice?: Practice;
  returning = false;
  swing = new SwingInput();
  swingPointer?: number;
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
    const field = document.getElementById("stage")!;
    field.addEventListener(
      "pointerdown",
      (e) => {
        if (
          e.button !== 0 ||
          !e.isPrimary ||
          (e.target as Element).closest("button,input")
        )
          return;
        if (this.practice) {
          this.practice.act("MouseLeft");
          return;
        }
        if (this.mode !== "play" || this.win || this.rewinding) return;
        this.audio.unlock(this.data);
        if (!this.requestSwing()) return;
        this.swingPointer = e.pointerId;
        field.setPointerCapture(e.pointerId);
        this.keys.add(bindings.swing.code);
      },
      { signal },
    );
    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.swingPointer) return;
      this.swingPointer = undefined;
      this.keys.delete(bindings.swing.code);
    };
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener("pointercancel", release, { signal });
    field.addEventListener("lostpointercapture", release, { signal });
    window.addEventListener("keydown", (e) => this.down(e), { signal });
    window.addEventListener(
      "keyup",
      (e) => {
        this.keys.delete(e.code);
        if (e.code === "KeyZ") this.rewinding = false;
      },
      {
        signal,
      },
    );
    window.addEventListener(
      "blur",
      () => {
        this.keys.clear();
        this.jump = false;
        this.pressed.clear();
        if (this.demo) this.demo.paused = true;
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
    this.rewinding = false;
    this.motion();
    this.keys.clear();
    this.swing.reset();
    this.swingPointer = undefined;
    this.jump = false;
    this.pressed.clear();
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
            : b("new", "Start Game", true)) +
          b("basics", "How to play") +
          b("select", "Level Select") +
          b("settings", "Settings") +
          b("credits", "Credits") +
          "</nav></section>";
        break;
      case "basics":
        html = sheet("How to play", handbook() + back);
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
        const box = (
          k: "slow" | "still" | "low" | "hints" | "lessons",
          name: string,
        ) =>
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
            box("lessons", "Practice new mechanics first") +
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
            b("basics", "How to play") +
            b("settings", "Settings") +
            b("menu", "Main menu"),
        );
        break;
      case "hint":
        html = sheet(
          this.world.level.name,
          '<div class="objective">' +
            this.world.level.task +
            "</div>" +
            '<ol class="plan">' +
            this.world.level.hint
              .map(
                (line, i) =>
                  "<li><b>Loop " +
                  (i + 1) +
                  "</b><span>" +
                  line.replace(
                    /\b(A|D|E|F|Q|S|V|W|Space|Shift|Enter|left click)\b/g,
                    "<strong>$1</strong>",
                  ) +
                  "</span></li>",
              )
              .join("") +
            '</ol><div class="practice">Hold Z to rewind · R retries this loop · Backspace removes the last echo</div>' +
            b("resume", "Resume", true) +
            b("demo", "Watch solution"),
        );
        break;
      case "practice":
        html = lessonView(this.practice!, this.returning);
        break;
      case "demo":
        html =
          '<div class="head"><div><div class="small">Walkthrough</div><div class="name">' +
          this.world.level.name +
          "</div></div>" +
          '<div class="time"><strong id="step"></strong><div id="pace"></div></div>' +
          '<div class="corner">' +
          b("demoPause", "Pause") +
          b("demo", "Restart") +
          b("return", "Return to puzzle") +
          "</div></div>" +
          '<div class="task demonstration"><span id="cue"></span></div>' +
          '<div class="controls">' +
          b("demoPause", key("Space", "Pause or resume")) +
          b("return", key("Esc", "Return to puzzle")) +
          "</div>";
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
            : this.label + " · " + (n + (n === 1 ? " echo" : " echoes"))) +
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
          (page === "play"
            ? b("learn", "Practice · T") + b("hint", "Hint · H")
            : b("skip", "End replay")) +
          b("pause", "Ⅱ") +
          "</div></div>" +
          (page === "play" && this.world.level.sockets
            ? '<div id="ropeCue" hidden></div>'
            : "") +
          '<div id="landmarks"></div><div class="task"><span></span></div><div class="controls' +
          (page === "play" ? " fixed" : "") +
          '">' +
          (page === "play" ? controlBar() : b("skip", "Enter · End replay")) +
          "</div>";
        break;
    }
    ui.innerHTML = html;
    ui.querySelector('[data-action="pause"]')?.setAttribute(
      "aria-label",
      "Pause",
    );
    if (this.practice) drawLesson(this.practice);
    if (page === "play" || page === "replay") this.hud();
  }
  start(i: number) {
    this.level = i;
    this.practice = undefined;
    this.rescue = undefined;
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
    if (this.data.lessons && topics(i) & ~this.data.learned) this.teach(false);
    else this.show("play");
  }
  teach(returning: boolean) {
    this.returning = returning;
    this.practice = new Practice(this.level);
    this.stage.sparks = [];
    this.stage.rewind = 0;
    this.stage.bloom = 0;
    this.show("practice");
  }
  leaveLesson() {
    this.data.learned |= topics(this.level);
    this.persist();
    this.practice = undefined;
    this.stage.sparks = [];
    this.stage.rewind = 0;
    this.stage.bloom = 0;
    this.waiting = true;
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
    if (this.practice) {
      if (id === "leaveLesson") this.leaveLesson();
      else if (id === "repeatLesson") this.teach(this.returning);
      else if (id === "skipLevel") {
        this.practice = undefined;
        this.action("skipLevel");
      }
      return;
    }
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
      case "learn":
        this.teach(true);
        break;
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
      case "basics":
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
      case "demo":
        this.demo = new Walkthrough(this.level);
        this.stage.sparks = [];
        this.stage.rewind = 0;
        this.stage.bloom = 0;
        this.stage.flare = 0;
        this.show("demo");
        break;
      case "demoPause":
        if (this.demo?.done) this.action("demo");
        else if (this.demo) this.demo.paused = !this.demo.paused;
        break;
      case "return":
        this.demo = undefined;
        this.stage.sparks = [];
        this.stage.flare = 0;
        this.stage.bloom = 0;
        this.stage.spring = 0;
        this.waiting = true;
        this.show("play");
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
        this.rescue = undefined;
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
        if (this.stage.rewind || this.rewinding) return;
        this.rescue = undefined;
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
  get swingHeld() {
    return this.keys.has(bindings.swing.code) || this.keys.has("KeyW");
  }
  requestSwing() {
    if (!supports(this.world.level, "swing")) {
      this.notice(unavailable(this.world, "swing"));
      return false;
    }
    if (!this.swing.start(this.world)) {
      const { net, hero } = this.world;
      this.notice(
        net.socket(this.world.actors.at(-1)!)
          ? "Press E now to turn the dotted halo into a gold ring."
          : !net.anchors.length
            ? "Dotted halos can’t carry you yet. Jump into one and press E to make a ring."
            : hero.ground < 0 &&
                this.world.level.sockets?.some((a) => !net.anchors.includes(a))
              ? "Jump or swing into the next dotted halo. Press E to make it a ring."
              : "No gold ring ahead. Press R to retry with your rings intact.",
      );
      return false;
    }
    this.use("swing");
    return true;
  }
  use(name: Skill) {
    this.waiting = false;
    this.ttl = 0;
    this.pressed.add(name);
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
    if (this.practice) {
      if (
        k === "Escape" ||
        k === "KeyT" ||
        (this.practice.done && k === "Enter")
      )
        this.leaveLesson();
      else if (k === "KeyN") this.action("skipLevel");
      else if (k === "KeyR") this.teach(this.returning);
      else this.practice.act(k);
      return;
    }
    if (this.demo) {
      if (k === "Escape" || k === "KeyH") this.action("return");
      else if (k === "Space" || k === "Enter") this.action("demoPause");
      return;
    }
    if (k === "Escape") {
      if (["play", "replay"].includes(this.mode)) this.pause();
      else if (["pause", "hint"].includes(this.mode)) this.action("resume");
      else if (["credits", "settings", "select", "basics"].includes(this.mode))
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
      else if (k === "KeyT") this.action("learn");
      else if (k === "KeyE") this.action("finish");
      else if (k === "KeyW" && !this.rewinding) {
        if (this.requestSwing()) this.keys.add(k);
      } else if (k === "KeyZ") {
        const l = this.world;
        if (!l.tick && this.rescue) {
          l.inputs = this.rescue;
          l.seek(this.rescue.length - 32);
          this.stage.rewind = 0;
          this.rescue = undefined;
        }
        this.keys.clear();
        this.swing.reset();
        this.swingPointer = undefined;
        this.pressed.clear();
        this.jump = false;
        this.waiting = true;
        this.fraction = 0;
        this.rewinding = true;
        this.stage.sparks = [];
        this.stage.bloom = 0;
        this.stage.spring = 0;
        this.ttl = 0;
      } else if (!this.rewinding) {
        const action = skillKeys.get(k);
        if (action) {
          const why = unavailable(this.world, action);
          if (
            why &&
            !(action === "twin" && this.world.twin) &&
            !(
              action === "flip" &&
              supports(this.world.level, action) &&
              !this.waiting
            ) &&
            !(action === "dash" && !this.waiting)
          ) {
            this.notice(why);
            return;
          }
          this.use(action);
          this.keys.add(k);
        } else if (
          [
            "ArrowLeft",
            "ArrowRight",
            "KeyA",
            "KeyD",
            "Space",
            "Enter",
          ].includes(k)
        ) {
          this.keys.add(k);
          this.waiting = false;
          this.ttl = 0;
          if (k === "Space") this.jump = true;
        }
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
  ropeHud(l: Loop, message: string) {
    const tag = document.getElementById("ropeCue");
    const key = document.getElementById("swingKey");
    if (!tag || !key) return message;
    const p = l.actors.at(-1)!;
    const socket = l.net.socket(p);
    const ready = this.swing.available(l);
    const target = this.swing.target;
    const active = target && p.rope;
    const auto = !this.swingHeld || this.swing.next;
    const release = active && !auto && releaseCue(l, p);
    const halo = l.level.sockets?.find((a) => !l.net.anchors.includes(a));
    const location = socket ?? target ?? ready ?? halo;
    const state = socket
      ? "pin"
      : release
        ? "release"
        : active
          ? "attached"
          : target
            ? "approach"
            : ready
              ? "ready"
              : "empty";
    key.dataset.state = state;
    tag.hidden =
      !location ||
      !!this.win ||
      this.rewinding ||
      !!this.stage.rewind ||
      !this.data.hints;
    if (location && !tag.hidden) {
      tag.style.left = location.x / 12.8 + "%";
      tag.style.top = (location.y - 54) / 7.2 + "%";
      tag.dataset.state = state;
      const label = socket
        ? "E · Pin ring"
        : release
          ? "Release now"
          : active
            ? this.swing.next
              ? "Next ring queued"
              : "Swinging"
            : target
              ? "Catching ring…"
              : ready
                ? "Click to swing"
                : "Jump in + E";
      if (tag.textContent !== label) tag.textContent = label;
    }
    if (!this.data.hints || !target || socket) return message;
    if (this.swing.next)
      return this.level === 14
        ? "Second swing queued. Tap Shift at the wall after the rope releases."
        : "Second swing queued. You’ll catch the next ring as you fly across.";
    if (
      !active &&
      target === l.level.sockets?.[1] &&
      this.level === 14 &&
      !p.broken
    )
      return "Second swing queued. Tap Shift at the violet wall to break through.";
    if (!active) return "Rolling to the ring automatically. No jump needed.";
    if (auto) {
      if (ready) return "Click again now to queue the next ring.";
      if (halo)
        return this.level === 14
          ? "Swinging automatically. Dash with Shift at the wall, then press E inside the halo."
          : "Swinging automatically. Press E inside the second halo.";
      if (l.level.charges)
        return "Auto swing. After release, tap F near the peak to make ice.";
      return "Swinging automatically. The rope will release on the way up.";
    }
    if (!release) return "Keep holding until the ring says “Release now”.";
    return this.keys.has("KeyW") ? "Release W now to fly forward." : message;
  }
  hud() {
    const l = this.world,
      n = l.tracks.length;
    if (this.mode === "play") {
      const landmark = document.getElementById("landmarks")!;
      const on =
        this.data.hints &&
        this.waiting &&
        !l.tick &&
        !this.stage.rewind &&
        !this.win;
      if (on && !landmark.firstChild) landmark.innerHTML = markers(l);
      else if (!on && landmark.firstChild) landmark.replaceChildren();
      const direction =
        this.keys.has("KeyA") || this.keys.has("ArrowLeft")
          ? "A"
          : this.keys.has("KeyD") || this.keys.has("ArrowRight")
            ? "D"
            : "";
      updateBar(
        l,
        [...this.keys].map(
          (k) => skillKeys.get(k) ?? (k === "Space" ? "jump" : ""),
        ),
        direction,
      );
    }
    const read = document.getElementById("read")!;
    const timeLabel = timeLeft(l.tick);
    if (read.textContent !== timeLabel) read.textContent = timeLabel;
    read.style.color = l.tick > 480 ? "#ffd18d" : "";
    const echo = document.getElementById("echo")!,
      p = l.actors.at(-1)!,
      count = n + (n === 1 ? " echo" : " echoes");
    const stat = l.level.charges
      ? l.level.charges - (p.steps?.length ?? 0) + " ice"
      : l.level.twin
        ? p.twin?.parked
          ? "Blue held"
          : l.level.twin.mirror
            ? "Mirrored"
            : "Parallel"
        : l.level.skill === "flip"
          ? l.net.active.filter(Boolean).length +
            " / " +
            l.level.sensors.length +
            (l.level.sensors.length === 1 ? " star" : " stars")
          : l.level.skill === "swing"
            ? l.net.socket(p)
              ? "E · Pin"
              : p.rope
                ? releaseCue(l, p) && this.swingHeld && !this.swing.next
                  ? this.keys.has("KeyW")
                    ? "Release W"
                    : "Release mouse"
                  : "Swinging"
                : l.net.anchors.length +
                  (l.net.anchors.length === 1 ? " ring" : " rings")
            : l.level.skill === "vault" &&
                !p.vault &&
                l.actors.slice(0, -1).some((q) => nearEcho(p, q))
              ? "V ↟"
              : "";
    const label = stat ? count + "  ·  " + stat : count;
    if (echo.textContent !== label) echo.textContent = label;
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
        if (
          tr[j].ring ||
          tr[j].steps?.length ||
          l.level.sensors.some((s) => overlaps(tr[j], s))
        )
          c.fillRect(j, 19 + i * 6, 4, 4);
    });
    let msg = guidance(l, this.level, this.waiting, this.data.hints);
    if (this.ttl > 0) msg = this.banner;
    if (l.level.sockets) msg = this.ropeHud(l, msg);
    if (this.rewinding) msg = "Rewinding · Release Z to stop time.";
    else if (this.waiting && l.tick > 0)
      msg = l.net.socket(p)
        ? "Time paused · Press E to pin the ring."
        : "Time paused · Act or press Enter to continue. E saves this path.";
    if (this.mode === "replay") msg = "";
    if (this.win > 0) msg = "";
    const task = ui.querySelector(".task span") as HTMLElement;
    if (task.textContent !== msg || !task.style.display) {
      task.textContent = msg;
      task.style.display = msg ? "inline-block" : "none";
    }
  }
  effect(l: Loop, e: Loop["events"][number]) {
    this.stage.effect(e);
    this.audio.pulse(
      e,
      e.kind === "trip" && l.level.sensors[e.id!].kind === "bell",
    );
  }
  resolve(at = this.world.tick) {
    const l = this.world;
    for (const e of l.events) this.effect(l, e);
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
    if (l.state === "lost") {
      this.rescue = l.inputs;
      this.notice(
        this.level === 12 && l.net.open && this.data.hints
          ? "Both bells rang. Hold Z to rewind and let go just past the red tip."
          : "Hold Z to rewind the fall, or move to retry. Your echoes are safe.",
      );
      l.retry();
    } else {
      this.rescue = undefined;
      l.record();
      const saved = l.tracks.at(-1)!.at(-1)!;
      this.notice(
        l.level.sockets && this.data.hints
          ? guidance(l, this.level, true, true)
          : saved.ring
            ? "Ring ready. Click or tap W to swing."
            : saved.steps?.length
              ? "Ice saved. Your next loop starts on this shelf."
              : "Echo " +
                l.tracks.length +
                " recorded. Move or press Enter to start.",
      );
    }
    this.audio.rewind();
    this.waiting = true;
    this.jump = false;
    this.swing.reset();
    this.swingPointer = undefined;
    this.pressed.clear();
    this.keys.clear();
    this.fraction = 0;
  }
  drawDemo(d: Walkthrough, dt: number) {
    const l = d.world;
    d.update(dt, (e) => this.effect(l, e));
    const set = (selector: string, content: string) => {
      const el = ui.querySelector(selector)!;
      if (el.textContent !== content) el.textContent = content;
    };
    set("#step", "Loop " + (d.step + 1) + " / " + d.takes.length);
    set(
      "#pace",
      d.done
        ? "Solution complete"
        : timeLeft(l.tick) +
            (d.last ? " · Reach the clock" : " · Record an echo"),
    );
    set("#cue", d.instruction);
    set(
      ".corner [data-action=demoPause]",
      d.done ? "Replay" : d.paused ? "Resume" : "Pause",
    );
    this.stage.draw(
      l,
      dt,
      this.data.low,
      this.data.still,
      0,
      this.final,
      d.paused,
    );
    this.audio.update(l.tracks.length, 0, false, d.paused || d.done);
  }
  frame(dt: number) {
    if (this.practice) {
      const p = this.practice;
      p.update(dt, (e) => this.effect(p.world, e));
      drawLesson(p);
      this.stage.draw(
        p.world,
        dt,
        this.data.low,
        this.data.still,
        0,
        false,
        false,
      );
      this.audio.update(p.loop, 0, false, !p.running);
      return;
    }
    if (this.demo) {
      this.drawDemo(this.demo, dt);
      return;
    }
    const l = this.world,
      playing = this.mode === "play" || this.mode === "replay";
    const menu =
      this.mode === "menu" ||
      (["settings", "credits", "select", "basics"].includes(this.mode) &&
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
      } else if (this.rewinding) {
        this.fraction += dt * HZ * 1.6;
        const ticks = Math.floor(this.fraction);
        this.fraction -= ticks;
        if (ticks > 0 && l.tick > 0) l.seek(l.tick - ticks);
      } else if (!this.waiting && !this.stage.rewind) {
        this.rescue = undefined;
        this.fraction += dt * HZ * (this.data.slow ? 0.7 : 1);
        while (this.fraction >= 1 && this.mode !== "full" && !this.win) {
          this.fraction--;
          l.advance(
            {
              ...this.swing.input(l, dir, this.swingHeld),
              jump: this.jump,
              dash: this.pressed.has("dash"),
              flip: this.pressed.has("flip"),
              twin: this.keys.has(bindings.twin.code),
              vault: this.pressed.has("vault"),
              build: this.pressed.has("build"),
            },
            this.mode === "replay" ? this.solved!.path : undefined,
          );
          this.jump = false;
          this.pressed.clear();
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
      this.waiting && this.mode === "play",
    );
  }
}
