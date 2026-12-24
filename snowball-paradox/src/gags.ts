// The ways a room can end. Each one is a small script: who is where at which tick, who says what, and what the door is up to.
import type { Cue } from "./scenes.ts";
import { jokes } from "./jokes.ts";
/** Reach this place at tick t. u: distance from the door, on the side the ball came from. h: height over the floor. arc: how high the way there bows. */
export type Key = [t: number, u: number, h?: number, arc?: number, ease?: "in" | "out" | "lin", size?: number];
/** who: -1 the ball, 0 and up its echoes, -2 the door, -3 the mountains. */
export type Say = [from: number, to: number, who: number, text: string];
export type Show = {
  stop: number; ball: Key[]; echo(i: number): Key[]; open: [number, number][]; says: Say[]; door?: Key[]; cues?: [number, Cue, number?][];
  /** Snow thrown up: when, where and how high. */ puffs?: [number, number, number?][]; /** Knocks that shake the picture, with their strength. */ quakes?: [number, number][]; /** Bumps against the door. */ bonks?: number[];
  /** Everyone is home: light and snow burst out. */ flash: number[]; /** Which way someone looks, 1 towards the door. */ look?(who: number, t: number): number;
  /** Slides without rolling. */ slide?(who: number, t: number): boolean; /** Straining from side to side. */ strain?(who: number, t: number): number; /** Lumps of snow of its own: place, height, radius and a number to tell them apart. */ snow?(t: number, put: (u: number, h: number, r: number, id: number, turn?: number) => void): void; /** Between these ticks that snow lies still. */ calm?: [number, number];
  /** Machines of the game that stand in the picture. */ props?: Prop[]; /** Bells that swing: when and which. */ rings?: [number, number][]; /** When the pane breaks. */ smash?: number;
  /** Up on the ceiling. */ flip?(who: number, t: number): boolean; /** Spinning on the spot. */ whirl?(who: number, t: number): number; /** The ball hangs from this point between two ticks. */ rope?: [from: number, to: number, u: number, h: number];
  /** Boards with writing: from, to, place, height, text and tilt. */ signs?: [number, number, number, number, string, number?][];
};
/** u: distance from the door. w: how wide. h: height. on: from when to when it runs. keys: how it moves. */
export type Prop = { kind: "glass" | "spring" | "belt" | "fan" | "bell" | "star" | "ring" | "roof" | "ice"; u: number; w?: number; h?: number; on?: [number, number]; keys?: Key[] };
/** n: echoes. both: blue has its own door, so there is less room. a: where the ball stops first. gap: between those who queue behind it. */
export type Stage = { n: number; both: boolean; a: number; gap: number };
const into = (t: number): Key[] => [[t + 11, 0, 2, 9, "in"], [t + 19, 0, 3, 0, "lin", 0.001]];
const odd = (n: number) => { const q = Math.sin(n * 91.7 + 4.1) * 24634.63; return q - Math.floor(q); };
const queue = (s: Stage, i: number) => s.a + s.gap * (i + 1), come = (s: Stage, i: number): Key => [34 + i * 4, queue(s, i), 0, 34, "lin"];
const each = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

