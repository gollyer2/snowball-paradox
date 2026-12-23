import { Instruments, tones } from "./instruments.ts";
import {
  clamp,
  LIMIT,
  type Pulse,
  type Track,
  type Frame,
  type Level,
  type Point,
} from "./world.ts";
import { nearEcho } from "./physics.ts";
import type { Loop } from "./loop.ts";
const tau = 2 * Math.PI;
const rand = (i: number) => Math.abs(Math.sin(i * 761.1) * 1834.7) % 1;
export class Stage extends Instruments {
  rewindTracks: Track[] = [];
  rewindAt = 0;
  scenery?: { level: Level; layer: HTMLCanvasElement };
  windBack(l: Loop, at = l.tick) {
    this.rewind = 1;
    this.rewindAt = at;
    this.rewindTracks = [...l.tracks, l.path];
    this.bloom = 0;
  }
  sceneryFor(l: Loop) {
    if (this.scenery?.level === l.level) return this.scenery.layer;
    const layer = document.createElement("canvas");
    layer.width = 1280;
    layer.height = 720;
    const brush = new Instruments(layer.getContext("2d")!, this.get);
    brush.c.lineCap = "round";
    brush.c.lineJoin = "round";
    for (const f of [...l.level.floors].sort((a, b) => a.y - b.y)) {
      if (f.kind === "snow" || f.kind === "ice") brush.floor(f, l, 0);
    }
    this.scenery = { level: l.level, layer };
    return layer;
  }
  clock = 0;
  snow = 0;
  rewind = 0;
  bloom = 0;
  land = 0;
  flare = 0;
  sparks: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    col: string;
  }[] = [];
  constructor(
    c: CanvasRenderingContext2D,
    get: (k: string) => HTMLImageElement,
  ) {
    super(c, get);
    c.lineCap = "round";
    c.lineJoin = "round";
  }
  spark(x: number, y: number, n: number, col: string) {
    for (let i = 0; i < n && this.sparks.length < 200; i++) {
      const a = Math.random() * tau;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * 110,
        vy: Math.sin(a) * 110 - 50,
        life: 0.27 + Math.random() * 0.55,
        col,
      });
    }
  }
  effect(e: Pulse) {
    if (e.kind === "break")
      for (let i = -3; i <= 3; i++)
        this.spark(e.at.x, e.at.y + i * 18, 7, "#efd7ff");
    if (e.kind === "ability")
      this.spark(e.at.x, e.at.y, 18, e.id === 2 ? "#ffd585" : "#adfaff");
    if (e.kind === "bloom") this.bloom = 1;
    if (e.kind === "win") this.flare = 1;
    if (e.kind === "launch") this.spring = 1;
    if (e.kind === "land") this.land = 0.22;
    if (["trip", "land", "launch", "jump", "win"].includes(e.kind))
      this.spark(
        e.at.x,
        e.at.y + (e.kind === "trip" ? -30 : 0),
        e.kind === "win" ? 82 : 16,
        e.kind === "trip" || e.kind === "win" ? "#ffdf97" : "#e0fbff",
      );
  }
  ball(x: number, y: number, rad: number, spin: number, k: number, air = 0) {
    const c = this.c,
      t = this.clock,
      col = k ? tones[k - 1] : "#fff9cd";
    c.save();
    c.translate(x, y);
    if (!air) {
      c.fillStyle = "#0616317d";
      c.beginPath();
      c.ellipse(0, rad * 0.96, rad * 1.03, rad * 0.23, 0, 0, tau);
      c.fill();
    }
    this.glow(0, 0, rad * 2.35, col, k ? 0.56 : 0.4);
    const squash = k
      ? 0
      : Math.sin(this.land * 14) * 0.2 -
        Math.abs(air) * 0.0001 +
        Math.sin(t * 3) * 0.016;
    c.scale(1 + squash, 1 - squash);
    c.rotate(spin);
    if (rad < 30) {
      c.save();
      c.shadowColor = "#001131d6";
      c.shadowBlur = 9;
      c.shadowOffsetY = 2;
      this.disk(0, 0, rad + 1.6, "#13274dae");
      c.restore();
    }
    c.drawImage(
      this.get("orb" + k),
      -rad * 1.07,
      -rad * 1.07,
      2.14 * rad,
      2.14 * rad,
    );
    this.disk(0, 0, rad, col, k ? 1.9 : 1);
    c.restore();
    for (let j = 0; j < 4; j++) {
      const a = t * 0.65 + j * 1.6;
      this.gem(
        x + Math.cos(a) * rad * 1.24,
        y + Math.sin(a) * rad * 1.26,
        1.3 + 0.8 * Math.cos(a * 4 + t),
        col,
        col,
      );
    }
  }
  trail(track: Track, tick: number, col: string, full: boolean) {
    const c = this.c,
      end = Math.min(tick, track.length - 1);
    const from = full ? 0 : Math.max(0, end - (this.rewind ? 102 : 26));
    c.save();

    const opacity = c.globalAlpha;
    if (full || this.rewind) {
      c.beginPath();
      for (let k = from; k <= end; k += 2) c.lineTo(track[k].x, track[k].y);
      c.strokeStyle = col;
      c.globalAlpha = opacity * (full ? 0.62 : 0.5);
      c.lineWidth = 2;
      c.stroke();
    } else {
      // Taper by age so the wake fades even when it doubles back.
      for (let k = from; k < end; k += 2) {
        const p = track[k],
          q = track[Math.min(k + 2, end)];
        const v = 1 - (end - k) / 27;
        if (Math.hypot(p.x - q.x, p.y - q.y) < 0.2) continue;
        c.globalAlpha = opacity * v * v * 0.24;
        this.line(col, v * 14, p.x, p.y, q.x, q.y);
        c.globalAlpha = opacity * v * 0.74;
        this.line(col, v * 3.2, p.x, p.y, q.x, q.y);
      }
    }
    for (let k = from; k < end; k += 4) {
      const p = track[k];
      c.globalAlpha =
        opacity * (full || this.rewind ? 0.76 : 0.85 * (1 - (end - k) / 35));
      this.disk(
        p.x + rand(k) * 8,
        p.y + Math.sin(k * 57 + this.clock) * 10,
        1 + rand(k + 5) * 1.6,
        col,
      );
    }
    c.restore();
  }

  obstacles(l: Loop, p: Frame, t: number) {
    const c = this.c;
    for (const [i, b] of (l.level.blocks ?? []).entries()) {
      if (((b.lane === 2 ? p.twin : p)?.broken ?? 0) & (1 << i)) continue;
      const h = b.bottom - b.top;
      c.save();
      c.translate(b.x, b.bottom);
      if (b.glass) {
        // Facets are sized against the wall in the collision map.
        const g = c.createLinearGradient(-18, 0, 18, 0);
        ["#312358", "#8759d6", "#edbfff", "#9d62e4", "#513481"].forEach(
          (col, j) => g.addColorStop(j * 0.25, col),
        );
        c.shadowBlur = 14;
        c.shadowColor = "#bb7aff";
        this.path(
          "M-12 0 L-14 " +
            (-h + 32) +
            " L2 " +
            -h +
            " L14 " +
            (-h + 27) +
            " L10 0Z",
          g,
          "#ffdcff",
          1.6,
        );
        c.shadowBlur = 0;
        for (let y = -h + 40; y < -12; y += 46) {
          this.line("#fff3ffb0", 1.35, -12, y, 2, y + 22, 12, y + 6);
          this.line("#4b258fa1", 2, 3, y + 22, -8, y + 42);
          this.glow(0, y, 16, "#ed96ff", 0.37 + 0.24 * Math.cos(y + t * 3));
        }
        this.path(
          "M-19 0L-26 -45 -16 -37 -5 0Z M15 0 L21 -57 29 -41 22 0Z",
          "#936dd7",
          "#ffebff",
          1,
        );
        this.gem(0, -h * 0.48, 16, "#452753", "#fcedff");
        c.translate(0, -h * 0.48);
        // A mouse with the left button picked out in white.
        c.beginPath();
        c.roundRect(-6, -9, 12, 18, 6);
        c.strokeStyle = "#fff4ff";
        c.lineWidth = 1.5;
        c.stroke();
        this.line("#fff4ff", 1.3, -6, -2, 6, -2, 0, -2, 0, -9);
        this.path("M-5 -3 Q-5 -8 -1 -8 L-1 -3Z", "#fffaff");
      } else {
        const g = c.createLinearGradient(-13, 0, 14, 0);
        ["#470f32", "#ac274d", "#ff805c", "#c5314e", "#561637"].forEach(
          (col, j) => g.addColorStop(j * 0.25, col),
        );
        this.glow(0, -h / 2, 58, "#ff4141", 0.39);
        this.path(
          "M0 0 L-10 -25 L-9 " +
            (-h + 24) +
            " L0 " +
            -h +
            " L10 " +
            (-h + 24) +
            " L10 -25Z",
          g,
          "#ffcaae",
          1.8,
        );
        const n = Math.max(1, Math.floor(h / 33));
        for (let j = 0; j < n; j++) {
          c.save();
          c.translate(0, (-h * (j + 0.5)) / n);
          c.scale(j % 2 ? -1 : 1, 1);
          this.path(
            "M-4 9 Q-16 12 -23 -15 L-4 -1 8 -11 L20 13 6 6Z",
            g,
            "#ffb8a7",
            1.4,
          );
          this.gem(0, 0, 5, "#ff845f", "#ffeade");
          c.restore();
        }
      }
      c.restore();
    }
    for (const f of [
      ...l.net.floors.slice(l.level.floors.length),
      ...(p.steps ?? []),
    ]) {
      c.save();
      c.shadowBlur = 13;
      c.shadowColor = "#78e5ff";
      this.piece("ledges", [17, 879, 1223, 280], f.x - 2, f.y - 5, f.w + 4, 44);
      c.restore();
      for (let j = 0; j < 4; j++)
        this.gem(f.x + 25 + 39 * j, f.y + 12, 3, "#e1ffff", "#70d4ec");
    }
    if (
      l.level.charges &&
      p.ground < 0 &&
      !p.rope &&
      !this.rewind &&
      !l.hero.dead &&
      p.y > 110 &&
      p.y < 570 &&
      (p.steps?.length ?? 0) < l.level.charges
    ) {
      c.save();
      c.setLineDash([3, 5]);
      this.line("#d2ffffbd", 1.7, p.x - 76, p.y + 23, p.x + 76, p.y + 23);
      c.restore();
    }
    for (const a of l.level.sockets ?? []) {
      if (!l.net.anchors.includes(a)) this.halo(a, l.net.socket(p) === a, t);
    }
    for (const hook of l.net.anchors) {
      const { x, y } = hook,
        lit =
          hook === p.rope ||
          (Math.abs(p.x - x) < 265 &&
            Math.hypot(p.x - x, p.y - y) < 390 &&
            p.y - y > 40);
      const g = c.createLinearGradient(x, y - 131, x, y);
      g.addColorStop(0, "#ffdc9600");
      g.addColorStop(1, "#eaae51");
      c.fillStyle = g;
      c.fillRect(x - 2, y - 131, 4, 126);
      this.gem(x, y - 39, 7, "#685132");
      if (lit) this.glow(x, y, 66, "#ffb730", 0.62);
      this.disk(x, y, 21, "#16162ed9");
      this.disk(x, y, 21, "#743f23", 8);
      this.disk(x, y, 21, "#efb358", 5);
      this.disk(x, y, 20, "#ffedab", 2);
      this.disk(x, y, 14, lit ? "#fff4bf" : "#a26443", 2);
      this.gem(x, y, 8, lit ? "#ffe998" : "#60b6de");
      for (let j = 0; j < 4; j++)
        this.gem(
          x + 22 * Math.cos((j * tau) / 4),
          y + 22 * Math.sin((j * tau) / 4),
          4,
          "#73e0ed",
        );
    }
    if (l.level.skill === "vault" && !p.vault && !this.rewind) {
      for (const q of l.actors.slice(0, -1)) {
        if (!nearEcho(p, q)) continue;
        this.line("#ffe495c7", 2.5, p.x, p.y, q.x, q.y);
        this.glow(q.x, q.y, 51, "#ffc334", 0.42);
        this.disk(q.x, q.y, 29 + 3 * Math.sin(t * 4), "#ffe6a9c5", 2);
      }
    }
  }
  halo(a: Point, ready: boolean, t: number) {
    const c = this.c;
    const col = ready ? "#fff2bb" : "#ffe6ac";
    c.save();
    c.translate(a.x, a.y);
    this.glow(0, 0, 114, ready ? "#ffac29" : "#ffdc86", ready ? 0.75 : 0.32);
    c.save();
    c.setLineDash([2, 10]);
    this.disk(0, 0, 118, ready ? col : "#ffedb9a1", ready ? 3.5 : 2);
    c.restore();
    for (let i = 0; i < 8; i++) {
      const u = t * 0.22 + (i * tau) / 8;
      this.gem(118 * Math.cos(u), 118 * Math.sin(u), ready ? 6 : 3, col, col);
    }
    this.disk(0, 0, 21, "#142441dd");
    this.disk(0, 0, 21, col, 2.5);
    c.fillStyle = col;
    c.font = "800 21px Manrope";
    c.textAlign = "center";
    c.fillText("C", 0, 7);
    c.restore();
  }
  preview(l: Loop) {
    const c = this.c;
    // Show the future of each recording while waiting to move.
    for (const [i, track] of l.tracks.entries()) {
      for (const twin of l.level.twin ? [false, true] : [false]) {
        const end = track.at(-1)!;
        const target = twin ? end.twin! : end;
        c.save();
        c.setLineDash([3, 8]);
        c.beginPath();
        for (let j = l.tick; j < track.length; j += 3) {
          const p = twin ? track[j].twin! : track[j];
          c.lineTo(p.x, p.y);
        }
        c.lineWidth = 2.5;
        c.strokeStyle = tones[i];
        c.globalAlpha = 0.76;
        c.stroke();
        c.restore();
        if (!end.ring) {
          this.disk(target.x, target.y, 14, "#0b2145dc");
          this.disk(target.x, target.y, 14, tones[i], 1.6);
          c.save();
          c.fillStyle = tones[i];
          c.textAlign = "center";
          c.font = "800 15px Manrope";
          c.fillText(String(i + 1), target.x, target.y + 5);
          c.restore();
        }
      }
    }
  }
  power(p: Frame, t: number) {
    if (p.rope) {
      const a = p.rope;
      this.line("#432933", 6, a.x, a.y, p.x, p.y);
      this.line("#c68d41", 4, a.x, a.y, p.x, p.y);
      this.line("#fff8cf", 1.7, a.x, a.y, p.x, p.y);
      for (let j = 1; j <= 6; j++) {
        const d = j / 7;
        this.disk(a.x + (p.x - a.x) * d, a.y + (p.y - a.y) * d, 2.4, "#ffdf89");
      }
    }
    if (p.flipped) {
      this.glow(p.x, p.y, 51, "#d07aff", 0.47);
      this.line(
        "#f9eaff",
        2,
        p.x - 6,
        p.y + 35,
        p.x,
        p.y + 30,
        p.x + 6,
        p.y + 35,
      );
    }
    if (p.dash || p.vault) {
      this.glow(p.x, p.y, 62, p.dash ? "#c183ff" : "#ffdc80", 0.5);
      this.disk(
        p.x,
        p.y,
        26,
        p.dash ? "#f2ceff" : "#fff7b2",
        2,
        t * 9,
        t * 9 + 4,
      );
    }
  }
  draw(
    l: Loop | null,
    dt: number,
    low: boolean,
    still: boolean,
    win: number,
    final: boolean,
    planning: boolean,
  ) {
    const c = this.c;
    this.clock += dt;
    const t = this.clock;
    this.snow +=
      dt *
      (still
        ? 0.22
        : this.rewind || (final && win > 0)
          ? -2
          : this.bloom > 0.5
            ? 0
            : 1);
    this.rewind = Math.max(0, this.rewind - dt * 2.45);
    if (!this.rewind && this.rewindTracks.length) this.rewindTracks = [];
    this.bloom = Math.max(0, this.bloom - dt * 0.9);
    this.spring = Math.max(0, this.spring - dt * 2.35);
    this.land = Math.max(0, this.land - dt);
    this.flare = Math.max(0, this.flare - dt * 0.82);
    const view = still ? 0 : ((l?.actors.at(-1)?.x ?? 640) - 640) / 640;
    const zoom = still
      ? 1
      : 1 +
        (final ? 0.065 * (1 - clamp(win / 3, 0, 1)) : 0) +
        0.025 * Math.sin(this.rewind * Math.PI);
    c.save();
    c.translate(640, 360);
    c.scale(zoom, zoom);
    c.translate(-640, -360);
    const art = l?.level.art ?? 0;
    c.drawImage(this.get("winter" + art), -18 - view * 13, -10, 1316, 740);
    if (l) {
      const dawn = final ? clamp((win - 1.05) / 2.25, 0, 1) : 0;
      c.save();
      c.globalAlpha = 1 - dawn * 0.88;
      const g = c.createLinearGradient(0, 0, 0, 720);
      g.addColorStop(0, "#05132bde");
      g.addColorStop(0.24, "#0e245225");
      g.addColorStop(0.52, "#11223e52");
      g.addColorStop(1, "#0a1c39dc");
      c.fillStyle = g;
      c.fillRect(0, 0, 1280, 720);
      if (final) {
        c.save();
        c.globalAlpha *= (0.15 + Math.min(win * 0.14, 0.38)) * (1 - dawn);
        this.dial(
          620 + view * 13,
          344,
          222,
          win ? t * 1.2 : (l.tick * tau) / LIMIT,
          "#ffdf99",
        );
        c.restore();
      }
      if (art >= 9) {
        const warm = art === 12 || art === 9;
        for (let i = 0; i < (low ? 14 : 40); i++) {
          const phase = (rand(i + 156) + this.snow * 0.084) % 1;
          const x = 1280 * rand(i + 99) + Math.sin(phase * 6 + i * 11) * 30;
          const y = 610 - phase * (art === 11 ? 530 : 470);
          c.save();
          c.globalAlpha *=
            Math.sin(phase * Math.PI) * (0.6 + 0.35 * Math.cos(i + t * 2));
          this.glow(x, y, 9 + 7 * rand(i), warm ? "#ff9023" : "#53ebff", 0.5);
          this.gem(x, y, 2, warm ? "#ffdf99" : "#edffff", "#fff7dc");
          c.restore();
        }
      }
      c.restore();
      if (final && win > 0) {
        this.glow(590, 239, 420, "#ffb35a", Math.min(0.5, win / 5));
        for (let i = 0; i < 60 * dawn; i++) {
          const x = 664 + rand(i + 8) * 379,
            y = 468 - (x - 664) * 0.35 + rand(i + 39) * 110;
          this.glow(x, y, 9 + 4 * Math.sin(i + t * 2), "#ffb043", 0.65);
          this.disk(x, y, 1.3, "#fff8c6");
        }
      }
      c.save();
      c.globalAlpha = 1 - dawn;
      if (!still) c.translate(0, dawn * dawn * 135);
      const { level, tick } = l;
      c.drawImage(this.sceneryFor(l), 0, 0);
      for (const f of level.floors)
        if (f.kind !== "snow" && f.kind !== "ice") this.floor(f, l, t);
      for (const m of level.machines) this.device(m, l, t);
      this.door(l, t);
      if (level.twin) this.door(l, t, true);
      level.sensors.forEach((s, i) => this.sensor(s, i, l, t));
      const backwards = this.rewind > 0 && !still && !!this.rewindTracks.length;
      const k = backwards ? Math.floor(this.rewindAt * this.rewind) : tick;
      const count = backwards ? this.rewindTracks.length - 1 : l.tracks.length;
      const live = backwards ? this.rewindTracks[count]?.[k] : l.path[k];
      if (live) this.obstacles(l, live, t);
      if (planning && !backwards && !win) this.preview(l);
      for (let j = 0; j <= count; j++) {
        const hero = j === count,
          track = backwards
            ? this.rewindTracks[j]
            : hero
              ? l.path
              : l.tracks[j],
          p = track[k];
        if (!p) continue;
        if (p.ring) {
          this.glow(p.ring.x, p.ring.y, 42, tones[j], 0.7);
          this.disk(p.ring.x, p.ring.y, 11, tones[j], 2.5);
          continue;
        }
        c.save();
        if (!hero) c.globalAlpha *= 0.78;
        this.power(p, t);
        if (p.twin) {
          const q = p.twin;
          this.ball(
            q.x,
            q.y,
            hero ? 20 : 17,
            q.spin,
            hero ? 1 : j + 1,
            q.ground < 0 ? q.vy : 0,
          );
          if (!hero) this.disk(q.x, q.y, 22, tones[j], 1.7);
          if (q.parked) {
            this.disk(q.x, q.y, 26, "#90f9ff", 2.5);
            this.line("#ddffff", 3, q.x - 3, q.y - 41, q.x - 3, q.y - 33);
            this.line("#ddffff", 3, q.x + 3, q.y - 41, q.x + 3, q.y - 33);
          }
        }
        if (k > 0)
          this.trail(
            track,
            k,
            hero ? (p.dash ? "#ebbbff" : "#fff5ce") : tones[j],
            !!win,
          );
        this.ball(
          p.x,
          p.y,
          19 + (hero ? Math.min(1, tick / 200) : 0),
          p.spin,
          hero ? 0 : j + 1,
          p.ground < 0 ? p.vy : 0,
        );
        if (!hero && k > 0)
          this.disk(
            p.x,
            p.y,
            22,
            tones[j],
            1.2,
            -1.57,
            -1.57 + (tau * (j + 1)) / 6,
          );
        c.restore();
      }
      if (!win && tick === 0 && !backwards) {
        const { x } = l.path[0],
          y = l.path[0].y + 19,
          dy = still ? 0 : Math.sin(t * 3) * 3;
        this.line(
          "#fff0bc",
          3,
          x - 7,
          y - 59 + dy,
          x,
          y - 53 + dy,
          x + 7,
          y - 59 + dy,
        );
      }
      for (let i = 0; i < 2; i++) {
        c.save();
        c.translate(i ? 1280 : 0, 720);
        c.scale(i ? -1 : 1, 1);
        c.drawImage(this.get("sprigs"), -88 + view * 19, -142, 314, 207);
        c.restore();
      }
      c.restore();
      if (dawn > 0) {
        const ease = dawn * dawn * (3 - 2 * dawn);
        c.save();
        c.globalAlpha = ease;
        for (let i = 0; i < l.actors.length; i++) {
          const actor = l.actors[i];
          const a = (tau * i) / l.actors.length + (still ? 0 : t * 0.39);
          const x = (1 - ease) * actor.x + ease * (932 + Math.cos(a) * 150);
          const y = (1 - ease) * actor.y + ease * (290 + Math.sin(a) * 67);
          this.glow(x, y, 40, "#ffefb5", 0.5);
          this.ball(x, y, 16 - ease * 5, a, i === l.tracks.length ? 0 : i + 1);
        }
        c.restore();
      }
    } else {
      const x = 926 + (still ? 0 : Math.sin(t * 0.56) * 22);
      this.ball(x, 591 - (x - 926) * 0.16, 42, (x - 926) / 42, 0);
      this.glow(1145, 287, 100, "#ffa52c", 0.19 + Math.sin(t * 2) * 0.04);
    }
    for (let j = 0; j < (low ? 55 : 172); j++) {
      const r = rand(j + 64),
        s =
          (this.snow * 19 * (0.6 + r * 2) + rand(j + 43) * 745 + 7450000) % 745;
      const x = rand(j + 12) * 1320 + Math.sin(this.snow * 0.52 + j) * 25 - 20;
      this.disk(x, s - 14, r * r * 2 + 0.48, j % 4 ? "#e7faff93" : "#ffffffd6");
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += dt * 180;
      p.life -= dt;
      if (p.life <= 0) this.sparks.splice(i, 1);
      else if (!low || i % 3 === 0) this.disk(p.x, p.y, 2.85 * p.life, p.col);
    }
    if (this.rewind || this.bloom || this.flare) {
      const u = Math.max(this.rewind, this.bloom, this.flare),
        hue = this.rewind ? "#a1eeff" : "#ffdf97";
      c.save();
      c.globalAlpha = u * (this.rewind || this.flare ? 0.44 : 0.21);
      const r = still ? 210 : 65 + (1 - u) * 760;
      if (this.rewind || this.flare) this.dial(640, 342, r, u * tau, hue);
      this.glow(640, 342, 780, hue, 0.45);
      if (this.rewind && !still)
        this.glow(u * 1500 - 100, 350, 430, "#a5eaff", 0.75);
      c.restore();
    }
    c.restore();
  }
}
