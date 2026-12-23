export const HZ = 60,
  LIMIT = 600,
  R = 19,
  MAX = 6;
export type Point = { x: number; y: number };
export type Frame = Point & { spin: number; ground: number; vy: number };
export type Track = Frame[];
export type Control = { dir: number; jump?: boolean };
export type Surface = Point & {
  w: number;
  kind: "snow" | "ice" | "belt" | "bridge" | "lift";
  rise: number;
  power?: number;
  travel?: number;
};
export type Sensor = Point & {
  kind: "plate" | "switch" | "bell";
  duration: number;
};
export type Device = Point & {
  kind: "wind" | "launcher" | "reflector";
  power: number;
  top?: number;
};
export type Level = {
  name: string;
  art: number;
  task: string;
  hint: string;
  spawn: Point;
  goal: Point;
  floors: Surface[];
  sensors: Sensor[];
  machines: Device[];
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
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(n, b));
export const floorY = (f: Surface, t: number, x = f.x) => {
  const phase = (t + 180) % 280;
  const u = clamp((phase - 32) / 92, 0, 1) - clamp((phase - 168) / 92, 0, 1);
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
