import type { Surface, Sensor, Device } from "./world.ts";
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
  constructor(c: CanvasRenderingContext2D) {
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
  gear(x: number, y: number, r: number, angle: number, col = brass) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(r / 48, r / 48);
    this.disk(0, 0, 39, col, 6);
    this.disk(0, 0, 33, col, 1.5);
    c.fillStyle = col;
    for (let i = 0; i < 24; i++) {
      c.rotate(tau / 24);
      c.fillRect(-2.8, -46, 5.6, 6);
      if (i % 4 === 0) this.line(col, 4, 0, -36, 0, -10);
    }
    this.disk(0, 0, 10, col, 4);
    this.disk(0, 0, 4, col);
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
  floor(f: Surface, l: Loop, time: number) {
    const c = this.c,
      w = f.w,
      t = l.tick,
      y = l.net.height(f, t),
      on = l.net.powered(f.power),
      bridge = f.kind === "bridge",
      lift = f.kind === "lift";
    c.save();
    c.translate(f.x, y);
    c.transform(1, -f.rise / w, 0, 1, 0, 0);
    if (lift) {
      for (const x of [18, w - 18]) {
        this.line(
          "#162f4b",
          9,
          x,
          -(f.travel ?? 0) + f.y - y - 12,
          x,
          f.y - y + 80,
        );
        this.line(
          "#dac7a9",
          2,
          x,
          -(f.travel ?? 0) + f.y - y - 12,
          x,
          f.y - y + 80,
        );
        this.gear(x, -(f.travel ?? 0) + f.y - y, 18, t / 60);
      }
    }
    if (bridge && !on) {
      c.setLineDash([3, 10]);
      this.line("#bcedffab", 2, 0, 2, w, 2);
      c.setLineDash([]);
      for (let j = 25; j < w; j += 39)
        this.gem(j, 5 * Math.sin(time + j), 4, "#17385799", "#a1eeffb0");
      c.restore();
      return;
    }
    const dark = f.kind === "ice" ? "#216491" : "#101e33";
    const suspended = f.y < 505 && f.x + w < 1250 && l.level.art !== 6;
    if (suspended && !bridge && !lift && f.kind !== "belt") {
      c.save();
      c.translate(w / 2, 30);
      c.scale((w - 10) / 200, 1);
      this.path(
        "M-100 0 Q-88 16 -59 17 Q-22 17 0 36 Q22 17 59 17 Q88 16 100 0Z",
        "#122845",
        "#a88758",
        1.6,
      );
      for (const dir of [-1, 1]) {
        c.save();
        c.scale(dir, 1);
        this.path(
          "M4 28 C22 -11 54 26 89 4 Q80 12 55 11 C29 10 16 4 4 28Z",
          "#627c8d",
          "#edcf87",
        );
        this.line("#bf9c65", 1, 13, 16, 24, 4, 42, 10, 57, 3, 68, 8);
        c.restore();
      }
      c.restore();
      this.gem(w / 2, 57, 11, "#5986ac");
      this.gem(w / 2, 74, 4, ice);
    } else if (!bridge && !lift && f.kind !== "belt") {
      const bays = Math.ceil(w / 218),
        s = (w - 44) / bays;
      for (let i = 0; i <= bays; i++) {
        const x = 22 + s * i;
        c.save();
        c.translate(x, 12);
        if (i < bays) {
          c.beginPath();
          c.moveTo(0, 138);
          c.bezierCurveTo(1, -12, s - 1, -12, s, 138);
          c.lineTo(s, 0);
          c.lineTo(0, 0);
          c.closePath();
          c.fillStyle = "#102239";
          c.fill();
          c.strokeStyle = "#4b6980";
          c.lineWidth = 3;
          c.stroke();
          this.line("#8e704d", 2, 5, 85, 5, 31, s - 5, 31, s - 5, 85);
          this.gem(s / 2, 36, 6, "#519dad");
          if (s > 145 && (i % 2 === 0 || f.x > 700)) {
            c.save();
            c.translate(s / 2, 77);
            this.line("#90613b", 2, 0, -36, 0, -8);
            this.glow(0, 0, 45, "#ffa331", 0.47);
            this.path(
              "M-10 -6L0 -15 10 -6 6 9 0 15 -6 9Z",
              "#543b31",
              brass,
              1.3,
            );
            this.path("M-7 -5H7L4 7 0 10 -4 7Z", "#ffcb6b", "#ffedac");
            this.line("#fff6d0", 3, 0, -3, 0, 5);
            c.restore();
          }
        }
        const g = c.createLinearGradient(-18, 0, 18, 0);
        ["#08172c", "#254663", "#152c47", "#0c1a32", "#41617a"].forEach(
          (col, k) => g.addColorStop(k / 4, col),
        );
        this.path("M-17 0H17L12 600H-12Z", g);
        for (const dx of [-10, -6, 6, 10])
          this.line("#628da433", 1.7, dx, 90, dx * 0.85, 582);
        for (const h of [25, 31, 76, 80, 170, 175, 292, 297, 395, 400])
          this.line(h % 2 ? "#9e7b5b" : "#3e5b72", 3, -18, h, 18, h);
        this.gem(0, 55, 9, "#173350", "#907452");
        c.restore();
      }
    }
    const g = c.createLinearGradient(0, -2, 0, 35);
    (bridge
      ? ["#ffffff", "#9cf9ff", "#438fbd", "#36638d"]
      : ["#7fa6b6", "#395574", dark, "#132137"]
    ).forEach((col, i) => g.addColorStop(i / 3, col));
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(0, 1, w, 34, 8);
    c.fill();
    this.line(bridge ? ice : "#a07c4f", 2, 4, 28, w - 4, 28);
    this.line("#688296", 1, 5, 32, w - 5, 32);
    for (let x = 14; x < w - 7; x += 28) {
      if (f.kind === "belt" || lift) this.gear(x, 19, 14, time * 2.7);
      else
        this.gem(
          x,
          21,
          3.8,
          bridge ? "#78d8fe" : "#7b583e",
          bridge ? ice : "#e1b56c",
        );
    }
    if (f.kind === "belt") {
      for (let x = (t * 1.35) % 27; x < w - 7; x += 27)
        this.line(gold, 3, x, 1, x + 5, 6, x, 11);
    } else {
      for (let x = 6; x < w - 6;) {
        const d = 4 + noise(x) * 10,
          h = (bridge ? 19 : 8) + noise(x + 7) * 22;
        c.beginPath();
        c.moveTo(x - 3, 6);
        c.lineTo(x + d / 2, 6 + h);
        c.lineTo(x + d, 6);
        c.fillStyle = bridge ? "#9ff4ff91" : "#83bfdf9a";
        c.fill();
        this.line("#e2ffff8a", 1, x, 7, x + d / 2, 5 + h);
        x += d + noise(x) * 19;
      }
      const snow = c.createLinearGradient(0, -3, 0, 15);
      snow.addColorStop(0, "#ffffff");
      snow.addColorStop(0.4, f.kind === "ice" ? "#7fe4ff" : "#d4f4ff");
      snow.addColorStop(1, "#699fc6");
      c.fillStyle = snow;
      c.beginPath();
      c.moveTo(-2, 0);
      for (let x = 0; x < w; x += 9) c.lineTo(x, -2 - noise(f.x + x) * 3);
      c.lineTo(w + 2, -1);
      c.quadraticCurveTo(w + 6, 10, w - 5, 11);
      for (let x = w - 6; x > 0; x -= 10) c.lineTo(x, 7 + noise(f.x + x) * 6);
      c.quadraticCurveTo(-6, 13, -2, 0);
      c.fill();
      for (let x = 3; x < w; x += 8)
        this.disk(x, noise(x) * 7, noise(x + 5) + 0.2, "#ffffffac");
    }
    c.restore();
  }
  sensor(s: Sensor, i: number, l: Loop, time: number) {
    const c = this.c,
      on = l.net.active[i],
      col = tones[i],
      age = l.tick - l.net.seen[i];
    c.save();
    c.translate(s.x, s.y);
    const hue = on ? gold : col;
    this.glow(0, -22, on ? 82 : 55, hue, on ? 0.46 : 0.2);
    this.path("M-49 3L-43 -6H43L49 3 39 15H-39Z", "#14263c", brass, 2);
    this.line(hue, 4, -35, on ? 3 : -5, 35, on ? 3 : -5);
    if (s.kind === "plate" && !on) this.line("#94c3e6", 1, -29, 3, 29, 3);
    for (const x of [-39, 39]) this.disk(x, 4, 3, brass);
    if (s.kind === "bell") {
      c.translate(0, -92);
      this.path("M-22 0Q-3 -17 22 0L17 4H-17Z", blue, brass, 2);
      c.rotate(Math.sin(age * 0.22) * Math.exp(-age / 38) * 0.48);
      this.disk(0, 43, 6, gold);
      this.path(
        "M0 5C-21 7 -10 29 -24 37Q0 45 24 37C10 29 21 7 0 5Z",
        on ? "#ffc664" : "#885632",
        "#ffde99",
        2.5,
      );
      this.path("M-3 9Q-12 12 -14 33H-6Z", "#ffe3a2");
      this.line("#ffdfa3", 2, -18, 33, 18, 33);
      this.gem(0, -8, 7, hue);
    } else {
      c.translate(0, -57 + Math.sin(time * 2 + i) * 3);
      if (s.kind === "switch") this.gear(0, 0, 22, time * 0.5, hue);
      this.gem(0, 0, 13, on ? gold : blue, hue);
      if (on) this.path("M-6 0L-1 5 7 -5 0 2Z", blue, blue, 1.5);
      else this.gem(0, 0, 5, hue, hue);
    }
    if (s.duration && on)
      this.disk(
        0,
        s.kind === "bell" ? 23 : 0,
        32,
        gold,
        3,
        -Math.PI / 2,
        tau * (1 - age / s.duration) - Math.PI / 2,
      );
    c.restore();
  }
  device(m: Device, l: Loop, time: number) {
    const c = this.c,
      on = l.net.powered(m.power),
      hue = on ? gold : tones[m.power];
    c.save();
    c.translate(m.x, m.y);
    if (m.kind === "wind") {
      const h = m.y - m.top!;
      for (let j = -2; j < 3; j++) {
        c.beginPath();
        for (let y = 0; y < h; y += 6)
          c.lineTo(j * 30 + 6 * Math.sin(y * 0.04 + time * 3), -y);
        c.strokeStyle = on ? "#acf8ffa8" : "#8de6ff59";
        c.lineWidth = 2;
        c.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const y = -15 - ((i * 67 + (on ? time * 150 : 0)) % (h - 15));
        this.line(hue, 3, -14, y, 0, y - 9, 14, y);
      }
      this.path("M-76 6L-68 -6H68L76 6Z", blue, hue, 2);
      for (let x = -56; x <= 56; x += 14) this.line(hue, 2, x, -4, x - 2, 4);
    } else {
      this.gear(0, 12, 41, on ? time * 2 : 0, brass);
      c.rotate(m.kind === "reflector" ? (on ? 0.4 : -0.4) : 0.16);
      this.path("M-45 0L-30 -15H30L45 0Z", blue, hue, 3);
      this.line(hue, 3, -20, -35, 7, -54, 7, -40);
      this.line(hue, 3, 6, -54, -9, -56);
    }
    c.restore();
  }
  door(l: Loop, time: number) {
    const c = this.c,
      { x, y } = l.level.goal,
      on = l.net.open;
    c.save();
    c.translate(x, y);
    if (on) this.glow(0, -60, 145, "#ffb647", 0.7);
    this.path("M-50 0V-75A50 50 0 0 1 50 -75V0Z", "#10203ce3", brass, 4);
    const g = c.createLinearGradient(0, -110, 0, 0);
    g.addColorStop(0, on ? "#ffc46c" : "#293b5c");
    g.addColorStop(1, on ? "#fffbd2" : "#0a1c38");
    this.path("M-38 0V-73A38 38 0 0 1 38 -73V0Z", g, "#9b7955", 2);
    if (!on)
      for (let i = -2; i <= 2; i++)
        this.line("#84674c", 3, 13 * i, -69, 13 * i, -4);
    for (const e of [-1, 1]) {
      const u = e * 48;
      this.line("#6c5244", 10, u, -71, u, 0);
      this.line(brass, 2, u - 2, -72, u - 2, -2);
      this.gem(u, -73, 9, on ? gold : blue);
      this.line(brass, 5, u - 7, -3, u + 7, -3);
    }
    this.disk(0, -92, 35, blue);
    this.dial(0, -92, 35, on ? time * 2 : (l.tick * tau) / 600, brass);
    const chord = l.level.chord;
    if (on && chord && chord.hold < 600) {
      this.disk(
        0,
        -92,
        39,
        ice,
        3,
        -Math.PI / 2,
        (tau * (l.net.chordUntil - l.tick)) / chord.hold - Math.PI / 2,
      );
    }
    this.gem(0, -134, 10, on ? gold : blue);
    if (on) {
      this.line("#a56a2d", 3, -8, -38, 3, -29, -8, -20);
    } else {
      this.disk(0, -31, 13, blue);
      this.disk(0, -31, 13, brass, 2);
      this.gem(0, -31, 5, brass);
    }
    l.net.active.forEach((v, i) =>
      this.gem(
        (i - (l.net.active.length - 1) / 2) * 21,
        -7,
        7,
        v || on ? gold : blue,
        tones[i],
      ),
    );
    c.restore();
  }
}
