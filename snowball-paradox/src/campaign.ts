// The whole game in order. Every chapter opens with one new idea in a quiet room,
// then asks for it again with less help and more going on around it.
import { levels } from "./levels.ts";
import { lessons } from "./rooms.ts";
import { trials, read } from "./trials.ts";
import { sampler, demo, inputAt } from "../styles/level.ts";
import { seconds } from "./things.ts";
import { coach } from "../styles/coach.ts";
import type { Loop } from "./loop.ts";
import type { Control, Level, Skill } from "./world.ts";

export type Line = [string, ((l: Loop, parked: boolean) => boolean)?];
/** help: 2 draws the path and says each step, 1 only says each step, 0 only names the goal. */
export type Room = { level: Level; name: string; chapter: number; help: number; goal: string; lines: Line[][]; takes: { at(t: number): Control; end?: number }[]; parked: boolean };
type Plan = [name: string, help: number, goal: string, lines: string[][]];
export const chapters: { name: string; about: string; rooms: Plan[] }[] = [
  { name: "Echoes", about: "The clock runs out fast. Save a run with E and it plays again beside you.", rooms: [
    ["First Roll", 2, "Reach the door.", [["Hold D to roll right.|x>330", "Space jumps the gap.|x>575", "Jump the red spikes too.|x>740", "The post goes up and down. Pass under it to the door."]]],
    ["Second Self", 2, "The bridge needs someone on the plate.", [["Jump left over the spikes. Stop on the plate.|s0", "The plate holds the bridge up. E saves this run as an echo."], ["Your echo goes back to the plate by itself. Go right and wait at the edge.|x>610", "The echo holds the bridge for you. Cross, and jump the spikes."]]],
    ["Two Helpers", 1, "Two plates, two bridges, two echoes.", [["One echo for each plate. Stop on the left one first.|s0", "E saves it."], ["Now the plate on the ledge. Jump up to it.|s1", "E saves it."], ["Both plates will be held. Jump the spikes, and time the post."]]],
    ["Through the Glass", 2, "Shift is a dash.", [["Jump the spikes, then Shift dashes through the glass.|glass", "Jump the next spikes too.|x>500", "This gap is too wide for a jump alone. Jump first.|x>650&air", "Shift again, in the air."]]],
    ["Chain", 0, "One echo can clear the way for the next.", [["Stop on the left plate.|s0", "E saves it."], ["Cross the bridge and stop on the far plate.|s1", "E saves it."], ["Cross, then jump back left onto the small ledge.|y<440", "Over the upper bridge, then jump to the door."]]],
  ] },
  { name: "Machines", about: "Plates and cogs switch things on. Follow the lights.", rooms: [
    ["The Spring", 2, "The spring has no power yet.", [["Stop on the plate. The lights run to the spring.|s0", "E saves it."], ["Your echo switches the spring on. Roll over it.|y<500", "Land up there and jump the spikes."]]],
    ["The Cog", 2, "A cog switches things on, but only for a moment.", [["Go left over the spikes and touch the cog.|S0", "The bridge stays up for three seconds. E saves this run."], ["Go right. Pass under the post when it is up, and wait at the edge for the bridge.|x>610", "Quick, before the cog runs down."]]],
    ["The Snowball Machine", 1, "Power the spring, then touch the high cog.", [["Jump left over the spikes, then Shift through the glass.|glass", "Stop on the plate.|s0", "E saves it."], ["Roll right. The strip speeds you onto the spring.|y<480", "Mind the posts, and roll over the cog.|S1", "Jump up to the door."]]],
    ["Updraft", 2, "Wind carries you up.", [["Stop on the plate to start the wind.|s0", "E saves it."], ["Roll into the wind, then let go of the keys.|y<310", "Now D, onto the ledge. Time the posts, jump the spikes."]]],
    ["The Frozen Garden", 0, "A cog for the wind, a plate for the bridge. What has to come first?", [["Jump left, up to the cog.|S0", "E saves it. The wind will blow for five seconds."], ["Roll into the wind and let go. When the post is out of the way, D to the high plate.|s1", "E saves it. That echo holds the bridge."], ["Ride the wind again and go right.|x>700", "Shift through the glass."]]],
  ] },
  { name: "In Time", about: "Some doors want two things at the same moment.", rooms: [
    ["Two Bells", 2, "Both bells have to ring within {time}.", [["Jump left over the spikes, past the bell.|S0", "E saves it."], ["Set off right straight away. You and your echo ring together.|open", "In time. The door is open."]]],
    ["Two Places at Once", 1, "Touch both cogs within {time}.", [["Go left and jump up to the cog.|S0", "E saves it."], ["The same moves, to the right.|S1", "Shift through the glass, then jump to the door."]]],
    ["The Lantern Line", 1, "The cable car leaves once. Ride it past the bell.", [["Stop on the left plate. It sends the car across.|s0", "E saves it."], ["Stop in the middle of the car and ride.|S1&x>800", "Jump right off the car, then Shift at the top."]]],
    ["The Paradox Garden", 0, "One spring, and two bells within {time}.", [["Jump left, onto the plate.|s0", "E saves it."], ["Jump left twice, up to the high bell.|S1", "E saves it."], ["Hold D. The spring throws you to the other bell.|S2", "Time the post, then jump off the far edge."]]],
    ["The Sky Harbor", 0, "Two winds, two bells, {time}.", [["You start on the plate. Just press E."], ["Roll right into the wind and let go. Drift to that bell.|x>800", "E saves it."], ["Now left into the other wind, and let go.|S1", "Drift left to the ledge. Jump to the door."]]],
  ] },
  { name: "Upside Down", about: "Q turns gravity over. You fall up and roll along the ceiling.", rooms: [
    ["Fall Up", 2, "The gap is too wide, but there is a ceiling.", [["Press Q. You fall up.|flip", "Hold D along the ceiling. Space jumps here too.|x>975", "Q again to drop down by the door."]]],
    ["The Inverted Sea", 2, "A star lights between a ball below it and a ball above it.", [["Stop in the ring on the floor under the star.|x>300&on0", "E saves it."], ["Q, then roll along the ceiling to the ring over the star.|s0", "The star is lit. Jump both rows of spikes. Past the gap, Q drops you."]]],
    ["Needle Pass", 1, "Two stars. Meet your echo at both.", [["Jump the spikes and roll under both stars.|x>700", "E before the gap."], ["Q straight away, then D. Stay above your echo.|s1", "Past the red spikes, press Q."]]],
    ["Glass Horizon", 0, "One star on each side of you.", [["Stop under the left star.|x<300", "E saves it."], ["Stop under the right star.|x>740", "E saves it."], ["Q, then A to the left star.|s0", "Turn right. Shift through the glass.|s1", "Q, then jump up to the door."]]],
    ["Falling Stars", 0, "Three stars, one path below and one above.", [["Go right and jump the gap.|x>520", "Shift through the low glass.|x>820", "Stop under the last star. E saves it."], ["Q, then D to the first star.|s0", "Shift through the glass.|s1", "Jump under the spikes.|s2", "Q drops you by the door."]]],
  ] },
  { name: "Ropes", about: "W grabs a ring and W lets go. An echo saved in mid air becomes a ring.", rooms: [
    ["Rope Ring", 2, "Too far to jump.", [["One jump, over the spikes and out to the ring. W grabs it.|rope", "You swing. The dots show where you would land. W lets go.|free", "Hold D. Jump the spikes."]]],
    ["First Flight", 2, "This time, hang the ring yourself.", [["Jump into the dotted circle.|ring", "E now, in the air."], ["Your echo hangs there as a ring. Jump, and W grabs it.|rope", "W lets go. Hold D for the landing."]]],
    ["The Western Bough", 1, "The rope alone is not enough. Let the wind finish it.", [["Jump right, up to the plate.|s0", "E saves it. The wind blows."], ["Go left and jump into the dotted circle.|ring", "E now, in the air."], ["Jump left and W grabs the ring.|rope", "Swing left. W lets go over the wind.|x<500", "Let the wind lift you, then A to the door."]]],
    ["Shatterflight", 0, "Two rings, and glass between them.", [["Jump into the first circle.|ring", "E now, in the air."], ["Jump, and W grabs the ring.|rope", "W lets go. Shift through the glass in the air.|glass", "E inside the far circle."], ["W grabs the first ring.|rope", "W lets go. Shift through the glass, W on the second ring.|glass", "W lets go. Hold D for the landing."]]],
    ["Two Golden Rings", 0, "The far circle is out of reach. Until you can swing to it.", [["Jump into the first circle.|ring", "E now, in the air."], ["W on the first ring. Let go, and fly into the far circle.|x>720&ring", "E now, in the air."], ["W on, W off, then W on the second ring.|x>880", "Hold D for the landing."]]],
  ] },
  { name: "Ice", about: "F freezes a shelf under you in mid air. One in every run.", rooms: [
    ["A Step of Ice", 2, "Too high for one jump. Make it two.", [["Hold D and jump off the edge.|air", "F at the top of the jump.|shelf", "Jump again, up to the ledge. Time the post."]]],
    ["Stair of Snow", 2, "Shelves in your echoes stay solid.", [["Jump the spikes. Then jump off the edge, and F at the top.|shelf", "E keeps the shelf. The next run can use it."], ["Jump right, and F at the top.|shelf", "Jump again, up to the door."]]],
    ["A Bridge of One", 1, "Far, not high. Height would cost you distance.", [["Jump left. F when you are back down to where you began.|shelf", "E keeps the shelf."], ["Jump left off its end, and F on the way down.|shelf", "Jump to the far side."]]],
    ["The Porcelain Tower", 0, "One shelf, then two bells within {time}.", [["Jump right, and F at the top.|shelf", "E keeps it."], ["From the shelf, jump back left to the bell.|S0", "E saves it."], ["Jump right, and F at the top.|shelf", "Jump over the spikes to the other bell."]]],
    ["The Glass Staircase", 0, "Keep your dash for the glass.", [["Jump right, and F at the top.|shelf", "E keeps it."], ["Again, one step higher.|shelf", "E keeps it."], ["Jump, and F above the spikes.|shelf", "Run off the edge and Shift through the glass."]]],
  ] },
  { name: "Blue", about: "A second ball rolls when you roll. S stops it, S again lets it go.", rooms: [
    ["Two at Once", 2, "Bring blue to the blue door and red to the red door.", [["Hold D and jump. Blue does whatever you do.|b>320", "Press S when blue is at the blue door.|park", "Blue waits there. Now roll red to the red door."]]],
    ["Two at Dawn", 2, "Both baskets want a ball in them.", [["Hold D. Press S when blue is in its basket.|park&s1", "Roll on into your own basket.|s0", "E saves you both."], ["Again. This time S stops blue at its door.|park&b>757", "Roll on to your own door."]]],
    ["Crossed Tracks", 1, "Blue goes the other way.", [["Hold D. S stops blue in its basket.|park&s1", "Jump the gap and stop in yours.|s0", "E saves you both."], ["Hold D and jump. Both of you jump.|x>612", "S stops blue at its door. Roll on to yours."]]],
    ["Staggered Steps", 0, "Four baskets. Each pair fills two.", [["S stops blue in the first basket. Roll on to yours.|s0&s1", "E saves you both."], ["Stop blue there again and roll to your edge.|x>520", "S frees blue. Jump together.|x>690", "Stop in the next two baskets.|s2&s3", "E saves you both."], ["The same jump once more.|x>690", "Keep rolling. S stops blue at its door."]]],
    ["The Twin Peaks", 0, "Fill the baskets, then break both walls in one dash.", [["S stops blue in the first basket. Roll on to yours.|s0&s1", "E saves you both."], ["Stop blue there again. At your edge, S and jump together.|x>570", "Stop in the next two baskets.|s2&s3", "E saves you both."], ["The same jump once more.|x>570", "Jump the next gap and Shift in the air.|glass", "Bring both to their doors."]]],
  ] },
  { name: "Leaps", about: "V beside an echo springs you high off its back.", rooms: [
    ["Leg Up", 2, "Far too high, unless someone gives you a leg up.", [["Roll under the ledge and stop.|x>520", "E saves it."], ["Jump the spikes, roll there with your echo, and tap V beside it.|y<430", "Hold D onto the ledge."]]],
    ["The Three Bells", 1, "Three bells within {time}.", [["Go left, jump up and stop by the bell.|S0", "E saves it."], ["The same on the right.|S2", "E saves it."], ["V straight away, while your echoes are beside you.|S1", "Go right and jump from the last bell to the door."]]],
    ["Below the Ice", 0, "One echo below, one above, and one to leap from.", [["Stop on the low plate.|s0", "E saves it."], ["Roll right onto the spring, then let go of the keys.|s1", "E on the high plate."], ["Up the spring again, then A over the bridge to the cog.|S2", "Stop beside it. E saves it."], ["The same way once more.|x<520", "V beside your echo, and hold A."]]],
    ["Clockwork River", 0, "Ride the lift, then leap from the echo beside you.", [["Stop on the plate. It runs the lift.|s0", "E saves it."], ["Stop on the lift and ride up. Roll right to the plate.|s1", "E saves it."], ["Ride up with your echo. V as you both leave the lift.|S2", "Keep D held, over the bridge."]]],
    ["The Final Snowfall", 0, "Two plates, two bells, and a leap in between.", [["Jump left, up to the plate.|s0", "E saves it."], ["Jump right, up to the plate.|s1", "E saves it."], ["Jump left twice, to the low bell.|S2", "E saves it."], ["Jump right, up to your echo.|x>700&y<460", "V beside it, then A to the high bell.|S3", "Turn right. Shift through the glass."]]],
  ] },
  { name: "Everything", about: "One room with every machine and every move. Take your time.", rooms: [["Everything at Once", 1, "Bring everyone home.", []]] },
];
type Test = (l: Loop, parked: boolean) => boolean;
/** Reads the short conditions above. s0 is on now, S0 has been on this run, the rest say what they are. */
function test(text: string): Test {
  const all = text.split("&").map((w): Test => {
    const m = /^([sS])(\d)$/.exec(w); if (m) { const i = +m[2]; return m[1] === "s" ? (l) => l.net.active[i] : (l) => l.net.seen[i] > 0; }
    const c = /^([xyb])([<>])(\d+)$/.exec(w); if (c) { const n = +c[3], s = c[2] === ">" ? 1 : -1; return (l) => ((c[1] === "b" ? l.twin!.x : c[1] === "x" ? l.hero.x : l.hero.y) - n) * s > 0; }
    const named: Record<string, Test> = {
      glass: (l) => l.hero.broken > 0, air: (l) => l.hero.ground < 0, flip: (l) => l.hero.flipped, rope: (l) => !!l.hero.rope, free: (l) => !!l.hero.left, ring: (l) => !!l.net.socket(l.hero.sample()),
      shelf: (l) => l.hero.steps.length > 0, open: (l) => l.net.open, park: (_, parked) => parked, on0: (l) => l.hero.ground === 0,
    };
    if (!named[w]) throw Error("Unknown condition " + w); return named[w];
  });
  return (l, parked) => all.every((f) => f(l, parked));
}
const bank = new Map([...levels, ...lessons].map((l) => [l.name, l] as const));
const POWERS: Skill[] = ["dash", "flip", "swing", "build", "twin", "vault"];
/** A room allows the moves its solution needs, as often as one run of it needs them. Nothing else works there. */
function allowed(takes: Room["takes"], rings: number): Partial<Record<Skill, number>> {
  const most: Partial<Record<Skill, number>> = {};
  for (const take of takes) for (const p of POWERS) { let n = 0, was = false; for (let t = 0; t < 600; t++) { const on = !!take.at(t)[p]; if (on && !(was && (p === "swing" || p === "twin"))) n++; was = on; } if (n) most[p] = p === "twin" ? Infinity : Math.max(n, most[p] ?? 0); }
  if (most.swing) most.swing = rings; // One swing for every ring there can be.
  return most;
}
export const rooms: Room[] = chapters.flatMap((c, chapter) => c.rooms.map(([name, help, goal, lines]): Room => {
  const lender = (level: Level, takes: Room["takes"]): Level => ({ ...level, only: allowed(takes, new Set([...(level.sockets ?? []), ...(level.anchors ?? [])].map((a) => a.x + "," + a.y)).size), echoes: takes.length - 1 });
  if (name === sampler.name) { const takes = demo.map((d) => ({ at: (t: number) => inputAt(d, t), end: d.end })); return { level: Object.assign(sampler, lender(sampler, takes)), name, chapter, help, goal, lines: coach, parked: true, takes }; }
  const plain = bank.get(name)!, { blocks, clock, window, ways } = trials[name], takes = ways.map(read);
  goal = goal.replace("{time}", seconds(window ?? plain.chord?.window ?? 0));
  return {
    level: lender({ ...plain, blocks: [...(plain.blocks ?? []), ...blocks], limit: clock * 60, ...(window ? { chord: { ...plain.chord!, window } } : {}) }, takes), name, chapter, help, goal, parked: false, takes,
    lines: lines.map((take) => take.map((s): Line => { const [say, when] = s.split("|"); return when ? [say, test(when)] : [say]; })),
  };
}));
