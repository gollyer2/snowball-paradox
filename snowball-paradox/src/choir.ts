export type Mix = { sound: number; music: number };
/** How each look plays the same tune: wave, octave, note length and loudness. */
export type Voice = { wave?: OscillatorType; up: number; len: number; vol: number };
export const voices: Record<string, Voice> = {
  linocut: { wave: "triangle", up: -12, len: 0.8, vol: 1.3 }, knitwear: { up: 0, len: 1, vol: 1 }, "pencil-test": { wave: "triangle", up: 12, len: 0.3, vol: 0.75 },
  "ski-poster": { wave: "square", up: 0, len: 0.42, vol: 0.3 }, "toy-theatre": { wave: "sine", up: 12, len: 0.7, vol: 0.9 },
};
import type { Pulse } from "./world.ts";
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const changes = [
  [50, 57, 62, 66, 69, 76],
  [47, 54, 59, 62, 66, 73],
  [43, 50, 59, 62, 69, 74],
  [45, 52, 57, 64, 69, 76],
];
export class Choir {
  ctx?: AudioContext;
  fx!: GainNode;
  music!: GainNode;
  noise!: AudioBuffer;
  roll!: GainNode;
  filter!: BiquadFilterNode;
  voice: Voice = voices.knitwear;
  beat = 0;
  next = 0;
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
      this.next = a.currentTime + 0.04;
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
    music = false,
    shape: OscillatorType = "sine",
    glide = 0,
    attack = 0.011,
  ) {
    const a = this.ctx;
    if (!a) return;
    if (music) { const v = this.voice; shape = v.wave ?? shape; n += v.up; duration *= v.len; vol *= v.vol; attack = Math.min(attack, duration / 3); }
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
    o.connect(g).connect(music ? this.music : this.fx);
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
          false,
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
        this.tone(65, 0, 0.24, 0.055, false, "sine", 7);
        break;
      case "land":
        this.brush(530, 0.35, 0.4);
        this.tone(47, 0, 0.22, 0.07, false, "triangle", -9);
        break;
      case "trip":
        this.brush(960, 0.13, 0.25);
        this.ring([62, 66, 69, 74][(e.id ?? 0) % 4], 0, bell ? 0.2 : 0.11);
        break;
      case "gate":
        this.tone(43, 0, 0.57, 0.07, false, "triangle", 7);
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
        this.tone(54, 0, 0.5, 0.08, false, "sine", 17);
        break;
      case "fail":
        this.tone(57, 0, 0.54, 0.07, false, "sine", -12);
    }
  }
  rewind() {
    this.tone(81, 0, 0.42, 0.12, false, "sine", -24, 0.175);
    this.tone(64, 0.1, 0.4, 0.06, false, "triangle", -12, 0.16);
    this.brush(960, 0.6, 0.16);
  }
  update(echoes: number, speed: number, ice: boolean, pause: boolean) {
    const a = this.ctx;
    if (!a) return;
    this.roll.gain.setTargetAtTime(
      pause ? 0 : Math.min(0.15, speed / 2100),
      a.currentTime,
      0.05,
    );
    this.filter.frequency.value = ice ? 2350 : 540 + speed * 1.35;
    if (pause || a.currentTime < this.next - 0.06) return;
    const d = Math.max(0, this.next - a.currentTime),
      beat = this.beat++ % 32,
      j = beat % 8,
      p = changes[beat >> 3],
      vol = 1 / (1 + echoes * 0.11);
    this.next = a.currentTime + d + 0.3125;
    if (j === 0)
      for (const n of p.slice(0, 3))
        this.tone(n, d, 3.8, 0.046 * vol, true, "sine", 0, 0.41);
    if (j % 4 === 0)
      this.tone(p[j === 0 ? 3 : 4], d, 2, 0.049 * vol, true, "triangle");
    if (echoes >= 1 && j % 2)
      this.tone(p[[2, 3, 4, 3][j >> 1]], d, 1.3, 0.063 * vol, true);
    if (echoes >= 2 && j % 4 === 2) this.tone(p[5], d, 1.7, 0.048 * vol, true);
    if (echoes >= 3) this.tone(p[2 + (j % 3)] + 12, d, 0.37, 0.025 * vol, true);
    if (echoes >= 4 && j === 0)
      this.tone(p[0] - 12, d, 3.4, 0.09 * vol, true, "triangle", 0, 0.37);
    if (echoes >= 5 && (j === 2 || j === 6))
      this.tone(
        p[j === 2 ? 3 : 2],
        d + 0.135,
        1,
        0.036 * vol,
        true,
        "triangle",
        0,
        0.14,
      );
    if (echoes >= 6 && j === 7) this.tone(p[5] + 12, d, 0.6, 0.019 * vol, true);
  }
}
