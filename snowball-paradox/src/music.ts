// The band. Everything is played live from code: a dusty beat, a round bass, icy bells and one tune per half of the game.
export type Mood = {
  /** How many echoes play along. Each one brings a part. */
  echoes: number;
  /** A menu is up: the beat drops out and the rest is heard through snow. */
  soft: boolean;
  /** 0 to 1 over the last three seconds of a run. */
  rush: number;
  /** Which look is on and which chapter it is: they pick the lead, the key and the tune. */
  look: string; chapter: number;
};
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12), STEP = 60 / 104 / 4;
type Bar = { root: number; pad: number[]; bells: number[] };
// Two songs of eight bars. Notes are MIDI numbers.
const SONGS: { bars: Bar[]; tune: [number, number, number][]; bass: [number, number, number][] }[] = [
  {
    bars: [
      { root: 38, pad: [53, 57, 60, 64], bells: [74, 81, 77, 84] }, { root: 34, pad: [53, 57, 58, 62], bells: [74, 82, 77, 81] },
      { root: 41, pad: [52, 57, 60, 65], bells: [76, 84, 77, 81] }, { root: 36, pad: [52, 55, 62, 64], bells: [74, 79, 76, 83] },
      { root: 38, pad: [53, 57, 60, 64], bells: [74, 81, 77, 84] }, { root: 34, pad: [53, 57, 58, 62], bells: [74, 82, 77, 81] },
      { root: 43, pad: [53, 58, 62, 65], bells: [74, 82, 79, 86] }, { root: 33, pad: [55, 58, 61, 64], bells: [73, 79, 76, 82] },
    ],
    // step from the start, note, length in steps
    tune: [[4, 69, 2], [6, 72, 2], [8, 74, 5], [14, 76, 2], [16, 77, 4], [20, 76, 2], [22, 74, 6], [30, 72, 2], [32, 69, 8], [42, 67, 2], [44, 69, 2], [46, 72, 2], [48, 67, 10], [60, 65, 2], [62, 67, 2],
      [64, 69, 3], [68, 72, 2], [70, 74, 6], [78, 77, 2], [80, 81, 4], [84, 79, 2], [86, 77, 6], [94, 76, 2], [96, 74, 6], [104, 77, 3], [108, 76, 2], [110, 74, 2], [112, 73, 8], [122, 76, 4]],
    bass: [[0, 0, 3], [3, 0, 1], [6, 12, 2], [10, 0, 2], [11, 7, 1], [14, 10, 2]],
  },
  {
    bars: [
      { root: 35, pad: [50, 57, 61, 66], bells: [73, 78, 81, 85] }, { root: 43, pad: [50, 54, 59, 66], bells: [74, 78, 81, 86] },
      { root: 38, pad: [54, 57, 61, 64], bells: [73, 78, 76, 81] }, { root: 33, pad: [52, 57, 59, 64], bells: [71, 76, 81, 83] },
      { root: 35, pad: [50, 57, 61, 66], bells: [73, 78, 81, 85] }, { root: 43, pad: [50, 54, 59, 66], bells: [74, 78, 81, 86] },
      { root: 40, pad: [50, 55, 59, 66], bells: [74, 79, 78, 83] }, { root: 42, pad: [52, 58, 61, 64], bells: [73, 78, 82, 85] },
    ],
    tune: [[0, 78, 3], [3, 76, 1], [4, 74, 4], [10, 73, 2], [12, 74, 4], [18, 71, 2], [20, 74, 2], [22, 78, 6], [32, 76, 3], [35, 74, 1], [36, 73, 4], [42, 69, 2], [44, 71, 2], [46, 73, 2], [48, 71, 10],
      [64, 78, 3], [67, 81, 1], [68, 83, 4], [74, 81, 2], [76, 78, 4], [82, 76, 2], [84, 74, 2], [86, 78, 6], [96, 79, 3], [99, 78, 1], [100, 76, 4], [106, 74, 2], [108, 76, 3], [112, 73, 4], [118, 70, 2], [120, 73, 6]],
    bass: [[0, 0, 2], [4, 0, 1], [6, 7, 2], [8, 12, 2], [11, 10, 1], [12, 7, 2], [15, -2, 1]],
  },
];
/** What plays the tune in each look. */
type Lead = { wave: OscillatorType; second?: OscillatorType; ratio: number; attack: number; hold: number; cut: number; vol: number; wobble: number; up: number };
const LEADS: Record<string, Lead> = {
  linocut: { wave: "sawtooth", second: "triangle", ratio: 1, attack: 0.004, hold: 0.55, cut: 2100, vol: 0.15, wobble: 0, up: 0 }, // plucked wire
  knitwear: { wave: "triangle", second: "sine", ratio: 2, attack: 0.05, hold: 1.05, cut: 2600, vol: 0.2, wobble: 5, up: 0 }, // a wooden flute
  "pencil-test": { wave: "sine", second: "sine", ratio: 3, attack: 0.03, hold: 0.9, cut: 5200, vol: 0.13, wobble: 9, up: 12 }, // whistling
  "ski-poster": { wave: "sawtooth", second: "sawtooth", ratio: 1.006, attack: 0.03, hold: 0.95, cut: 1500, vol: 0.11, wobble: 4, up: 0 }, // brass
  "toy-theatre": { wave: "sine", second: "sine", ratio: 4, attack: 0.002, hold: 1.6, cut: 7000, vol: 0.13, wobble: 0, up: 12 }, // a musical box
};
export class Band {
  step = 0;
  next: number;
  private c: BaseAudioContext; private all: BiquadFilterNode; private drums: GainNode; private wet: GainNode; private echo: GainNode; private hiss: AudioBuffer; private duck: GainNode;
  constructor(c: BaseAudioContext, out: AudioNode) {
    this.c = c; this.next = c.currentTime + 0.08;
    const gain = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.all = c.createBiquadFilter(); this.all.type = "lowpass"; this.all.frequency.value = 900; this.all.Q.value = 0.4; this.all.connect(out);
    this.duck = gain(1, this.all); this.drums = gain(0, this.all);
    // A wide cold room, and a dotted echo that feeds back into itself.
    const long = Math.floor(c.sampleRate * 2.6), room = c.createBuffer(2, long, c.sampleRate); let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let ch = 0; ch < 2; ch++) { const d = room.getChannelData(ch); let low = 0; for (let i = 0; i < long; i++) { const u = i / long; low += (rnd() - low) * (0.75 - 0.6 * u); d[i] = low * (1 - u) ** 3.2; } }
    const verb = c.createConvolver(); verb.buffer = room; verb.connect(this.duck); this.wet = gain(0.85, verb);
    const delay = c.createDelay(1); delay.delayTime.value = STEP * 3; const back = gain(0.38, delay), tone = c.createBiquadFilter(); tone.type = "highpass"; tone.frequency.value = 500; delay.connect(tone); tone.connect(back); tone.connect(this.duck); tone.connect(this.wet); this.echo = gain(0.3, delay);
    this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const h = this.hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = rnd();
  }
  private note(t: number, n: number, len: number, vol: number, wave: OscillatorType, o: { cut?: number; attack?: number; to?: AudioNode[]; pan?: number; wobble?: number; bend?: number; q?: number; sweep?: number } = {}) {
    const c = this.c, osc = c.createOscillator(), g = c.createGain(), a = o.attack ?? 0.005; osc.type = wave; osc.frequency.value = hz(n);
    if (o.bend) { osc.frequency.setValueAtTime(hz(n) * o.bend, t); osc.frequency.exponentialRampToValueAtTime(hz(n), t + 0.07); }
    if (o.wobble) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = 5.2; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(o.wobble, t + Math.min(0.5, len)); l.connect(k).connect(osc.detune); l.start(t); l.stop(t + len + 0.3); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + Math.max(a, len * 0.55), len * 0.22); let end: AudioNode = osc;
    if (o.cut) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.Q.value = o.q ?? 0.7; f.frequency.setValueAtTime(o.cut * (o.sweep ?? 1), t); f.frequency.setTargetAtTime(o.cut, t, 0.08); end.connect(f); end = f; }
    end.connect(g); let last: AudioNode = g; if (o.pan) { const p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); last = p; } for (const to of o.to ?? [this.duck]) last.connect(to);
    osc.start(t); osc.stop(t + len * 1.9 + 0.1);
  }
  private puff(t: number, len: number, vol: number, type: BiquadFilterType, f: number, q = 0.8, to: AudioNode = this.drums) {
    const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(to); s.start(t, ((t * 7919) % 0.7)); s.stop(t + len + 0.02);
  }
  /** Plays every step that is due in the next moment. */
  play(until: number, m: Mood) {
    const c = this.c; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05; // Came back from a sleeping tab.
    this.all.frequency.setTargetAtTime(m.soft ? 1300 : 16000, c.currentTime, 0.25); this.drums.gain.setTargetAtTime(m.soft ? 0 : 1, c.currentTime, 0.12);
    while (this.next < until) { this.beat(this.next + (this.step % 2 ? STEP * 0.17 : 0), m); this.next += STEP; this.step++; }
  }
  private beat(t: number, m: Mood) {
    const song = SONGS[m.chapter % 2], up = [0, 3, -2, 0, 2, -3, 1, -1, 0][m.chapter] ?? 0, i = this.step % 16, bar = Math.floor(this.step / 16), b = song.bars[bar % 8], part = Math.floor(bar / 8) % 5, at = this.step % 128;
    // Five parts of eight bars: groove, tune, groove with answer, tune, and a quiet one with no drums under it.
    const calm = part === 4, tune = part === 1 || part === 3, fill = bar % 8 === 7;
    if (i === 0) for (const [k, n] of b.pad.entries()) for (const d of [-0.06, 0.07]) this.note(t, n + up + d, STEP * 17, 0.034, "sawtooth", { cut: calm ? 2100 : 1300, attack: 0.5, pan: Math.sign(d) * (0.55 + k * 0.12), to: [this.duck, this.wet] });
    // Bells: a pattern of three over a beat of four, so it never quite lands in the same place.
    if (!m.soft || i % 4 === 0) if (this.step % 3 !== 1 || calm) { const n = b.bells[(this.step * 3 + bar) % 4] + up + (m.echoes > 1 && this.step % 6 === 3 ? 12 : 0), v = (i % 4 === 0 ? 0.095 : 0.062) * (tune ? 0.72 : 1); this.note(t, n, 0.5, v, "sine", { pan: Math.sin(this.step * 1.3) * 0.6, to: [this.duck, this.echo, this.wet] }); this.note(t, n + 31.02, 0.12, v * 0.32, "sine", { pan: Math.sin(this.step * 1.3) * 0.6, to: [this.duck, this.wet] }); }
    if (!calm || bar % 8 > 3) for (const [s, n, len] of song.bass) if (s === i) { this.note(t, b.root + up + n, STEP * len * 0.9, 0.165, "triangle", { cut: 900, sweep: 1.6 }); this.note(t, b.root + up + n, STEP * len * 0.8, 0.075, "sawtooth", { cut: 520, q: 5, sweep: 3.6 }); }
    // Boots in snow: a deep step, a crisp one, and a dusting on top.
    if (!calm) {
      if (i === 0 || i === 10 || (i === 7 && bar % 2 === 1)) { this.note(t, 31, 0.2, 0.4, "sine", { bend: 4.6, to: [this.drums] }); this.puff(t, 0.02, 0.22, "bandpass", 2400); this.duck.gain.setValueAtTime(0.72, t); this.duck.gain.linearRampToValueAtTime(1, t + STEP * 2.6); }
      if (i === 4 || i === 12) { this.puff(t, 0.17, 0.36, "bandpass", 1750, 0.7); this.puff(t + 0.012, 0.13, 0.24, "highpass", 4200); this.note(t, 53, 0.1, 0.08, "triangle", { bend: 1.6, to: [this.drums] }); }
      if (i % 2 === 0) this.puff(t, i % 4 === 2 ? 0.1 : 0.035, i % 4 === 2 ? 0.2 : 0.13, "highpass", 7400); else if (m.echoes > 0) this.puff(t, 0.03, 0.09, "highpass", 8600);
      if (fill && i > 11) this.puff(t, 0.06, 0.1 + (i - 12) * 0.03, "bandpass", 1500 + i * 60, 1.2);
    } else if (i === 0 || i === 6 || i === 12) this.puff(t, 0.12, 0.05, "bandpass", 3400, 0.6);
    // The more echoes, the more hands: a second bell line, then a low answer, then chords on the off beat.
    if (m.echoes > 1 && !m.soft && (i === 3 || i === 11)) for (const n of b.pad.slice(1)) this.note(t, n + 12 + up, 0.16, 0.032, "square", { cut: 2600, to: [this.duck, this.echo], pan: 0.35 });
    if (m.echoes > 3 && !m.soft && i === 8) this.note(t, b.pad[3] + 24 + up, 0.7, 0.03, "sine", { to: [this.echo, this.wet, this.duck], pan: -0.5 });
    const L = LEADS[m.look] ?? LEADS.knitwear, sing = (n: number, len: number, v: number, pan = 0) => { const q = n + up + L.up; this.note(t, q, STEP * len * L.hold, L.vol * v, L.wave, { cut: L.cut, attack: L.attack, wobble: L.wobble, sweep: 1.7, pan, to: [this.duck, this.echo, this.wet] }); if (L.second) this.note(t, q + 12 * Math.log2(L.ratio), STEP * len * L.hold * (L.ratio > 2 ? 0.4 : 0.9), L.vol * v * (L.ratio > 1.5 ? 0.28 : 0.7), L.second, { cut: L.cut, attack: L.attack, wobble: L.wobble, pan, to: [this.duck, this.wet] }); };
    if (tune || (m.soft && part !== 4)) for (const [s, n, len] of song.tune) if (s === at) sing(n, len, m.soft ? 0.55 : 1);
    if (part === 2 && !m.soft) for (const [s, n, len] of song.tune) if (s === (at + 64) % 128 && s % 32 >= 16) sing(n - 12, len, 0.7, -0.3);
    // The last three seconds of a run tighten up.
    if (m.rush > 0) { this.puff(t, 0.05, 0.05 + 0.09 * m.rush, "highpass", 5000 + 4000 * m.rush); if (i % 2 === 0) this.note(t, b.root + 36 + up + Math.round(m.rush * 7), 0.09, 0.035 + 0.04 * m.rush, "square", { cut: 2400 }); }
  }
}
