export type Mix = { sound: number; music: number };
import type { Pulse } from "./world.ts";
import { Band } from "./music.ts";
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
export class Choir {
  ctx?: AudioContext;
  fx!: GainNode;
  music!: GainNode;
  noise!: AudioBuffer;
  roll!: GainNode;
  filter!: BiquadFilterNode;
  band?: Band;
  unlock(s: Mix) {
    if (!window.AudioContext) return;
    if (!this.ctx) {
      const a = (this.ctx = new AudioContext());
      const mix = a.createDynamicsCompressor();
      mix.connect(a.destination);
      this.fx = a.createGain();
      this.music = a.createGain();
      this.music.connect(mix);
      this.fx.connect(mix);
      this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const buf = this.noise.getChannelData(0);
      for (let i = 0; i < buf.length; i++) buf[i] = Math.random() * 2 - 1;
      const src = a.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      this.filter = a.createBiquadFilter();
      this.roll = a.createGain();
      this.roll.gain.value = 0;
      src.connect(this.filter).connect(this.roll).connect(this.fx);
      src.start();
      this.band = new Band(a, this.music);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {});
    this.volume(s);
  }
  volume(s: Mix) {
    if (this.ctx) {
      this.fx.gain.value = s.sound;
      this.music.gain.value = s.music;
    }
  }
  tone(
    n: number,
    delay = 0,
    duration = 1,
    vol = 0.09,
    shape: OscillatorType = "sine",
    glide = 0,
    attack = 0.011,
  ) {
    const a = this.ctx;
    if (!a) return;
    const t = a.currentTime + delay,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = shape;
    o.frequency.setValueAtTime(hz(n), t);
    if (glide)
      o.frequency.exponentialRampToValueAtTime(
        hz(n + glide),
        t + duration * 0.68,
      );
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(this.fx);
    o.start(t);
    o.stop(t + duration + 0.01);
  }
  brush(f: number, d: number, v: number) {
    const a = this.ctx;
    if (!a) return;
    const s = a.createBufferSource(),
      g = a.createGain(),
      b = a.createBiquadFilter();
    b.type = "bandpass";
    b.frequency.value = f * (0.93 + Math.random() * 0.14);
    s.buffer = this.noise;
    g.gain.setValueAtTime(v, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d);
    s.connect(b).connect(g).connect(this.fx);
    s.start(0, Math.random());
    s.stop(a.currentTime + d);
  }
  ring(n: number, delay = 0, level = 0.115) {
    this.tone(n, delay, 2.4, level);
    this.tone(n + 12.02, delay, 1.52, level * 0.46);
    this.tone(n + 27.75, delay, 0.55, level * 0.21);
  }
  pulse(e: Pulse, bell = false) {
    switch (e.kind) {
      case "ability":
        this.brush(1240, 0.2, 0.18);
        this.tone(
          [62, 76, 57, 81, 69, 69][e.id ?? 0],
          0,
          0.44,
          0.092,
          "sine",
          e.id === 1 ? -12 : 12,
        );
        break;
      case "break":
        this.brush(2780, 0.4, 0.32);
        this.ring(81, 0, 0.064);
        break;
      case "jump":
        this.brush(1720, 0.26, 0.23);
        this.tone(65, 0, 0.24, 0.055, "sine", 7);
        break;
      case "land":
        this.brush(530, 0.35, 0.4);
        this.tone(47, 0, 0.22, 0.07, "triangle", -9);
        break;
      case "trip":
        this.brush(960, 0.13, 0.25);
        this.ring([62, 66, 69, 74][(e.id ?? 0) % 4], 0, bell ? 0.2 : 0.11);
        break;
      case "gate":
        this.tone(43, 0, 0.57, 0.07, "triangle", 7);
        this.brush(245, 0.62, 0.44);
        break;
      case "tick":
        this.brush(3100, 0.075, 0.08);
        break;
      case "win":
        [50, 57, 62, 66, 69, 76, 74].forEach((n, j) =>
          this.ring(n, j * 0.134, 0.117),
        );
        break;
      case "bloom":
        [74, 78, 81, 86].forEach((n, j) => this.ring(n, j * 0.065, 0.075));
        break;
      case "launch":
        this.brush(800, 0.64, 0.24);
        this.tone(54, 0, 0.5, 0.08, "sine", 17);
        break;
      case "fail":
        this.tone(57, 0, 0.54, 0.07, "sine", -12);
    }
  }
  rewind() {
    this.tone(81, 0, 0.42, 0.12, "sine", -24, 0.175);
    this.tone(64, 0.1, 0.4, 0.06, "triangle", -12, 0.16);
    this.brush(960, 0.6, 0.16);
  }
  /** What is heard in the scene at the door: a hop, one more note for every echo that joins, then the way in. */
  cue(kind: string, i: number) {
    if (kind === "lift") { this.brush(420, 0.9, 0.3); this.tone(38, 0, 1.1, 0.08, "sine", 24, 0.5); }
    if (kind === "slam") { this.brush(150, 0.5, 0.8); this.brush(1500, 0.3, 0.35); this.tone(34, 0, 0.5, 0.26, "sine", -10); }
    if (kind === "shut") { this.brush(320, 0.16, 0.45); this.tone(45, 0, 0.18, 0.12, "sine", -5); }
    if (kind === "bonk") { this.brush(260, 0.18, 0.7); this.tone(48 + i * 3, 0, 0.3, 0.2, "triangle", -9); this.tone(79 + i * 2, 0.02, 0.5, 0.05, "sine", -2); }
    if (kind === "pop") { this.tone(58, 0, 0.13, 0.24, "sine", 22); this.brush(1900, 0.14, 0.5); }
    if (kind === "gulp") { this.tone(64 + i * 2, 0, 0.16, 0.2, "sine", -20); this.tone(46 + i * 2, 0.12, 0.16, 0.2, "sine", 12); this.brush(300, 0.12, 0.35); }
    if (kind === "burp") { for (let j = 0; j < 9; j++) this.tone(37 + (j % 2) * 1.5 - j * 0.35, j * 0.042, 0.06, 0.12, "sawtooth", -1, 0.006); }
    if (kind === "rumble") { this.brush(70, 1.5, 1); this.brush(130, 1.2, 0.8); this.tone(28, 0, 1.4, 0.2, "triangle", 5, 0.5); }
    // Nobody speaks words here. Each one babbles in a pitch of its own, a syllable for every three letters.
    if (kind === "talk") { const who = Math.floor(i / 100), n = Math.min(12, Math.ceil((i % 100) / 3)), low = who === 1 ? 45 : who === 2 ? 67 : who === 0 ? 74 : 71 + who; for (let j = 0; j < n; j++) this.tone(low + ((j * 5 + n) % 7) - 3, j * 0.066, 0.075, who === 1 ? 0.09 : 0.055, who === 1 ? "sawtooth" : "triangle", ((j * 3) % 5) - 2, 0.008); }
    if (kind === "hop") { this.brush(1720, 0.2, 0.2); this.tone(62, 0, 0.24, 0.07, "sine", 9); }
    if (kind === "boing") { for (let j = 0; j < 5; j++) this.tone(50 + j * 5, j * 0.055, 0.14, 0.16 - j * 0.022, "triangle", 9); this.brush(900, 0.2, 0.3); }
    if (kind === "smash") { this.brush(4200, 0.7, 0.8); this.brush(900, 0.25, 0.6); [98, 93, 101, 95, 89, 103, 91].forEach((n, j) => this.ring(n, j * 0.05, 0.08)); }
    if (kind === "ding") this.ring([76, 80, 83][i % 3], 0, 0.34);
    if (kind === "tick") this.tone(i ? 84 : 88, 0, 0.05, 0.16, "square", -6, 0.002);
    if (kind === "beep") this.tone(83, 0, 0.55, 0.11, "square", 0, 0.004);
    if (kind === "sour") { this.tone(56, 0, 0.7, 0.12, "sawtooth", -1); this.tone(57, 0, 0.7, 0.1, "sawtooth", -2); this.ring(77, 0, 0.2); this.ring(78, 0, 0.2); }
    if (kind === "choo") { [67, 71, 76].forEach((n) => this.tone(n, 0, 0.26, 0.06, "square", -0.6)); this.brush(1300, 0.14, 0.4); }
    if (kind === "brush") { this.brush(2300, 0.14, 0.45); this.tone(58, 0, 0.1, 0.05, "sine", 5); }
    if (kind === "whoosh") this.brush(1100, 0.45, 0.55);
    if (kind === "star") { this.tone(96, 0, 0.34, 0.1, "sine", -26); [98, 93, 90, 86].forEach((n, j) => this.ring(n, j * 0.07, 0.07)); }
    if (kind === "sneeze") { this.brush(1700, 0.5, 1); this.brush(260, 0.35, 0.9); this.tone(72, 0, 0.22, 0.2, "sawtooth", -22); }
    if (kind === "strike") { this.brush(500, 0.3, 0.9); for (let j = 0; j < 7; j++) this.tone(70 + ((j * 5) % 11), j * 0.032, 0.1, 0.13, "triangle", -7); }
    if (kind === "vow") [62, 66, 69, 74, 78, 81, 86].forEach((n, j) => this.ring(n, j * 0.09, 0.14));
    if (kind === "open") { this.brush(240, 0.8, 0.5); [38, 50, 57, 62].forEach((n) => this.tone(n, 0, 1.6, 0.08, "triangle")); [74, 81, 86].forEach((n, j) => this.ring(n, j * 0.06, 0.1)); }
    if (kind === "join") { this.brush(2100, 0.16, 0.2); this.ring([74, 77, 81, 84, 86, 89][i % 6], 0, 0.15); }
    if (kind === "enter") this.tone(50, 0, 1.1, 0.12, "sine", 24, 0.5);
    if (kind === "home") { this.brush(3000, 0.9, 0.35); [50, 57, 65, 69, 74, 77, 81, 86].forEach((n, j) => this.ring(n, j * 0.045, 0.11)); }
  }
  update(speed: number, ice: boolean, pause: boolean) {
    const a = this.ctx;
    if (!a) return;
    this.roll.gain.setTargetAtTime(
      pause ? 0 : Math.min(0.15, speed / 2100),
      a.currentTime,
      0.05,
    );
    this.filter.frequency.value = ice ? 2350 : 540 + speed * 1.35;
  }
}
