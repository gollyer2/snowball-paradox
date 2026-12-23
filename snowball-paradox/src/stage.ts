import { Instruments, tones } from "./instruments.ts";
import { clamp, LIMIT, type Pulse, type Track } from "./world.ts";
import type { Loop } from "./loop.ts";
const tau = 2 * Math.PI;
const rand = (i: number) => Math.abs(Math.sin(i * 761.1) * 1834.7) % 1;
export class Stage extends Instruments {
  rewindTracks: Track[] = [];
  rewindAt = 0;
  scenery?: { art: number; layer: HTMLCanvasElement };
  windBack(l: Loop, at = l.tick) {
    this.rewind = 1;
    this.rewindAt = at;
    this.rewindTracks = [...l.tracks, l.path];
    this.bloom = 0;
  }
  sceneryFor(l: Loop) {
    if (this.scenery?.art === l.level.art) return this.scenery.layer;
    const layer = document.createElement("canvas");
    layer.width = 1280;
    layer.height = 720;
    const brush = new Instruments(layer.getContext("2d")!, this.get);
    brush.c.lineCap = "round";
    brush.c.lineJoin = "round";
    for (const f of [...l.level.floors].sort((a, b) => a.y - b.y)) {
      if (f.kind === "snow" || f.kind === "ice") brush.floor(f, l, 0);
    }
    this.scenery = { art: l.level.art, layer };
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
  draw(
    l: Loop | null,
    dt: number,
    low: boolean,
    still: boolean,
    win: number,
    final: boolean,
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
      level.sensors.forEach((s, i) => this.sensor(s, i, l, t));
      const backwards = this.rewind > 0 && !still && !!this.rewindTracks.length;
      const k = backwards ? Math.floor(this.rewindAt * this.rewind) : tick;
      const count = backwards ? this.rewindTracks.length - 1 : l.tracks.length;
      for (let j = 0; j <= count; j++) {
        const hero = j === count,
          track = backwards
            ? this.rewindTracks[j]
            : hero
              ? l.path
              : l.tracks[j],
          p = track[k];
        if (!p) continue;
        if (k > 0) this.trail(track, k, hero ? "#fff5ce" : tones[j], !!win);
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
      }
      if (!win && tick === 0 && !backwards) {
        const { x, y } = level.spawn,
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
