// One joke for each room, told by the balls themselves. Every scene is written in the order it happens: who goes where, who says what, and then it waits.
import type { Cue } from "./scenes.ts";
import type { Key, Prop, Say, Show, Stage } from "./gags.ts";
/** Who takes part: the ball, the door and the mountains. Echoes count from 0. */
const ME = -1, DOOR = -2, HILLS = -3;
type At = { t: number; u: number; h: number; size: number };
type Span = [number, number];
const odd = (n: number) => { const q = Math.sin(n * 91.7 + 4.1) * 24634.63; return q - Math.floor(q); };

/** Writes a scene down as it is told. `t` is the moment it has got to. */
class Scene {
  t = 0; s: Stage; n: number; says: Say[] = []; more: Partial<Show> & { cues: [number, Cue, number?][]; quakes: Span[]; puffs: [number, number, number?][]; bonks: number[] } = { cues: [], quakes: [], puffs: [], bonks: [] };
  private keys = new Map<number, Key[]>(); private last = new Map<number, At>(); private opens: Span[] = []; private since = -1; private turns: [number, number, number][] = []; private tops: [number, number, boolean][] = []; private shakes: [number, number, number, number][] = []; private slides: [number, number, number][] = []; private whirls: [number, number, number, number][] = []; private gone = new Set<number>();
  constructor(s: Stage) {
    this.s = s; this.n = s.n; this.put(ME, [22, s.a, 0, 20]); this.each((i) => this.put(i, [34 + i * 4, this.q(i), 0, 34, "lin"])); this.t = s.n ? 38 + s.n * 4 : 28;
  }
  each(f: (i: number) => void) { for (let i = 0; i < this.n; i++) f(i); }
  /** Where echo i queues. */
  q(i: number) { return this.s.a + this.s.gap * (i + 1); }
  at(who: number) { return this.last.get(who) ?? { t: 0, u: 0, h: 0, size: 1 }; }
  private put(who: number, k: Key) { const [t, u, h = 0, , , size = this.at(who).size] = k; if (!this.keys.has(who)) this.keys.set(who, []); if (t < this.at(who).t) throw new Error("two moves at once: " + who + " at " + t); this.keys.get(who)!.push(k); this.last.set(who, { t, u, h, size }); }
  /** Someone sets off now and gets there in `dur` ticks. An echo nobody made stays out of it. */
  go(who: number, dur: number, u: number, h = 0, arc = 0, ease: Key[4] = "lin", size?: number, wait = 0) {
    if (who >= this.n || this.gone.has(who)) return this; const p = this.at(who), t = this.t + wait; if (p.t < t) this.put(who, [t, p.u, p.h, 0, "lin", p.size]); this.put(who, [t + dur, u, h, arc, ease, size ?? p.size]); return this;
  }
  hop(who: number, high = 24, dur = 14, wait = 0) { const p = this.at(who); return this.go(who, dur, p.u, p.h, high, "lin", undefined, wait); }
  wait(t: number) { this.t += t; return this; }
  /** Says it now. The scene goes on meanwhile. Without that echo the door says it. */
  tell(who: number, text: string, more = 0) { const long = Math.max(36, Math.min(80, text.length * 3)) + more; this.says.push([this.t, this.t + long, who >= this.n ? DOOR : who, text]); return long; }
  /** Says it, and everyone hears it out. */
  say(who: number, text: string, more = 0) { return this.wait(this.tell(who, text, more) + 5); }
  cue(cue: Cue, i = 0, wait = 0) { this.more.cues.push([this.t + wait, cue, i]); return this; }
  puff(u: number, h = 0, wait = 0) { this.more.puffs.push([this.t + wait, u, h]); return this; }
  quake(k: number, wait = 0) { this.more.quakes.push([this.t + wait, k]); return this; }
  /** Something hits the door. */
  knock(k = 6) { this.more.bonks.push(this.t); return this.cue("bonk").quake(k).puff(40, 8); }
  /** Something lands. */
  thud(u: number, k = 5, wait = 0) { return this.cue("bonk", 2, wait).quake(k, wait).puff(u, 0, wait); }
  open() { this.since = this.t; return this; }
  shut() { this.opens.push([this.since, this.t]); this.since = -1; return this; }
  /** 1 is towards the door, -1 away from it. Lasts until the next turn. */
  look(who: number, way: number) { this.turns.push([this.t, who, way]); return this; }
  /** Up on the ceiling, or down again. */
  over(who: number, on: boolean, wait = 0) { this.tops.push([this.t + wait, who, on]); return this; }
  shake(who: number, dur: number, k = 1.6) { this.shakes.push([this.t, this.t + dur, who, k]); return this; }
  slide(who: number, dur: number) { this.slides.push([this.t, this.t + dur, who]); return this; }
  whirl(who: number, dur: number, k: number, from = this.t) { this.whirls.push([from, from + dur, who, k]); return this; }
  /** Rolls in through the door. */
  enter(who: number, wait = 0) {
    if (who >= this.n || this.gone.has(who)) return 0; const p = this.at(who), dur = Math.max(11, Math.ceil(Math.abs(p.u) / 11), Math.ceil(p.h / 11)), t = this.t + wait; if (p.t < t) this.put(who, [t, p.u, p.h, 0, "lin", p.size]);
    this.put(who, [t + dur, 0, 2, p.h > 10 ? 0 : 9, "in", p.size]); this.put(who, [t + dur + 8, 0, 3, 0, "lin", 0.001]); this.gone.add(who); return wait + dur;
  }
  /** Bell number k swings. */
  ring(k: number) { (this.more.rings ??= []).push([this.t, k]); return this; }
  /** Stops shivering. */
  calm(who: number, wait = 0) { for (const q of this.shakes) if (q[2] === who && q[1] > this.t + wait) q[1] = this.t + wait; return this; }
  /** Already inside: nothing more to do for this one. */
  vanish(who: number) { this.gone.add(who); return this; }
  /** Gone from the picture, for whatever reason. */
  lose(who: number) { if (who < this.n) { const p = this.at(who); this.put(who, [this.t, p.u, p.h, 0, "lin", p.size]); this.put(who, [this.t + 1, p.u, p.h, 0, "lin", 0.001]); this.gone.add(who); } return this; }
  /** Everyone who is still outside goes in, the light bursts out and the door shuts. */
  end(gap = 9, first = [ME]): Show {
    if (this.since < 0) this.open().wait(12); let flash = 0, late = 0, k = 0; const all = [...first, ME, ...Array.from({ length: this.n }, (_, i) => i)].filter((w, i, l) => l.indexOf(w) === i && !this.gone.has(w));
    for (const who of all) { const at = this.enter(who, gap * k++); flash ||= this.t + at; late = Math.max(late, this.t + at); }
    flash ||= this.t; late = Math.max(late, flash); this.opens.push([this.since, late + 16]);
    const now = (list: [number, number, number][], who: number, t: number) => list.findLast((q) => q[1] === who && q[0] <= t)?.[2], doors = this.keys.get(DOOR);
    return {
      ...this.more, says: this.says, open: this.opens, flash: [flash], stop: late + 52, ball: this.keys.get(ME)!, echo: (i) => this.keys.get(i)!, ...(doors ? { door: doors } : {}),
      look: (who, t) => now(this.turns, who, t) ?? 1, flip: (who, t) => !!this.tops.findLast((q) => q[1] === who && q[0] <= t)?.[2], slide: (who, t) => this.slides.some(([a, b, w]) => w === who && t >= a && t < b),
      strain: (who, t) => { const q = this.shakes.find(([a, b, w]) => w === who && t >= a && t < b); return q ? Math.sin(t * 1.35 + who) * q[3] : 0; }, whirl: (who, t) => this.whirls.find(([a, b, w]) => w === who && t >= a && t < b)?.[3] ?? 0,
    };
  }
}
const joke = (tell: (d: Scene, s: Stage) => Show) => ({ least: 0, play: (s: Stage) => tell(new Scene(s), s) });
const still = (kind: Prop["kind"], u: number, more: Partial<Prop> = {}): Prop => ({ kind, u, ...more });

