import {
  carriage,
  clamp,
  gravity,
  HZ,
  launchRise,
  launchSpeed,
  R,
} from "./world.ts";
import type { Surface, Sensor, Device } from "./world.ts";
import { overlaps } from "./signals.ts";
import type { Loop } from "./loop.ts";
export const tones = [
  "#86f5ff",
  "#dab1ff",
  "#ffbf82",
  "#80ffcd",
  "#ffb9eb",
  "#adcaff",
];
const brass = "#eac27d",
  gold = "#ffdf93",
  blue = "#102940",
  ice = "#c9faff",
  tau = 2 * Math.PI;
const noise = (i: number) => Math.abs(Math.sin(i * 42.18) * 352.4) % 1;
export class Instruments {
  c: CanvasRenderingContext2D;
  get: (k: string) => HTMLImageElement;
  spring = 0;
  constructor(
    c: CanvasRenderingContext2D,
    get: (k: string) => HTMLImageElement,
  ) {
    this.get = get;
    this.c = c;
  }
  line(color: string, w: number, ...pts: number[]) {
    const c = this.c;
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  disk(x: number, y: number, r: number, color: string, w = 0, a = 0, b = tau) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, r, a, b);
    if (w) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  path(d: string, fill: string | CanvasGradient, stroke = "", w = 1) {
    const p = new Path2D(d),
      c = this.c;
    c.fillStyle = fill;
    c.fill(p);
    if (stroke) {
      c.lineWidth = w;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
  }
  glow(x: number, y: number, r: number, col: string, alpha = 0.5) {
    const c = this.c;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col + "00");
    c.save();
    c.globalAlpha *= alpha;
    c.globalCompositeOperation = "lighter";
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  gem(x: number, y: number, r: number, col: string, stroke = gold) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.scale(r / 10, r / 10);
    this.path("M0 -13L9 0 0 13 -9 0Z", col, stroke, 1.8);
    this.path("M0 -10L0 0 -7 0Z", "#ffffff9c");
    c.restore();
  }
  dial(x: number, y: number, r: number, time: number, col: string) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    this.disk(0, 0, r, col, 1.6);
    this.disk(0, 0, r * 0.91, col, 1);
    for (let i = 0; i < 60; i++) {
      this.line(
        col,
        i % 5 === 0 ? 2 : 1,
        0,
        -r * 0.91,
        0,
        -r * (i % 5 === 0 ? 0.73 : 0.84),
      );
      c.rotate(tau / 60);
    }
    c.rotate(time);
    this.line(col, 2, 0, r * 0.14, 0, -r * 0.8);
    c.rotate(-1.3 - time * 0.85);
    this.line(col, 3, 0, 0, 0, -r * 0.53);
    this.disk(0, 0, r * 0.08, col);
    c.restore();
  }

  // The atlas is downsampled once per size. Animation moves the painted pieces together.
  pieces = new Map<string, HTMLCanvasElement>();
  piece(
    sheet: string,
    rect: [number, number, number, number],
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const key = [sheet, ...rect, w, h].join("/");
    let img = this.pieces.get(key);
    if (!img) {
      img = document.createElement("canvas");
      img.width = Math.round(w * 1.5);
      img.height = Math.round(h * 1.5);
      const brush = img.getContext("2d")!;
      brush.imageSmoothingQuality = "high";
      brush.drawImage(this.get(sheet), ...rect, 0, 0, img.width, img.height);
      this.pieces.set(key, img);
    }
    this.c.drawImage(img, x, y, w, h);
  }
  cog(x: number, y: number, r: number, a: number) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    this.piece("clockwork", [654, 649, 566, 562], -r, -r, r * 2, r * 2);
    c.restore();
  }
  // Fade the piers into the valley, leaving the playable top edge in full light.
  pier(x: number, y: number, h: number) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    const stone = c.createLinearGradient(-24, 0, 24, 0);
    ["#091732", "#234669", "#1a3457", "#0e2243", "#2c4a67", "#0b1936"].forEach(
      (col, i) => stone.addColorStop(i / 5, col),
    );
    this.path(
      "M-34 0L-34 14Q-20 21 -20 38L-23 " + h + "H23L20 38Q20 21 34 14V0Z",
      stone,
      "#0a1c30",
      2,
    );
    for (const k of [14, 19, 46, h * 0.64]) {
      const w = k < 20 ? 34 : 22;
      this.line("#12243e", 7, -w, k, w, k);
      this.line("#a67e48", 2, -w, k - 2, w, k - 2);
      this.line("#ffe1a3", 1, -w + 1, k - 2, -w + 15, k - 2);
    }
    this.gem(0, 30, 7, "#408793", "#cc9c58");
    c.restore();
  }
  belt(w: number, t: number) {
    const c = this.c;
    c.save();
    const rim = c.createLinearGradient(0, -4, 0, 35);
    ["#936334", "#ffe494", "#af763a", "#482511", "#ddaa61", "#483035"].forEach(
      (col, i) => rim.addColorStop(i / 5, col),
    );
    c.beginPath();
    c.roundRect(-4, -4, w + 8, 37, 11);
    c.fillStyle = rim;
    c.fill();
    c.strokeStyle = "#131725";
    c.lineWidth = 2;
    c.stroke();
    c.beginPath();
    c.roundRect(0, -1, w, 29, 9);
    c.fillStyle = "#101e38";
    c.fill();
    c.clip();
    for (let i = -1; i < w / 16 + 1; i++) {
      const x = i * 16 + ((t * 82) % 16);
      this.line("#314465", 9, x, -1, x + 6, 10);
      this.line("#a68556", 3, x + 4, 0, x + 10, 9);
      this.line("#ffe19a", 1, x + 4, 0, x + 10, 9);
    }
    this.line("#071120", 4, 0, 12, w, 12);
    this.line("#e3af5e", 1, 0, 13, w, 13);
    for (const x of [10, w - 10]) {
      this.disk(x, 20, 5, brass);
      this.disk(x, 20, 3, "#376080");
      this.disk(x - 1, 19, 1, ice);
    }
    this.line("#295071", 3, 24, 20, w - 24, 20);
    const glint = ((t * 80) % (w - 48)) + 24;
    this.glow(glint, 20, 12, gold, 0.45);
    this.disk(glint, 20, 2, gold);
    c.restore();
  }
  rail(f: Surface, l: Loop) {
    const c = this.c,
      dx = f.distance ?? 0,
      dy = -f.travel!,
      len = Math.hypot(dx, dy);
    const ax = f.x + f.w / 2,
      ay = f.y + (dx ? 51 : 45);
    c.save();
    c.translate(ax, ay);
    c.rotate(Math.atan2(dy, dx));
    const over = dx ? 60 : 0;
    for (const offset of dx ? [-3, 3] : [-54, 54]) {
      const pts = [-over, offset, len + over, offset];
      this.line("#061733d9", 7, ...pts);
      this.line("#956437", 3, ...pts);
      this.line("#f9d793", 1, -over, offset - 1, len + over, offset - 1);
      if (dx && offset < 0) continue;
      for (const x of [-over, len + over]) {
        c.save();
        if (dx) c.translate(0, -offset);

        this.disk(x, offset, 9, blue);
        this.disk(x, offset, 8, brass, 2);
        this.disk(x, offset, 4, l.net.powered(f.power) ? gold : "#5193ac");
        c.restore();
      }
    }
    c.restore();
  }
  floor(f: Surface, l: Loop, time: number) {
    const { w, kind } = f,
      { net, tick } = l,
      c = this.c,
      art = l.level.art;
    const on = net.powered(f.power);
    c.save();
    if (carriage(f)) this.rail(f, l);
    c.translate(net.left(f, tick), net.height(f, tick));
    if (f.ceiling) c.scale(1, -1);
    c.transform(1, -f.rise / w, 0, 1, 0, 0);
    if (kind === "belt") {
      this.piece("ledges", [27, 247, 1188, 147], -12, 25, w + 89, 40);
      this.belt(w, time);
    } else if (carriage(f)) {
      // The deck stays level while both pinions ride the line of the rail.
      const tilt = kind === "tram" ? Math.atan2(-f.travel!, f.distance!) : 0;
      const angle =
        kind === "tram"
          ? (net.position(tick) * Math.hypot(f.distance!, f.travel!)) / 15
          : (f.y - net.height(f, tick)) / 15;
      for (const side of [-1, 1]) {
        const d = side * (kind === "tram" ? 40 : 54);
        const x = w / 2 + Math.cos(tilt) * d,
          y = (kind === "tram" ? 51 : 45) + Math.sin(tilt) * d;
        this.line("#05142e", 10, x, 8, x, y);
        this.line("#bc924e", 5, x, 12, x, y);
        this.line("#ffe7b0", 1, x - 1, 12, x - 1, y);
        this.cog(x, y, 15, angle);
      }
      this.piece("ledges", [16, 533, 1220, 273], -3, -6, w + 6, 50);
      for (const x of [13, w - 13]) {
        this.disk(x, 26, 8, "#101831");
        this.disk(x, 26, 7, brass, 2);
        this.disk(x, 26, 4, on ? "#fff1a7" : "#74aac4");
        if (on) this.glow(x, 26, 29, "#ffad38", 0.8);
      }
    } else if (kind === "bridge") {
      const last = art === 8;
      if (on) {
        this.piece(
          "ledges",
          last ? [16, 533, 1220, 273] : [17, 879, 1223, 280],
          -3,
          -4,
          w + 6,
          last ? 54 : 41,
        );
        this.line(last ? "#ffe998" : "#b9ffff", 3, 0, 0, w, 0);
      } else {
        this.line("#133355ab", 3, 0, 1, w, 1);
        this.line("#c6eeff8a", 1, 0, 0, w, 0);
      }
      for (let j = 0; j < w / 15; j++) {
        const d = (j * 15 + 11) % w,
          phase = (time * 0.48 + noise(j)) % 1;
        c.save();
        c.globalAlpha *= on ? Math.sin(phase * Math.PI) : 0.58;
        this.gem(d, on ? -1 - 26 * phase : -1, 1.8, on ? gold : ice, ice);
        c.restore();
      }
    } else {
      // Leave a socket in the snow for the plunger. Its footing bolts onto the stonework.
      const spring = l.level.machines.find(
        (m) =>
          m.kind === "launcher" && m.y === f.y && m.x > f.x && m.x < f.x + w,
      );
      if (spring) {
        const x = spring.x - f.x;
        const base =
          art === 11
            ? ([17, 879, 1223, 280] as const)
            : ([21, 174, 1211, 226] as const);
        for (const [a, b] of [
          [-4, x - 34],
          [x + 34, w + 4],
        ]) {
          const width = b - a,
            ux = width / 240;
          this.piece(
            "ledges",
            [
              base[0] + (a < 0 ? 0 : base[2] * (1 - ux)),
              base[1],
              base[2] * ux,
              base[3],
            ],
            a,
            -6,
            width,
            68,
          );
        }
        this.line("#0c1a31", 8, x - 45, 64, x + 45, 64);
        this.line(brass, 2, x - 45, 66, x + 45, 66);
        c.restore();
        return;
      }
      const primary = f.y >= 480 || (art === 9 && f.x === 0);
      const icicle =
        kind === "ice" ||
        art === 11 ||
        (art === 3 && f.x === 0) ||
        (art === 5 && primary);
      const stone = primary || f.x === 0 || f.x + w >= 1280;
      const raised = stone && !icicle && w > 185;
      const parts = Math.max(1, Math.round(w / (icicle ? 380 : 365)));
      const width = w / parts;
      const h = icicle
        ? clamp(width * 0.2, 47, 83)
        : raised
          ? clamp(width * 0.19, 50, 73)
          : clamp(width * 0.235, 36, 64);
      const support = primary && w > 215 && !icicle;
      if (support) {
        const n = Math.max(2, Math.round(w / 212) + 1);
        for (let i = 0; i < n; i++)
          this.pier(39 + (i * (w - 78)) / (n - 1), h - 16, 720 - f.y);
      }
      for (let i = 0; i < parts; i++) {
        c.save();
        c.shadowColor = "#020e23b0";
        c.shadowBlur = 10;
        c.shadowOffsetY = 6;
        this.piece(
          "ledges",
          icicle
            ? [17, 879, 1223, 280]
            : raised
              ? [21, 174, 1211, 226]
              : [16, 533, 1220, 273],
          i * width - 4,
          -6,
          width + 8,
          h,
        );
        c.restore();
      }
    }
    c.restore();
  }

  // Sample the launcher's fixed-step path, up to the landing shelf.
  arc(m: Device, t: number, on: boolean) {
    const c = this.c;
    const end = 57;
    for (let i = 0; i < 15; i++) {
      const n = 6 + ((end - 6) * (i + ((t * 1.7) % 1))) / 15;
      const x = -29 + (n * launchSpeed(m)) / HZ;
      const y =
        -R + (-launchRise * n + (gravity * n * (n - 1)) / (2 * HZ)) / HZ;
      const r = Math.sin(((n - 6) / (end - 6)) * Math.PI);
      c.save();
      c.globalAlpha *= r * (on ? 0.95 : 0.53);
      this.disk(x, y, 3.8, "#1834548f");
      if (on) this.glow(x, y, 10, "#ffbf63", 0.49);
      this.disk(x, y, 2.4, on ? "#fff0a5" : "#e7fcff");
      c.restore();
    }
  }
  wind(height: number, t: number, on: boolean) {
    const c = this.c;
    c.save();
    c.globalAlpha *= on ? 1 : 0.35;
    const light = c.createLinearGradient(-74, 0, 74, 0);
    light.addColorStop(0, "#8effff00");
    light.addColorStop(0.24, "#79f8ff3b");
    light.addColorStop(0.68, "#87faff4b");
    light.addColorStop(1, "#86fdff00");
    c.fillStyle = light;
    c.fillRect(-74, -height, 148, height);
    for (let i = 0; i < 36; i++) {
      const phase =
        (noise(31 + i) + t * (0.33 + 0.36 * noise(i)) * (on ? 1 : 0.17)) % 1;
      const x = (noise(9 + i) - 0.5) * 116,
        y = -height * phase;
      c.save();
      c.globalAlpha *= Math.sin(phase * Math.PI);
      const curve = (u: number) => x + Math.sin(phase * 9 + i + u * 1.3) * 13;
      if (i % 3 === 0) {
        c.beginPath();
        c.moveTo(curve(0), y);
        c.bezierCurveTo(
          curve(0.3),
          y - 13,
          curve(0.65),
          y - 30,
          curve(1),
          y - 44,
        );
        c.lineWidth = 1.6;
        c.strokeStyle = "#caffffbc";
        c.stroke();
      }
      this.gem(curve(1), y - 44, noise(i + 9) * 2 + 1, ice, ice);
      c.restore();
    }
    c.restore();
  }
  device(m: Device, l: Loop, t: number) {
    const c = this.c,
      on = l.net.powered(m.power);
    c.save();
    c.translate(m.x, m.y);
    if (m.kind === "wind") {
      this.wind(m.y - m.top!, t, on);
      this.piece("mechanisms", [25, 788, 579, 298], -67, -14, 134, 60);
      if (on) this.glow(0, -10, 62, "#65fff5", 0.65);
    } else {
      this.arc(m, t, on);
      const lift = on ? Math.sin(this.spring * 10) * this.spring * 14 : 0;
      if (on) this.glow(0, 0, 75, "#ffcb5b", 0.45);
      if (m.kind === "launcher") {
        // Plunger, telescoping coil, and fixed footing.
        c.save();
        c.translate(0, 45);
        c.scale(1, (32 - lift) / 32);
        this.piece("mechanisms", [197, 280, 239, 164], -24, -32, 48, 33);
        c.restore();
        this.piece("mechanisms", [94, 431, 455, 153], -46, 41, 92, 27);
        this.piece("mechanisms", [104, 155, 432, 126], -43, -7 + lift, 86, 23);
        if (on) this.glow(0, lift - 2, 34, "#77feff", 0.85);
      } else {
        this.piece("mechanisms", [694, 389, 528, 195], -47, 21, 94, 34);
        c.save();
        c.translate(0, 23);
        c.rotate(on ? 0.33 + lift * 0.012 : 0);
        this.piece("mechanisms", [646, 188, 636, 200], -56, -31, 112, 35);
        if (on) this.glow(0, -16, 48, "#ffbf45", 0.84);
        c.restore();
      }
    }
    c.restore();
  }
  star(s: Sensor, on: boolean, l: Loop, t: number) {
    const c = this.c;
    const actors = l.actors.filter((p) => overlaps(p, s));
    const col = on ? gold : ice;
    c.save();
    for (const high of [true, false]) {
      const f = l.level.floors.find(
        (f) => !!f.ceiling === high && f.x <= s.x && f.x + f.w >= s.x,
      );
      if (!f) continue;
      const p = actors.find((p) => !!p.flipped === high);
      const dir = high ? 1 : -1;
      const y = f.y + dir * 6;
      c.save();
      const beam = c.createLinearGradient(0, y, 0, s.y);
      beam.addColorStop(0, on ? "#ffe58842" : "#80eeff36");
      beam.addColorStop(1, "#e8ffff00");
      c.fillStyle = beam;
      c.fillRect(s.x - 68, y, 136, s.y - y);
      this.line("#042846ad", 6, s.x - 68, y, s.x + 68, y);
      this.line(p || on ? gold : ice, 2, s.x - 68, y, s.x + 68, y);
      for (const x of [s.x - 68, s.x + 68]) this.gem(x, y, 5, blue, col);
      if (p) {
        this.line("#ffc4518a", 8, p.x, p.y, s.x, s.y);
        this.line("#fff3c1", 2, p.x, p.y, s.x, s.y);
      } else {
        c.setLineDash([2, 7]);
        this.line(on ? "#ffe699cc" : "#d4faffac", 2, s.x, y, s.x, s.y);
      }
      c.restore();
    }
    c.translate(s.x, s.y);
    this.glow(0, 0, 66, on ? "#ffbb36" : "#00dcff", on ? 0.76 : 0.36);
    this.disk(0, 0, 25, "#092041e6");
    this.disk(0, 0, 25, col, 1.4);
    this.disk(0, 0, 30, col, 1.4, t, t + 1.6);
    this.disk(0, 0, 30, col, 1.4, t + Math.PI, t + Math.PI + 1.6);
    this.path(
      "M0 -21 L5 -6 L17 -12 L10 0 L17 12 L5 6 L0 21 L-5 6 L-17 12 L-10 0 L-17 -12 L-5 -6Z",
      on ? "#ffcf55" : "#25699f",
      col,
      1.7,
    );
    this.gem(0, 0, 6, on ? "#fffde1" : ice, col);
    c.restore();
  }
  nest(s: Sensor, on: boolean) {
    const c = this.c,
      col = on ? gold : s.lane === 2 ? "#81f1ff" : "#fff7dd";
    c.save();
    c.translate(s.x, s.y);
    this.glow(0, -18, 61, col, on ? 0.58 : 0.22);
    this.path(
      "M-56 -2 Q-32 19 0 16 Q32 19 56 -2 L43 -7 L-43 -7 Z",
      "#102846",
      col,
      2,
    );
    this.line(col, 3, -47, -3, 47, -3);
    for (const dir of [-1, 1]) this.gem(dir * 52, -5, 6, blue, col);
    if (!on) {
      this.disk(0, -25, 22, "#0a1e45ad");
      c.setLineDash([4, 5]);
      this.disk(0, -25, 22, col, 2);
      this.gem(0, -25, 6, col, col);
    } else {
      this.disk(0, -56, 11, gold);
      this.line(blue, 2.7, -5, -56, -1, -52, 5, -60);
    }
    c.restore();
  }
  sensor(s: Sensor, i: number, l: Loop, t: number) {
    const c = this.c,
      net = l.net,
      age = l.tick - net.seen[i];
    const paired = l.level.chord?.ids.includes(i) && l.tick < net.chordUntil;
    const on = net.active[i] || !!paired;
    if (s.kind === "star") return this.star(s, on, l, t);
    if (s.kind === "nest") return this.nest(s, on);
    const col = on ? gold : tones[i],
      isBell = s.kind === "bell",
      plate = s.kind === "plate";
    const hanging =
      isBell &&
      (l.level.floors.some((f) => f.kind === "tram" && s.x > f.x) ||
        !l.level.floors.some(
          (f) => f.x <= s.x && f.x + f.w >= s.x && f.y === s.y,
        ));
    const updraft = l.level.machines.some(
      (m) => m.kind === "wind" && Math.abs(m.x - s.x) < 75,
    );
    const y = isBell ? (updraft ? -79 : -64) : -42;
    c.save();
    c.translate(s.x, s.y);
    if (!hanging) {
      this.piece(
        "mechanisms",
        [630, 819, 670, 259],
        -49,
        net.active[i] ? -4 : -9,
        98,
        plate ? 35 : 25,
      );
    }
    if (isBell) {
      const swing =
        age >= 0 ? Math.sin(age * 0.27) * Math.exp(-age / 25) * 0.64 : 0;
      if (hanging) {
        const line = c.createLinearGradient(0, -215, 0, -80);
        line.addColorStop(0, "#dfb37c00");
        line.addColorStop(1, "#f7d490");
        c.strokeStyle = line;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, -215);
        c.lineTo(0, -81);
        c.stroke();
        this.gem(0, -101, 5, blue);
      }
      c.save();
      c.translate(0, y - 23);
      c.rotate(swing);
      this.piece("clockwork", [60, 633, 502, 594], -27, -7, 54, 64);
      c.restore();
      if (age >= 0 && age < 45) {
        c.save();
        c.globalAlpha *= 1 - age / 45;
        this.disk(0, y, 28 + age, gold, 2);
        c.restore();
      }
    } else if (plate) {
      const d = on ? -61 : y + Math.sin(t * 2.6 + i) * 3;
      this.glow(0, d, 33, col, 0.52);
      this.gem(0, d, 14, on ? "#ffdb7f" : "#132e51", col);
      if (on) this.line(blue, 2.8, -5, d, 0, d + 4, 6, d - 5);
      else this.gem(0, d, 8, "#84eeff", ice);
    } else {
      this.cog(0, y, 25, t * 0.43);
    }
    if (on) {
      this.glow(0, 0, 46, "#ffbf58", 0.62);
      if (!plate) this.glow(0, y, 49, "#ffad37", 0.38);
      if (!plate && !paired && age >= 0 && age < s.duration) {
        this.disk(0, y, 33, blue, 5);
        this.disk(
          0,
          y,
          33,
          gold,
          3,
          -Math.PI / 2,
          tau * (1 - age / s.duration) - Math.PI / 2,
        );
      }
    }
    c.restore();
  }
  door(l: Loop, t: number, blue = false) {
    const c = this.c,
      goal = blue ? l.level.twin!.goal : l.level.goal,
      { chord } = l.level,
      { open, active, chordUntil } = l.net;
    c.save();
    c.translate(goal.x, goal.y);
    // Keep clocks on high platforms below the title and pause controls.
    const scale = clamp((goal.y - 85) / 135, 0.7, 1);
    c.scale(scale, scale);
    if (blue) {
      c.filter = "hue-rotate(148deg)";
      c.scale(0.88, 0.88);
    }
    if (open) this.glow(0, -57, 124, "#ffbf52", 0.51);
    c.save();
    c.shadowColor = "#051633a6";
    c.shadowBlur = 15;
    c.shadowOffsetY = 3;
    this.piece(
      "clockwork",
      open ? [670, 0, 541, 585] : [43, 0, 540, 585],
      -65,
      -135,
      130,
      141,
    );
    c.restore();
    if (open) {
      this.glow(0, -51, 65, "#ffda79", 0.36);
      for (let j = 0; j < 20; j++) {
        const phase = (t * 0.49 + noise(j)) % 1;
        this.gem(
          Math.sin(j * 31 + phase * 2) * 38,
          -6 - phase * 90,
          2 * Math.sin(phase * Math.PI),
          ice,
          ice,
        );
      }
      if (chord && chord.hold < 600)
        this.disk(
          0,
          -114,
          17,
          gold,
          3,
          -Math.PI / 2,
          ((chordUntil - l.tick) * tau) / chord.hold - Math.PI / 2,
        );
    } else {
      const width = active.length * 17 + 10;
      c.beginPath();
      c.roundRect(-width / 2, -24, width, 19, 8);
      c.fillStyle = "#091731ee";
      c.fill();
      c.strokeStyle = brass;
      c.lineWidth = 1.3;
      c.stroke();
      active.forEach((lit, i) => {
        const x = (i - (active.length - 1) / 2) * 17;
        if (lit || (chord?.ids.includes(i) && l.tick < chordUntil)) {
          this.gem(x, -14.5, 5.6, gold, "#fff9c7");
          this.glow(x, -14, 13, "#ffbb36", 0.67);
        } else this.gem(x, -14.5, 5.1, "#09172e", "#82d7ef");
      });
    }
    c.restore();
  }
}
