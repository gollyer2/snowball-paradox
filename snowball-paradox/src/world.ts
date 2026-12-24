export const HZ = 60,
  LIMIT = 600,
  R = 19,
  MAX = 6;
export type Point = { x: number; y: number };
export type Skill = "dash" | "flip" | "swing" | "build" | "twin" | "vault";
export const bindings = {
  dash: { code: "ShiftLeft", key: "Shift", name: "Dash" },
  flip: { code: "KeyQ", key: "Q", name: "Gravity" },
  swing: { code: "MouseLeft", key: "Left click", name: "Hold to swing" },
  build: { code: "KeyF", key: "F", name: "Make ice" },
  twin: { code: "KeyS", key: "S", name: "Hold blue" },
  vault: { code: "KeyV", key: "V", name: "Echo vault" },
} satisfies Record<Skill, { code: string; key: string; name: string }>;
// Inputs never depend on the chapter. Secondary keys are permanent aliases.
export const skillKeys = new Map<string, Skill>([
  ...Object.entries(bindings).map(
    ([skill, b]) => [b.code, skill] as [string, Skill],
  ),
  ["ShiftRight", "dash"],
  ["KeyI", "flip"],
  ["KeyW", "swing"],
]);
export const skills = Object.keys(bindings) as Skill[];
export function supports(level: Level, skill: Skill) {
  if (level.only && !level.only[skill]) return false;
  switch (skill) {
    case "dash":
    case "vault":
      return true;
    case "flip":
      return level.floors.some((f) => f.ceiling);
    case "swing":
      return !!(level.sockets?.length || level.anchors?.length);
    case "build":
      return !!level.charges;
    case "twin":
      return !!level.twin;
  }
}
export type Frame = Point & {
  spin: number;
  ground: number;
  vy: number;
  flipped?: boolean;
  dash?: boolean;
  rope?: Point;
  ring?: Point;
  steps?: Surface[];
  broken?: number;
  vault?: boolean;
  twin?: Frame;
  parked?: boolean;
  /** Only in the scene at the door: 1 is a whole ball, 0 is gone. */
  size?: number;
  /** Only in that scene too: which way it looks, whatever way it moves. */
  face?: number;
};
export type Track = Frame[];
export type Control = { dir: number; jump?: boolean } & Partial<
  Record<Skill, boolean>
>;
export type Surface = Point & {
  w: number;
  kind: "snow" | "ice" | "belt" | "bridge" | "lift" | "tram";
  rise: number;
  power?: number;
  travel?: number;
  distance?: number;
  ceiling?: boolean;
  lane?: 1 | 2;
  made?: boolean;
};
export type Sensor = Point & {
  kind: "plate" | "switch" | "bell" | "star" | "nest";
  lane?: 1 | 2;
  duration: number;
};
export type Device = Point & {
  kind: "wind" | "launcher" | "reflector";
  power: number;
  top?: number;
  direction?: 1 | -1;
};
export type Level = {
  name: string;
  art: number;
  task: string;
  hint: string[];
  spawn: Point;
  goal: Point;
  // Room size. Every campaign board uses the default 1280 by 720.
  size?: { w: number; h: number };
  floors: Surface[];
  sensors: Sensor[];
  machines: Device[];
  skill?: Skill;
  secondary?: Skill;
  twin?: { spawn: Point; goal: Point; mirror: boolean };
  anchors?: Point[];
  sockets?: (Point & { releaseX: number; transferX: number })[];
  blocks?: {
    x: number;
    top: number;
    bottom: number;
    glass?: boolean;
    lane?: number;
    /** Spikes that move: how far each way, how many ticks a full trip takes and where in it they start. */
    sway?: { dx?: number; dy?: number; period: number; phase?: number };
  }[];
  charges?: number;
  /** The moves this room allows, and how often each works in one run. Left out: every move that makes sense here. */
  only?: Partial<Record<Skill, number>>;
  /** How many echoes the room lends, and how many ticks its clock runs. */
  echoes?: number;
  limit?: number;
  chord?: { ids: number[]; window: number; hold: number };
};
export const ground = (
  x: number,
  y: number,
  w: number,
  kind: Surface["kind"] = "snow",
  rise = 0,
  power?: number,
  travel?: number,
): Surface => ({ x, y, w, kind, rise, power, travel });
export const pad = (x: number, y: number): Sensor => ({
  x,
  y,
  kind: "plate",
  duration: 0,
});
export const tram = (
  x: number,
  y: number,
  distance: number,
  travel: number,
): Surface => ({
  ...ground(x, y, 190, "tram", 0, 0, travel),
  distance,
});
export const launchSpeed = (m: Device) =>
  (m.direction ?? 1) * (m.kind === "reflector" ? 304 : 262);
export const launchRise = 941,
  gravity = 1470;
export const carriage = (f: Surface | undefined) =>
  f?.kind === "lift" || f?.kind === "tram";
export const key = (x: number, y: number, duration = 120): Sensor => ({
  x,
  y,
  kind: "switch",
  duration,
});
export const bell = (x: number, y: number): Sensor => ({
  x,
  y,
  kind: "bell",
  duration: 90,
});
/** How far a moving spike is from its place at a tick. The same in every run, so it can be learned. */
export const swayed = (b: NonNullable<Level["blocks"]>[number], t: number) => {
  if (!b.sway) return { x: 0, y: 0 };
  const u = 0.5 - 0.5 * Math.cos((t / b.sway.period + (b.sway.phase ?? 0)) * Math.PI * 2);
  return { x: (b.sway.dx ?? 0) * u, y: (b.sway.dy ?? 0) * u };
};
export type Cliff = { x: number; y: number; w: number; ice: boolean; lane?: number };
const rock = new WeakMap<Level, Cliff[]>();
/** Ground that reaches the bottom of the picture. Its sides are solid. Anything with a floor underneath is a ledge. */
export function cliffsOf(level: Level) {
  let out = rock.get(level); if (out) return out;
  const { w, h } = level.size ?? { w: 1280, h: 720 }, stand = level.floors.filter((f) => ["snow", "ice", "belt"].includes(f.kind) && !f.ceiling).sort((a, b) => a.x - b.x);
  const under = (f: Surface) => level.floors.some((o) => o !== f && !o.ceiling && o.y > f.y + 30 && o.x < f.x + f.w - 6 && o.x + o.w > f.x + 6);
  out = [];
  for (const f of stand) {
    if (under(f) || !(f.y > h * 0.7 || f.x <= 0 || f.x + f.w >= w - 4)) continue;
    const ice = f.kind === "ice", last = out[out.length - 1];
    if (last && last.y === f.y && last.ice === ice && Math.abs(last.x + last.w - f.x) < 3) last.w = f.x + f.w - last.x; else out.push({ x: f.x, y: f.y, w: f.w, ice, lane: f.lane });
  }
  rock.set(level, out); return out;
}
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(n, b));
export const floorY = (f: Surface, t: number, x = f.x) => {
  const phase = t % 410;
  const u = clamp((phase - 60) / 92, 0, 1) - clamp((phase - 270) / 92, 0, 1);
  return (
    f.y -
    f.rise * clamp((x - f.x) / f.w, 0, 1) -
    (f.travel ?? 0) * (0.5 - 0.5 * Math.cos(u * Math.PI))
  );
};
export type Pulse = {
  kind:
    | "trip"
    | "bloom"
    | "ability"
    | "break"
    | "jump"
    | "land"
    | "launch"
    | "gate"
    | "fail"
    | "tick"
    | "win";
  at: Point;
  id?: number;
};