export const jokes: Record<string, { least: number; play(s: Stage): Show }> = {
  /** Through the Glass. */
  window: joke((d) => {
    const pane = still("glass", 50, { keys: [[20, 50, 260], [34, 50, 0, 0, "in"]] }); d.more.props = [pane]; d.open().wait(6).cue("bonk", 3, 34 - d.t).quake(3, Math.max(0, 34 - d.t));
    d.wait(4).say(DOOR, "Mind the window.").say(ME, "What window?").go(ME, 16, 134, 0, 0, "out").wait(18).go(ME, 12, 66, 0, 0, "in").wait(12); d.more.smash = d.t; d.cue("smash").quake(9).puff(50, 10).go(ME, 14, 34, 0, 8).each((i) => d.hop(i, 18));
    return d.wait(20).say(DOOR, "That window.").end();
  }),
  /** The Spring. */
  boing: joke((d, s) => {
    d.more.props = [still("spring", s.a)]; d.each((i) => d.go(i, 16, d.q(i) + 34, 0, 10)); const up = () => d.cue("boing").puff(s.a).go(ME, 28, s.a, 320, 0, "out").wait(20), down = () => d.go(ME, 26, s.a, 0, 0, "in").wait(26);
    up().say(0, d.n ? "There I go." : "There you go.").say(0, "Any second now."); down(); up().say(0, "Oh, come on.").go(ME, 26, 44, 0, 0, "in").wait(26).thud(44, 7); return d.wait(16).end();
  }),
  /** The Cog. */
  treadmill: joke((d, s) => {
    const mid = s.a - 6; d.more.props = [still("belt", mid, { w: 104 })]; d.go(ME, 10, mid).each((i) => d.go(i, 16, d.q(i) + 34, 0, 10)); d.wait(18); const from = d.t; d.cue("lift").say(ME, "Are we there yet?").say(0, "No.").say(ME, "Are we there yet?").say(0, "That's a treadmill."); d.whirl(ME, d.t - from, 0.32, from).go(ME, 18, 38, 0, 40); return d.wait(24).say(ME, "I was training.").end();
  }),
  /** Updraft. */
  hands: joke((d, s) => {
    const fan = still("fan", s.a - 10, { on: [0, 0] }); d.more.props = [fan]; const from = d.t + 6; d.each((i) => d.go(i, 16, d.q(i) + 26, 0, 10)); d.go(ME, 10, s.a - 10).wait(12).cue("lift").go(ME, 36, s.a - 10, 104, 0, "out").whirl(ME, 170, 0.05).wait(34);
    d.go(ME, 30, s.a - 10, 92); d.wait(4).say(ME, "Look, no hands!"); d.go(ME, 40, s.a - 10, 104).say(0, d.n ? "We never had any." : "You never had any."); fan.on = [from, d.t]; d.wait(6).say(ME, "Oh.").go(ME, 15, s.a - 10, 0, 0, "in").wait(15).thud(s.a - 10, 8); return d.wait(20).end();
  }),
  /** The Frozen Garden. */
  garden: joke((d) => {
    const who = d.n ? 0 : ME; if (d.n) d.go(ME, 20, 124).each((i) => i && d.go(i, 20, 158 + i * 38, 0, 10)); d.go(who, 20, 58, 0, 34).wait(20).thud(58, 3).go(who, 16, 58, -8, 0, "lin", 0.02).wait(18); const planted = d.t; if (d.n) d.say(ME, "I planted a snowball."); d.say(DOOR, d.n ? "And?" : "Hello?"); d.shake(ME, 30, 1).cue("rumble").quake(3).quake(3, 10).quake(4, 20).wait(34);
    const up = d.t; d.cue("pop").quake(7).puff(58).go(who, 16, 58, 0, 40, "lin", 1.8).wait(26).say(who, "I've grown as a person."); d.go(who, 8, 58, 0, 0, "lin", 1.5);
    d.more.snow = (t, put) => { if (t < planted - 8 || t > up + 26) return; const g = Math.max(0, (t - up) / 26), a = Math.min(1, (t - planted + 8) / 10); for (let i = 0; i < 7; i++) put(58 + (i - 3) * 9 * a * (1 + g * 4), 3 + (3 - Math.abs(i - 3)) * 4 * a + g * (1 - g) * 200 * odd(i), 9 * a * (1 - g), i, g * 3); };
    return d.wait(10).end(10, [who]);
  }),
  /** Two Bells. */
  snowwho: joke((d) => {
    d.more.props = [still("bell", 66)]; for (let i = 0; i < 2; i++) d.go(ME, 9, 74, 34, 0, "out").wait(9).cue("ding", i).ring(0).go(ME, 9, 84, 0, 0, "in").wait(i ? 12 : 16);
    return d.say(DOOR, "Who's there?").say(ME, "Snow.").say(DOOR, "Snow who?").say(ME, "Snow time to explain!").end(6);
  }),
  /** The Lantern Line. */
  tickets: joke((d, s) => {
    d.wait(6).say(DOOR, "Tickets, please.").hop(ME).say(ME, "One group ticket.").say(DOOR, "How many people?"); d.look(ME, -1).say(ME, "Just me."); d.look(ME, 1); d.each((i) => i < 2 && d.hop(i).say(i, i ? "Me too." : "And me.")); d.say(DOOR, "...Checks out.").open();
    for (let k = 0; k < 2; k++) { d.cue("choo", k).puff(s.a - k * 22, 20).go(ME, 12, s.a - 22 - k * 22).each((i) => d.go(i, 12, d.q(i) - 22 - k * 22)); d.wait(16); } return d.end(7);
  }),
  /** The Paradox Garden. */
  rent: joke((d, s) => {
    d.wait(4).say(DOOR, "Which one is the real you?").hop(ME, 30).tell(ME, "Me!"); d.each((i) => d.hop(i, 30, 14, i * 3)); d.wait(16); d.each((i) => i < 2 && d.say(i, "Me!")); d.wait(d.n ? 0 : 24).say(DOOR, "The real one pays rent."); d.wait(8);
    d.look(ME, -1).each((i) => d.look(i, -1)); d.cue("whoosh").puff(s.a); d.go(ME, 32, 350, 0, 0, "in").each((i) => d.go(i, 26, 350, 0, 0, "in")); d.wait(42).say(DOOR, "Every time.").open().look(ME, 1).each((i) => d.look(i, 1)); d.go(ME, 26, 60, 0, 0, "lin").each((i) => d.go(i, 26, 100 + i * 34, 0, 0, "lin")); return d.wait(28).end(8);
  }),
  /** The Sky Harbor. */
  boarding: joke((d, s) => {
    d.open().wait(6).say(DOOR, "Now boarding group one."); let k = 0; d.each((i) => { d.enter(i, k++ * 9); }); d.wait(d.n ? 12 : 0); d.go(ME, 18, 58).wait(20).say(DOOR, "You are group nine."); d.go(ME, 24, s.a + 30, 0, 0, "out").wait(26); if (!d.n) d.say(ME, "It's only me."); else d.look(ME, -1).say(ME, "But I'm all of them!").look(ME, 1);
    return d.say(DOOR, "Last call for group nine!").cue("whoosh").end();
  }),
  /** Fall Up. */
  upstairs: joke((d) => {
    d.more.props = [still("roof", 0)]; d.over(ME, true, 6).cue("whoosh").go(ME, 24, 40, 136, 0, "lin").wait(26); d.look(ME, 1).say(ME, "Who put the door up there?").say(DOOR, "Turn around."); d.look(ME, -1).wait(16).look(ME, 1).say(ME, "I like it here.").over(ME, false, 4).cue("lift").wait(6).go(ME, 17, 44, 0, 0, "in").wait(17).thud(44, 8); return d.wait(12).say(ME, "Never mind.").end();
  }),
  /** The Inverted Sea. */
  flipside: joke((d) => {
    d.more.props = [still("roof", 0)]; const swap = (up: number, down: number) => { d.cue("whoosh").over(up, true, 8).over(down, false, 8); d.go(up, 20, d.at(up).u, 136).go(down, 20, d.at(down).u, 0).wait(24); };
    if (d.n) { d.go(ME, 12, 70).over(0, true, 8).go(0, 22, 124, 136); d.wait(26).look(0, 1).say(0, "You're upside down.").say(ME, "No, you are."); swap(ME, 0); d.say(ME, "You're upside down.").say(0, "No, you are."); swap(0, ME); }
    else { d.go(ME, 12, 70).wait(14).say(DOOR, "You're upside down."); swap(ME, 0); d.say(ME, "Now you are."); swap(0, ME); d.over(ME, false).go(ME, 18, 70); d.wait(20); }
    d.say(DOOR, "I'm dizzy."); if (d.n) d.over(0, false, 6).go(0, 18, 104, 0, 0, "in").wait(18).thud(104, 4); return d.wait(4).end();
  }),
  /** Needle Pass. */
  sneeze: joke((d, s) => {
    d.look(ME, -1).wait(4); for (const [k, text] of ["Ah...", "Ah...", "AAAH..."].entries()) { d.go(ME, 14, s.a, 0, 0, "out", 1.2 + k * 0.22).shake(ME, 34, 0.6 + k * 0.7).say(ME, text); d.wait(-3); }
    d.open(); const at = d.t; d.more.signs = [[at, at + 44, s.a + 30, 104, "CHOO!", -0.09]]; d.cue("sneeze").quake(11).puff(s.a, 8).each((i) => d.go(i, 26, 340, 0, 26 + i * 8, "out").whirl(i, 26, 0.2)); d.go(ME, 7, 0, 2, 10, "lin", 1).go(ME, 7, 0, 3, 0, "lin", 0.001, 7); d.more.snow = (t, put) => { const e = t - at; if (e < 0 || e > 34) return; for (let i = 0; i < 26; i++) { const v = 4 + odd(i) * 9; put(s.a + 24 + v * e * (1 - e / 90), 20 + (odd(i + 40) - 0.35) * e * 3.4, (3 + odd(i + 9) * 9) * (1 - e / 36), i, e * 0.2); } };
    d.vanish(ME); d.wait(46); if (d.n) { d.each((i) => d.go(i, 26, 70 + i * 32)); d.wait(28).say(0, "Bless me."); } else d.say(DOOR, "Bless you."); return d.end();
  }),
  /** Glass Horizon. */
  wipe: joke((d, s) => {
    d.wait(4).say(DOOR, "Wipe the snow off first.").say(ME, "Sure."); for (let k = 0; k < 4; k++) { const size = [0.8, 0.6, 0.42, 0.28][k]; d.cue("brush").puff(s.a - 24).go(ME, 8, s.a - 26, 0, 0, "lin", (d.at(ME).size + size) / 2).wait(8).puff(s.a + 4).go(ME, 8, s.a, 0, 0, "lin", size).wait(9); }
    d.wait(8).say(ME, "Better?").say(DOOR, "...Where did you go?"); d.each((i) => i < 1 && d.say(i, "I'm keeping mine on.")); return d.end();
  }),
  /** Falling Stars. */
  wish: joke((d, s) => {
    const star = still("star", s.a, { keys: [[0, -900, 300]] }); d.more.props = [star]; d.look(ME, 1).say(ME, "I wish for a star."); star.keys!.push([d.t + 3, -900, 300], [d.t + 4, s.a, 300], [d.t + 22, s.a, 40, 0, "in"], [d.t + 64, s.a - 330, 260, 40, "lin"], [d.t + 65, -900, 300]); d.cue("star", 0, 4).wait(22).thud(s.a, 9).cue("ding", 2).go(ME, 4, s.a, 0, 0, "lin", 0.7).wait(4).go(ME, 14, s.a, 0, 0, "out", 1); d.each((i) => d.hop(i, 16)); d.wait(24).say(ME, "Ow. Thank you."); d.each((i) => i < 1 && d.say(i, "I'll wish for a hat.")); return d.end();
  }),
  /** Rope Ring. */
  swing: joke((d) => {
    const u0 = 66, h0 = 150, long = 104, a = (k: number) => Math.cos(k * 0.0785) * 0.95, spot = (k: number): [number, number] => [u0 + Math.sin(a(k)) * long, h0 - Math.cos(a(k)) * long]; d.more.props = [still("ring", u0, { h: h0 + 19 })]; d.cue("hop").go(ME, 16, ...spot(0), 18).wait(16); const from = d.t, dur = 260; d.more.rope = [from, from + dur, u0, h0];
    const back = d.t; for (let k = 4; k <= dur; k += 4) { d.go(ME, 4, ...spot(k)); d.wait(4); } d.t = back + 10; d.say(ME, "Wheee!").wait(10).say(ME, "Wheee!").wait(8).say(ME, "How do I get off?").say(DOOR, "Let go."); d.t = back + dur; d.cue("whoosh").go(ME, 24, d.at(ME).u - 60, 0, 30, "lin").wait(24).thud(d.at(ME).u, 7).whirl(ME, 30, 0.2); return d.wait(14).say(ME, "Good tip.").end();
  }),
  /** First Flight. */
  captain: joke((d, s) => {
    d.cue("lift").go(ME, 34, s.a + 10, 116, 0, "out").wait(34); d.go(ME, 90, s.a - 34, 122).tell(ME, "This is your captain speaking."); d.wait(92).go(ME, 58, 48, 116).say(ME, "We have no plane."); d.wait(4).go(ME, 14, 46, 0, 0, "in").wait(14).thud(46, 10).puff(46, 20).go(ME, 4, 46, 0, 0, "lin", 0.72).wait(4).go(ME, 16, 46, 0, 0, "out", 1).wait(20); d.each((i) => d.hop(i, 22, 12, i * 4)); return d.say(0, "Nice landing.").end();
  }),
  /** The Western Bough. */
  duel: joke((d) => {
    const f = 84; d.go(ME, 14, f); d.go(0, 26, -f, 0, 44).look(0, -1); for (let i = 1; i < d.n; i++) d.go(i, 20, 200 + i * 34); d.wait(30); const at = d.t; d.more.snow = (t, put) => { const e = t - at; if (e < 0 || e > 74) return; put(300 - e * 7.2, 12 + Math.abs(Math.sin(e * 0.16)) * 22, 11, 3, e * 0.2); }; d.cue("whoosh").wait(52);
    if (d.n) d.say(ME, "This door is too small for two.").wait(6).say(DOOR, "Have you tried taking turns?").wait(8).say(0, "...Works for me."); else d.say(ME, "Draw.").say(DOOR, "I'm a door.").say(ME, "...Fair."); return d.end(14);
  }),
  /** Shatterflight. */
  bowling: joke((d) => {
    d.each((i) => d.go(i, 20, 58 + i * 34, 0, 20)); d.look(ME, 1).go(ME, 26, 250).wait(30).shake(ME, 26, 1).cue("lift").wait(26); const u = d.n ? 58 + d.n * 34 : 80; d.cue("whoosh").go(ME, 20, u, 0, 0, "in").wait(20); const at = d.t; d.cue("strike").quake(10).puff(u, 8).puff(60, 20); d.go(ME, 12, 36, 0, 0, "out");
    d.each((i) => d.go(i, 34, 96 + i * 44, 0, 84 + (i % 2) * 34).whirl(i, 34, 0.35)); d.more.signs = [[at + 4, at + 56, 60, 128, "STRIKE!"]]; const lone = !d.n; if (lone) d.more.snow = (t, put) => { const e = Math.max(0, t - at); if (e > 40) return; for (let i = 0; i < 4; i++) put(54 + (i % 3) * 13 + e * (odd(i) - 0.2) * 7, (i === 3 ? 26 : 11) + e * 6 - e * e * 0.16, 12, i, e * 0.2); };
    d.wait(36).each((i) => d.thud(96 + i * 44, 2, i * 3)); d.wait(24).say(0, "Whose idea was this?").say(ME, d.n ? "Technically, yours." : "Mine. Worth it."); return d.end();
  }),
  /** Two Golden Rings. */
  marry: joke((d) => {
    d.more.props = [still("ring", 72, { h: 112 }), still("ring", 136, { h: 112 })]; d.go(0, 14, 136).go(ME, 14, 72); for (let i = 1; i < d.n; i++) d.go(i, 14, 190 + i * 24); d.look(ME, -1).wait(18).hop(ME, 12).say(ME, "Will you roll with me?").say(0, d.n ? "I am you." : "I'm a door.").say(ME, "So that's a yes?").wait(8).say(0, "...I do."); const at = d.t; d.look(ME, 1).cue("vow").open().hop(ME, 26).hop(0, 26);
    d.more.snow = (t, put) => { const e = t - at; if (e < 0 || e > 60) return; for (let i = 0; i < 22; i++) { const h = 210 - e * (2.6 + odd(i) * 2.2); if (h > 4) put(10 + odd(i + 30) * 190 + Math.sin(e * 0.15 + i) * 6, h, 2.5 + odd(i + 7) * 3.5, i, e * 0.1); } }; return d.wait(34).end(6);
  }),
  /** A Step of Ice. */
  slip: joke((d) => {
    d.more.props = [still("ice", 0)]; d.go(ME, 90, 66).say(ME, "One small step for a snowball...", 6); d.wait(Math.max(0, d.at(ME).t - d.t)); d.cue("whoosh").slide(ME, 30).go(ME, 26, -230, 0, 0, "lin").wait(26).cue("slam").quake(9).wait(20).say(DOOR, "One giant slide."); d.tell(ME, "I'm fine!"); d.wait(44); d.look(ME, -1).go(ME, 46, -62, 0, 0, "out").wait(48); return d.end();
  }),
  /** Stair of Snow. */
  judges: joke((d, s) => {
    d.go(ME, 14, s.a + 20, 0, 0, "out").wait(18).cue("lift").whirl(ME, 44, 0.42).go(ME, 44, -78, 0, 128, "lin").wait(44).thud(-78, 8).look(ME, -1).wait(12).say(ME, "Ta-da!"); if (d.n) d.hop(0).say(0, "I give me a ten."); d.say(DOOR, "Two.").say(ME, "Out of two?").say(DOOR, "Out of a hundred."); return d.end();
  }),
  /** A Bridge of One. */
  toll: joke((d) => {
    d.wait(4).say(DOOR, "The toll is one snowball."); if (d.n) { d.look(ME, -1).wait(34).say(0, "Why are you looking at me?"); const u = d.at(0).u; d.open().go(DOOR, 20, u, 0, 60).wait(20).cue("gulp").quake(8).puff(u).lose(0).wait(6).shut().go(DOOR, 22, 0, 0, 40).wait(22).thud(0, 5).look(ME, 1).wait(14).cue("burp"); d.say(DOOR, "Thank you.").say(ME, "I'll miss me."); }
    else { d.say(ME, "I am one snowball.").say(DOOR, "Exactly."); } return d.end();
  }),
  /** The Porcelain Tower. */
  museum: joke((d) => {
    d.more.signs = [[0, 0, -92, 74, "DO NOT TOUCH"]]; d.go(ME, 34, 62).wait(46).look(ME, -1).wait(18).look(ME, 1).wait(16).go(ME, 10, 42).wait(10); d.more.bonks.push(d.t); d.cue("ding", 0).wait(30); const fall = d.t; d.more.signs = [[0, fall, -92, 74, "DO NOT TOUCH"], [fall, 9999, -92, 6, "DO NOT TOUCH", 0.16]]; d.cue("smash").quake(10).puff(-92).puff(-60).go(ME, 10, 78, 0, 14).wait(30).say(ME, "It was like that.").say(0, d.n ? "I saw nothing. Twice." : "I saw everything."); return d.end();
  }),
  /** The Glass Staircase. */
  tower: joke((d) => {
    const u = 56, all = 8; d.go(ME, 12, 128); d.each((i) => d.go(i, 14, d.q(i) + 34)); const start = d.t; for (let i = 0; i < all; i++) d.cue("hop", 0, i * 9 + 8); d.wait(all * 9 + 14).say(ME, "Nobody move."); const boom = d.t + 8; d.wait(8).open().cue("slam").quake(8); d.tell(DOOR, "WELCOME HOME!");
    d.more.snow = (t, put) => { for (let i = 0; i < all; i++) { const e = (t - start - i * 9) / 8, r = 12.5 - i * 0.9, h = 10 + i * 17, f = t - boom - i * 1.5; if (e <= 0 || f > 90) continue; if (e < 1) put(128 + (u - 128) * e, 40 + (h - 40) * e + 60 * e * (1 - e), r, i, e * 3); else if (f < 0) put(u + Math.sin(t * 0.09) * i * 0.7, h, r, i); else { const x = u + (odd(i) * 1.1 - 0.25) * Math.min(f, 34) * 3, y = Math.max(r * 0.7, h + 2 * f - 0.3 * f * f); put(x, y, r * (f > 60 ? 1 - (f - 60) / 30 : 1), i, Math.min(f, 34) * 0.15); } } };
    d.wait(12).thud(80, 5).wait(38).say(ME, "...Thanks."); return d.wait(8).end();
  }),
  /** Two at Once: blue has only one thing to say. */
  same: joke((d) => { d.wait(6).say(ME, "I'm the original.").wait(6).look(ME, -1).say(ME, "Stop copying me.").wait(10).look(ME, 1).say(ME, "I'm a silly potato.").wait(12).hop(ME, 26).cue("hop").wait(8).say(ME, "Ha!"); return d.end(); }),
  /** Two at Dawn. */
  alarm: joke((d, s) => {
    d.look(ME, 1).go(ME, 20, s.a, 0, 0, "lin", 1.1).tell(ME, "Zzz...", 20); d.wait(62).cue("ding", 0).cue("ding", 1, 10).cue("ding", 0, 20).quake(3).say(DOOR, "Rise and roll!").say(ME, "Five more minutes."); d.each((i) => i < 1 && d.say(i, "I said that already.")); if (d.n) { d.go(0, 10, s.a + 30, 0, 0, "in").wait(10).cue("bonk").quake(5); } d.go(ME, 14, 48, 0, 16, "lin", 1); return d.wait(16).end();
  }),
  /** Crossed Tracks. */
  race: joke((d, s) => {
    d.wait(4).say(DOOR, "Ready...").shake(ME, 40, 1).say(DOOR, "Set...").cue("whoosh").go(ME, 9, 38, 0, 0, "in").wait(9).knock(7).go(ME, 12, 62, 0, 18).wait(24).say(DOOR, "I didn't say go."); d.go(ME, 24, s.a).wait(26).say(ME, "Sorry.").open(); d.tell(DOOR, "Go!"); d.cue("whoosh"); return d.wait(4).end(7);
  }),
  /** The Twin Peaks. */
  voicemail: joke((d) => { d.wait(4).hop(ME, 26).say(ME, "HELLOOO!").wait(10).say(HILLS, "This is the mountain.").say(HILLS, "Leave a message."); d.cue("beep").tell(HILLS, "BEEP."); return d.wait(48).say(ME, "It's just me.").end(); }),
  /** Leg Up. */
  peek: joke((d) => {
    d.go(0, 14, 58).go(ME, 24, 58, d.n ? 37 : 0, 50).wait(26); if (!d.n) d.cue("hop").go(ME, 16, 58, 40, 0, "out"); d.say(0, "What can you see?").say(ME, "More doors.").say(0, "How many?").say(ME, "Five. Don't let go."); d.go(0, 14, 92, 0, 0, "in").wait(6).go(ME, 11, 54, 0, 0, "in").wait(11).thud(54, 8).wait(14).say(0, "I have no hands."); return d.end();
  }),
  /** The Three Bells. */
  jazz: joke((d) => {
    const at = [50, 118, 186], who = [ME, 0, 1].map((w) => (w < d.n ? w : ME)); d.more.props = at.map((u) => still("bell", u)); for (const [k, u] of at.entries()) { if (who[k] !== ME || !k) d.go(who[k], 14, u + 6); } for (let i = 2; i < d.n; i++) d.go(i, 14, 214 + i * 14); d.wait(18);
    const hit = (k: number) => { if (who[k] === ME && Math.abs(d.at(ME).u - at[k]) > 20) { d.go(ME, 14, at[k] + 6).wait(14); } d.go(who[k], 8, at[k] + 4, 32, 0, "out").wait(8).ring(k).cue("ding", k).go(who[k], 9, at[k] + 6, 0, 0, "in").wait(12); }; hit(0); hit(1); hit(2); d.wait(4); if (d.at(ME).u > 80) d.go(ME, 16, 56).wait(18); d.go(ME, 8, 38, 0, 0, "in").wait(8).knock(8).cue("sour").go(ME, 10, 56, 0, 12).wait(20);
    d.say(0, "That was the wrong note.").say(ME, "It's jazz."); return d.end();
  }),
  /** Below the Ice. */
  cold: joke((d) => {
    d.shake(ME, 400, 1.5).each((i) => d.shake(i, 400, 1.3)); d.wait(6).say(ME, "I'm f-f-freezing!").say(0, d.n ? "We're snowballs." : "You're a snowball."); d.calm(ME).wait(22).say(ME, "...Oh. Right."); if (d.n > 1) d.each((i) => i > 0 && i < 3 && d.calm(i, 8 * i)); d.calm(0); d.wait(12); if (d.n > 1) d.say(d.n - 1, "Then who has my socks?"); return d.end();
  }),
  /** Clockwork River. */
  late: joke((d) => {
    d.go(ME, 12, 62).wait(14).say(DOOR, "You're late.").say(ME, "I'm six seconds early!").say(DOOR, "Then wait."); for (let k = 0; k < 5; k++) { d.cue("tick", k % 2).look(ME, k % 2 ? 1 : -1); d.each((i) => d.look(i, k % 2 ? 1 : -1)); d.wait(17); } d.look(ME, 1).each((i) => d.look(i, 1)); return d.cue("ding", 1).say(DOOR, "Now you're late.").wait(10).end();
  }),
};