export const shows: Record<string, { least: number; play(s: Stage): Show }> = {
  /** Too much snow. */
  stuck: { least: 0, play(s) {
    const helper = s.n - 1, full = 44 + Math.max(0, helper) * 9, run = full + 22, jam = run + 12, push = jam + 162, pop = push + (s.n ? 34 : 14), fat = s.both ? 1.75 : 2.1;
    return { stop: pop + 62, flash: [pop + 8], open: [[full + 8, pop + 44]],
      ball: [[22, s.a, 0, 20], [40, s.a], ...each(Math.max(0, helper), (i): Key => [47 + i * 9, s.a, 0, 5, "lin", 1 + ((fat - 1) * (i + 1)) / (helper + 1)]), [full + 6, s.a, 0, 8, "lin", fat], [run, s.a + 24], [jam, 17, 0, 0, "in"], [push + 10, 17], ...(s.n ? [[push + 13, 11, 0, 0, "out"], [pop, 11]] as Key[] : [[pop, 13]] as Key[]), [pop + 7, 0, 3, 0, "in", 0.001]],
      echo: (i) => i < helper ? [come(s, i), [47 + i * 9, s.a, 6, 22, "in", 0.7], [48 + i * 9, s.a, 6, 0, "lin", 0.001]] : [come(s, i), [jam + 98, queue(s, i)], [push - 6, s.a + 34], [push + 10, 62, 0, 0, "in"], [push + 24, s.a + 14, 0, 16], [pop, 58, 0, 0, "in"], [pop + 14, 40, 0, 10], ...into(pop + 20)],
      says: [[jam + 8, jam + 100, -1, "I'm not stuck. I'm hugging it."], [jam + 106, push - 8, s.n ? helper : -2, "Breathe in."]], strain: (who, t) => (who === -1 && t > jam && t < pop ? Math.sin(t * 1.1) * (t > push - 30 ? 2.4 : 1.1) : 0),
      cues: [...each(Math.max(0, helper), (i): [number, Cue, number] => [47 + i * 9, "join", i]), [full, "lift"], [jam, "bonk"], ...(s.n ? [[push + 10, "bonk"]] as [number, Cue][] : []), [pop, "pop"]], quakes: [[jam, 6], ...(s.n ? [[push + 10, 5]] as [number, number][] : []), [pop + 6, 9]], puffs: [[jam, 20], [pop, 20], [pop + 4, 6, 20]], bonks: [jam] };
  } },
  /** The handle was right there. */
  bonk: { least: 0, play(s) {
    const up = 72 + s.n * 13, wake = up + 26, open = wake + 88, go = open + 60, f = (i: number) => go + 14 + i * 9;
    return { stop: f(s.n) + 44, flash: [go + 14], open: [[open, f(s.n) + 22]],
      ball: [[22, s.a, 0, 20], [42, s.a + 34], [54, 38, 0, 0, "in"], [72, s.a - 8, 0, 36, "lin"], [82, s.a + 4, 0, 7, "lin"], [go, s.a + 4], ...into(go)],
      echo: (i) => [come(s, i), [58 + i * 13, queue(s, i)], [72 + i * 13, 40, 0, 30, "lin"], [90 + i * 13, queue(s, i), 0, 44, "lin"], [f(i) - 9, queue(s, i)], [f(i) + 6, s.a, 0, 0, "lin"], ...into(f(i) + 6)],
      says: [[wake, wake + 80, -1, "Did anyone try the handle?"], [open + 4, open + 54, -2, "It says PULL."]], look: (who, t) => (who === -1 && t > wake - 8 && t < open ? -1 : 1), bonks: [54, ...each(s.n, (i) => 72 + i * 13)],
      cues: [[54, "bonk"], ...each(s.n, (i): [number, Cue, number] => [72 + i * 13, "bonk", i + 1])], quakes: [[54, 8], ...each(s.n, (i): [number, number] => [72 + i * 13, 4])], puffs: [[54, 40, 10], ...each(s.n, (i): [number, number, number] => [72 + i * 13, 40, 10])],
      snow(t, put) { if (t > 58 && t < open) for (let i = 0; i < 5; i++) { const a = t * 0.11 + (i / 5) * Math.PI * 2; put((t < 72 ? s.a - 8 : s.a + 2) + Math.cos(a) * 24, 27 + Math.sin(a) * 6 + (t < 72 ? 20 : 0), 3.4, i, a); } } };
  } },
  /** Manners. */
  after: { least: 1, play(s) {
    const p = s.both ? 62 : 82, one = 180, two = 262, jam = 308, pop = 338, out = (t: number, v: number): Key[] => [[t, v * 0.21, 0, 0, "in"], [t + 18, v, 0, 26, "lin"]];
    const walk = (v: number): Key[] => [[22 + +(v < 0) * 16, v, 0, 24, "lin"], [one - 12, v], ...out(one, v), [two - 12, v], ...out(two, v), [two + 24, v], [jam, v * 0.16], [pop, v * 0.13], [pop + 8, 0, 3, 0, "in", 0.001]];
    return { stop: pop + 56, flash: [pop + 6], open: [[42, pop + 36]], ball: walk(p),
      echo: (i) => (i === 0 ? walk(-p) : [[36 + i * 4, p + s.gap * i, 0, 34, "lin"], [two - 58 + i * 10, p + s.gap * i], [two - 46 + i * 10, p * 0.45, 0, 44, "lin"], ...into(two - 46 + i * 10)]),
      says: [[48, 92, -1, "After you."], [96, 166, 0, "No, I came before you."], [two - 60, two - 16, -1, "After you!"], [two - 60, two - 16, 0, "After you!"]], strain: (who, t) => (who < 1 && t > jam && t < pop ? Math.sin(t * 1.2 + who) * 1.8 : 0),
      cues: [[one, "bonk"], [two, "bonk", 2], [jam, "bonk", 1], [pop, "pop"]], quakes: [[one, 5], [two, 5], [pop + 6, 8]], puffs: [[one, 0], [two, 0], [pop, 0, 10]], look: (who) => (who === 0 ? -1 : 1) };
  } },
  /** A perfectly ordinary snowman. */
  snowman: { least: 2, play(s) {
    const top = s.n, size = (j: number) => (s.both ? 1.1 : 1.35) - (j / top) * 0.4, tall = (j: number) => each(j, (i) => size(i) * 31).reduce((a, b) => a + b, 0), built = 46 + s.n * 13, hop = built + 66, hit = hop + 48, over = (j: number) => tall(j) > 62 || j === top, down = hit + 106;
    const steps = [s.a * 0.78, s.a * 0.55, 38], march = (j: number, first: number): Key[] => [...steps.map((u, k): Key => [hop + 14 + k * 16 + j * 1.5, u, tall(j), 11, "lin", size(j)]), ...(first ? [] : [[hit + 14, 0, tall(j) + 2, 6, "lin", size(j)], [hit + 22, 0, tall(j) * 0.6, 0, "lin", 0.001]] as Key[])];
    let fallen = 0; const order = each(top + 1, (j) => (over(j) ? fallen++ : -1)), last = down + 10 + fallen * 11;
    return { stop: last + 44, flash: [last + 8], open: [[built + 10, last + 24]], ball: [[22, s.a, 0, 20], [36, s.a, 0, 0, "lin", size(0)], [hop, s.a], ...march(0, 0)],
      echo: (i) => { const j = i + 1, u = 58 + order[j] * Math.min(30, s.gap + 4); return [come(s, i), [38 + j * 13, s.a, tall(j), 40, "lin", size(j)], [hop + j * 1.5, s.a, tall(j)], ...march(j, +over(j)), ...(over(j) ? [[hit + 22 + order[j] * 5, u, 0, 18, "lin", 1], [hit + 32 + order[j] * 5, u + 5, 0, 7, "lin"], [down + order[j] * 11, u + 5], ...into(down + order[j] * 11)] as Key[] : [])]; },
      says: [[built + 6, hop - 2, top - 1, "Act like a snowman."], [hit + 34, down - 4, top - 1, "Ow. Every single time."]], cues: [...each(s.n, (i): [number, Cue, number] => [51 + i * 13, "join", i]), ...each(3, (k): [number, Cue] => [hop + 14 + k * 16, "hop"]), [hit, "bonk"]], quakes: [[hit, 7]], puffs: [[hit, 40, 80], [hit + 24, 60]], bonks: [hit] };
  } },
  /** The door has had enough of being used. */
  door: { least: 0, play(s) {
    const f = s.both ? 58 : 70, gulp = 216, eat = (i: number) => gulp + 22 + i * 17, back = eat(s.n) + 12, q = (i: number) => 34 + s.gap * (i + 1) * (s.both ? 1 : 0.86);
    return { stop: back + 86, flash: [back + 4], open: [[gulp - 16, eat(s.n - 1) + 4], [back + 36, back + 48]],
      ball: [[22, s.a, 0, 20], [40, s.a + 30], [56, -f, 0, 0, "in"], [88, -f], [104, 24, 0, 0, "in"], [gulp - 2, 24], [gulp, 24, 0, 0, "lin", 0.001]],
      echo: (i) => [come(s, i), [eat(i) - 2, q(i)], [eat(i), q(i), 0, 0, "lin", 0.001]],
      door: [[44, 0], [51, 0, 50, 0, "out"], [55, 0, 50], [63, 0, 0, 0, "in"], [88, 0], [104, -f - 14, 0, 66, "lin"], [150, -f - 14], [158, -f * 0.75, 0, 7, "lin"], [170, -f * 0.75], [178, -f * 0.42, 0, 7, "lin"], [gulp - 20, -f * 0.42], [gulp, 24, 0, 62, "lin"], [gulp + 5, 24], ...each(s.n, (i): Key => [eat(i), q(i), 0, 26, "lin"]), [back - 14, s.n ? q(s.n - 1) : 24], [back, 0, 0, 46, "lin"]],
      look: (who, t) => (who === -1 ? (t > 58 && t < 100 ? -1 : t > 106 ? -1 : 1) : 1), says: [[62, 86, -1, "Hey!"], [110, 188, -1, "Fine. I live outside now."], [back + 34, back + 74, -2, "Burp."]],
      cues: [[44, "hop"], [63, "bonk", 3], [90, "hop"], [104, "bonk", 3], [151, "hop"], [171, "hop"], [gulp - 20, "lift"], [gulp, "gulp"], ...each(s.n, (i): [number, Cue, number] => [eat(i), "gulp", i + 1]), [back, "bonk", 3], [back + 34, "burp"]], quakes: [[63, 4], [104, 4], [gulp, 9], ...each(s.n, (i): [number, number] => [eat(i), 5]), [back, 5]], puffs: [[63, 0], [104, -f], [gulp, 24], ...each(s.n, (i): [number, number] => [eat(i), q(i)]), [back, 0], [back + 36, 0, 40]] };
  } },
  /** There is always one more of you. */
  password: { least: 1, play(s) {
    const late = s.n - 1, shut = 66 + s.n * 9, knock = shut + 26, t0 = knock + 22, let_in = t0 + 262, f = s.both ? 60 : 72;
    return { stop: let_in + 94, flash: [let_in + 54], open: [[30, shut], [let_in, let_in + 70]], ball: [[20, s.a, 0, 20], [36, s.a], ...into(36)],
      echo: (i) => (i < late ? [come(s, i), [44 + i * 9, queue(s, i)], [52 + i * 9, s.a * 0.7], ...into(52 + i * 9)] : [[shut - 14, s.a + 74 * (s.both ? 0.7 : 1), 0, 20, "lin"], [knock - 10, s.a + 40], [knock, 40, 0, 0, "in"], [knock + 16, f, 0, 20, "lin"], [let_in + 40, f], ...into(let_in + 40)]),
      says: [[t0, t0 + 38, -2, "Who is it?"], [t0 + 42, t0 + 120, late, "You, but six seconds ago."], [t0 + 124, t0 + 162, -2, "Prove it."], [t0 + 166, t0 + 246, late, "You hit the spikes. Twice."], [let_in + 2, let_in + 52, -2, "Get in. Quietly."]], look: (who, t) => (who === late && t > let_in - 40 && t < let_in - 4 ? -1 : 1),
      cues: [[knock, "bonk", 1], [knock + 16, "hop"]], quakes: [[knock, 6]], puffs: [[knock, 40, 8]], bonks: [knock] };
  } },
  /** Style first, doors second. */
  moonwalk: { least: 0, play(s) {
    const far = s.both ? -140 : -250, d = (i: number) => (i + 1) * 13, gone = 128 + d(s.n - 1), back = gone + 34, home = (i: number) => back + 80 + (i + 1) * 9;
    const line = (i: number): Key[] => [[34 + d(i), i < 0 ? s.a + 20 : queue(s, i), 0, i < 0 ? 18 : 34, "lin"], [40 + d(i), i < 0 ? s.a + 20 : queue(s, i)], [122 + d(i), far + (s.both ? s.gap * (i + 1) * 0.6 : 0), 0, 0, "lin"], ...(s.both ? [] : [[back, far]] as Key[]), [s.both ? back + 6 : back + 22, i < 0 ? (s.both ? -112 : -74) : (s.both ? -124 : -96) - (i + 1) * (s.both ? 7 : 22), 0, 0, "out"], [home(i), i < 0 ? (s.both ? -112 : -74) : (s.both ? -124 : -96) - (i + 1) * (s.both ? 7 : 22)], [home(i) + 13, -26, 0, 0, "lin"], ...into(home(i) + 13)];
    return { stop: home(s.n - 1) + 72, flash: [home(-1) + 26], open: [[30, home(s.n - 1) + 46]], ball: line(-1), echo: line, slide: (_, t) => t < gone, look: (who, t) => (t > 34 + d(who) ? -1 : 1),
      says: [[52, 100, -1, "Smooth."], [back + 24, back + 76, -1, "You saw nothing."]], cues: [[42, "lift"], [gone, "bonk", 3]], quakes: [[gone, 4], [home(-1) + 26, 6]], puffs: [] };
  } },
  /** Never shout in the mountains. */
  avalanche: { least: 0, play(s) {
    const fall = 150, still = fall + 40, pop = still + 34, melt = pop + 62, go = melt + 34, peak = s.both ? 62 : 84, m = s.a * 0.62, f = (i: number) => go + 12 + i * 9, hops = (from: number, u: number): Key[] => [[from, u], [from + 10, u, 0, 24, "lin"], [from + 20, u, 0, 24, "lin"], [from + 30, u, 0, 18, "lin"]];
    const reply = s.n ? 0 : -3;
    return { stop: f(s.n) + 48, flash: [go + 12], open: [[melt, f(s.n) + 26]], ball: [[22, s.a, 0, 20], ...hops(30, s.a), [fall + 26, s.a], [still, m], [pop - 8, m], [pop, m, peak, 26, "lin"], [melt, m, peak], [melt + 22, m, 0, 0, "in"], [go, m], ...into(go)],
      echo: (i) => [come(s, i), ...hops(66 + i * 6, queue(s, i)), [fall + 26, queue(s, i)], [still, m + 20 + i * 12], [f(i), m + 20 + i * 12], [f(i) + 5, m], ...into(f(i) + 5)],
      says: [[30, 66, -1, "I WON!"], [70, 100, reply, "...I won!"], [102, 128, s.n > 1 ? 1 : reply, "...won!"], [pop + 6, melt - 2, -1, "Worth it."]], cues: [...each(3, (i): [number, Cue] => [30 + i * 10, "hop"]), [112, "rumble"], [fall + 22, "slam"], [pop - 6, "pop"], [melt, "lift"]],
      quakes: [...each(5, (i): [number, number] => [112 + i * 9, 3 + i]), [fall + 16, 10], [fall + 26, 9]], puffs: [[fall + 28, m], [pop - 6, m, peak - 10], [melt + 12, m]],
      calm: [fall + 50, melt], snow(t, put) {
        if (t < fall || t > melt + 34) return; const k = s.both ? 34 : 46; for (let i = 0; i < k; i++) {
          const row = i / k, u = m + (odd(i) - 0.5) * 2 * (s.both ? 96 : 150) * (1 - row * 0.86), h = 6 + row * (peak - 22), at = fall + 4 + row * 22 + odd(i + 50) * 8, y = Math.min(1, (t - at) / 14), gone = Math.max(0, (t - melt - odd(i + 90) * 14) / 18); if (y <= 0 || gone >= 1) continue;
          put(u + gone * (u - m) * 0.8, h + (1 - y * y) * 230 + gone * 26, (13 + odd(i + 20) * 10) * (s.both ? 0.8 : 1) * (1 - gone), i, (1 - y) * 4 + gone * 3);
        }
      } };
  } },
};
Object.assign(shows, jokes);
/** Every room has a joke of its own, and it is never told anywhere else. */
export const bill = `bonk password snowman window after
boing treadmill stuck hands garden
snowwho door tickets rent boarding
upstairs flipside sneeze wipe wish
swing captain duel bowling marry
slip judges toll museum tower
same alarm race moonwalk voicemail
peek jazz cold late avalanche giant`.split(/\s+/);
/** Too few echoes for the joke, because someone found a shorter way: then the great snowball stands in. */
export const pick = (room: number, echoes: number) => (bill[room] in shows && shows[bill[room]].least <= echoes ? bill[room] : "giant");
/** What the game has to say about it. One line for each room, on the card at the end. */
export const quips = `That's how I roll.
Finally, someone who gets me.
Three's company. All three are you.
The glass was spotless. Was.
Teamwork is making yourself do it.
Spring came early this year.
You really turned it around.
Careful. This is how snowballing starts.
I'm a big fan.
Nothing grew here, except you.
Does that ring a bell? It rang two.
Two places at once, and still late for dinner.
Please mind the gap. You did not.
You are your own best alibi.
Please collect your echoes at belt three.
Newton has left the room.
Things are looking down. That's good here.
You threaded the needle. Twice.
Somebody has to sweep that up.
Make a wish. Make it two.
You got the hang of it.
Thank you for rolling with us today.
You may now take a bough.
Seven years of bad luck, paid in snow.
With this ring, I thee swing.
One small step for a snowball.
These stairs were up to something.
You'll cross that bridge when you make it.
Nobody tell the museum.
This is why we can't have nice things.
Blue says hi. Blue says whatever you say.
Two eggs, two baskets. Very sensible.
Opposites attract. Eventually.
Watch your step. You have none.
The snowballs are not what they seem.
A leg up. You don't even have legs.
A hat trick. You don't have a hat either.
An ice place to visit.
Right on time. All of you.
The final one. Except for the next one.
Everyone is home. Who left the door open?`.split("\n");
