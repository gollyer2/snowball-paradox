// What everything is, in one or two plain sentences. Each thing is shown once, the first time a room has it, and any time from the menu.
import { supports, swayed, type Level, type Skill } from "./world.ts";
export type Spot = { x: number; y: number; r: number };
/** `at` are places in the room. `chip` is a key in the top row instead. */
export type Thing = { key: string; title: string; text: string; at: Spot[]; chip?: string };
export const seconds = (ticks: number) => { const n = Math.round(ticks / 30) / 2; return n === 1 ? "one second" : n === 1.5 ? "a second and a half" : n === 0.5 ? "half a second" : n + " seconds"; };
const count = (n: number, one: string) => n + " " + one + (n === 1 ? "" : "es");
export function things(L: Level, blocked: string[]): Thing[] {
  const out: Thing[] = [], add = (key: string, title: string, text: string, at: Spot[], chip?: string) => { if (at.length || chip) out.push({ key, title, text, at, chip }); };
  const sensor = (k: string) => L.sensors.filter((s) => s.kind === k), machine = (k: string) => L.machines.filter((m) => m.kind === k), floor = (k: string) => L.floors.filter((f) => f.kind === k && !f.ceiling);
  const spot = (r: number, up = 0) => (p: { x: number; y: number }): Spot => ({ x: p.x, y: p.y - up, r }), mid = (f: { x: number; y: number; w: number }): Spot => ({ x: f.x + f.w / 2, y: f.y, r: Math.min(90, f.w / 2 + 6) });
  const posts = (L.blocks ?? []).map((b) => { const o = swayed(b, 0); return { ...b, x: b.x + o.x, top: b.top + o.y, bottom: b.bottom + o.y }; }), tall = (b: { x: number; top: number; bottom: number }): Spot => ({ x: b.x, y: (b.top + b.bottom) / 2, r: Math.min(95, (b.bottom - b.top) / 2 + 18) });
  const red = posts.filter((b) => !b.glass), wall = posts.filter((b) => b.glass), only = L.only ?? {}, runs = L.echoes ?? 0;
  add("spikes", "Red spikes", "One touch ends the run. Jump over the short ones. The long ones move up and down, so wait and pass below.", red.map(tall));
  add("plate", "The plate", "It works only while a ball sits on it. Follow the lights to see what it switches on.", sensor("plate").map(spot(46, 8)));
  add("bridge", "The bridge", "It is solid only while its lights are on. Without power you fall straight through.", floor("bridge").map(mid));
  if (runs) add("echo", "Your echoes are counted", "E saves a run as an echo. This room gives you " + count(runs, "echo") + ". Backspace takes the last one back.", [], "E");
  add("glass", "Glass", "It blocks you, unless you dash into it. Then it breaks.", wall.map(tall));
  if (supports(L, "dash")) add("dash", "The dash", "Shift shoots you forward, through glass or across a gap. The top row counts what is left: here " + count(only.dash ?? 0, "dash") + " in each run.", [], "Shift");
  if (blocked.length) add("blocked", "Keys with a red cross", "You know these moves, but this room does not allow them. Only the bright keys work.", [], blocked[0]);
  add("launcher", "The spring", "It throws you high up, but only while its lights are on. Someone has to sit on its plate.", machine("launcher").map(spot(50, 8)));
  add("cog", "The cog", "Touch it and it runs for " + seconds(sensor("switch")[0]?.duration ?? 0) + ", then it stops again.", sensor("switch").map(spot(50, 24)));
  add("belt", "The speed strip", "It nearly doubles your speed along its arrows, and you stay fast for a moment after it.", floor("belt").map(mid));
  add("wind", "The wind", "While its lights are on it lifts you. Let go of the keys inside it to rise straight up.", machine("wind").map(spot(62, 60)));
  add("bell", "The bells", L.chord && L.chord.ids.length > 1 ? "Touch one to ring it. All of them have to ring within " + seconds(L.chord.window) + ", so let an echo ring one." : "Touch it to ring it.", sensor("bell").map(spot(50, 40)));
  add("tram", "The cable car", "It leaves once, when its plate is touched, and it does not wait. Stop in the middle of it to ride.", floor("tram").map(mid));
  add("reflector", "The angled spring", "This one throws you up and to the side. It needs power too.", machine("reflector").map(spot(50, 8)));
  add("ice", "Ice", "You keep sliding on it, so let go of the key early.", floor("ice").map(mid));
  add("star", "The star", "", sensor("star").map(spot(60)));
  add("ring", "The ring", "Jump towards it and press W to grab it. Swing with A and D. W lets go, and the dots show where you would land.", (L.anchors ?? []).map(spot(50)));
  if (!L.anchors?.length) add("socket", "The dotted circle", "Press E while you are inside it. That echo hangs there as a ring, and your next run can swing from it.", (L.sockets ?? []).map(spot(80)));
  if (L.twin) add("blue", "Blue", "Blue rolls and jumps when you do, and has its own blue door. S stops blue, and S again lets it go.", [spot(44, 18)(L.twin.spawn), spot(60, 40)(L.twin.goal)]);
  add("nest", "The basket", "A ball has to rest in every basket. The blue one is for blue.", sensor("nest").map(spot(58, 10)));
  add("lift", "The lift", "It rises while a ball sits on its plate. Stop on it and ride.", floor("lift").map(mid));
  if (supports(L, "vault")) add("vault", "The leap", "Press V right beside an echo to spring high off its back. Here you have " + (only.vault ?? 0) + " in each run.", [], "V");
  return out;
}
export const POWERS: [Skill, string, string][] = [["dash", "Shift", "Dash"], ["flip", "Q", "Flip"], ["swing", "W", "Swing"], ["build", "F", "Shelf"], ["vault", "V", "Leap"], ["twin", "S", "Stop blue"]];
