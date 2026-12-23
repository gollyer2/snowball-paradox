// One room that holds every rule in the game, on the game's own simulation.
import {
  ground as g, pad, key, bell, tram,
  type Level, type Surface, type Sensor, type Control,
} from "../src/world.ts";

const blue = (f: Surface): Surface => ({ ...f, lane: 2 });
const S = (x: number, y: number, kind: Sensor["kind"], duration = 0, lane?: 1 | 2): Sensor =>
  ({ x, y, kind, duration, ...(lane ? { lane } : {}) });

export const sampler: Level = {
  name: "Everything at Once",
  art: 0,
  size: { w: 1920, h: 1080 },
  task: "",
  hint: [],
  spawn: { x: 350, y: 900 },
  goal: { x: 1100, y: 200 },
  twin: { spawn: { x: 520, y: 250 }, goal: { x: 800, y: 250 }, mirror: false },
  floors: [
    g(0, 900, 480),
    g(480, 900, 130, "belt"),
    g(610, 900, 150),
    tram(840, 900, 170, 80),
    g(1206, 820, 344, "ice"),
    g(1554, 820, 146, "lift", 0, 5, 170),
    { ...g(50, 652, 420, "ice"), ceiling: true },
    g(300, 612, 230),
    g(800, 630, 210),
    g(1390, 650, 150),
    g(1704, 650, 216),
    g(1620, 370, 150),
    g(1400, 420, 180),
    g(1236, 420, 164, "bridge", 0, 4),
    g(1010, 200, 190),
    blue(g(440, 250, 440)),
  ],
  sensors: [
    pad(90, 900),
    S(110, 780, "star", 600),
    S(424, 900, "nest", 0, 1),
    S(640, 250, "nest", 0, 2),
    key(905, 630, 600),
    key(1500, 820, 600),
    bell(490, 612),
    bell(1490, 420),
  ],
  machines: [
    { kind: "launcher", x: 690, y: 900, power: 0 },
    { kind: "reflector", x: 1752, y: 650, power: 5, direction: -1 },
    { kind: "wind", x: 1853, y: 650, power: 0, top: 345 },
  ],
  sockets: [{ x: 1190, y: 450, releaseX: 1400, transferX: 1400 }],
  blocks: [
    { x: 215, bottom: 900, top: 695, glass: true },
    { x: 1385, top: 766, bottom: 820 },
  ],
  charges: 1,
  chord: { ids: [6, 7], window: 420, hold: 600 },
};

// [tick, input]. Direction, swing and twin stay held. The rest are single taps.
export type Step = [number, Partial<Control>];
export type DemoTake = { title: string; steps: Step[]; end?: number };
export const demo: DemoTake[] = [
  {
    title: "Dash through the wall and stay on the plate.",
    steps: [[0, { dir: -1, twin: true }], [20, { dash: true }], [42, { dir: 0 }]],
    end: 44,
  },
  {
    title: "Flip onto the ceiling and pass over your echo to light the star.",
    steps: [[0, { dir: -1, twin: true, flip: true }], [56, { dir: 1 }], [128, { dir: 0 }], [136, { flip: true }]],
    end: 190,
  },
  {
    title: "Park blue in its nest. Hit the spring, touch the cog, hang a ring.",
    steps: [[0, { dir: 1 }], [27, { twin: true }], [132, { jump: true }]],
    end: 160,
  },
  {
    title: "Ride the tram and the lift. The far spring throws you to the bell.",
    steps: [
      [0, { dir: 1, twin: true }], [54, { jump: true }], [104, { dir: 0 }], [196, { dir: 1 }],
      [243, { jump: true }], [308, { dir: 0 }], [440, { dir: 1 }], [504, { dir: 0 }],
    ],
    end: 540,
  },
  {
    title: "Wait, then vault off your echo to ring the second bell in time.",
    steps: [[0, { twin: true }], [420, { dir: 1, vault: true }], [455, { dir: 0 }]],
    end: 480,
  },
  {
    title: "Swing, dash, ride the wind, build a shelf and reach the clock.",
    steps: [
      [0, { dir: 1 }], [64, { twin: true }], [126, { swing: true }], [188, { swing: false }],
      [222, { dash: true }], [242, { dir: 0 }], [290, { dir: -1 }], [410, { jump: true }],
      [432, { build: true }], [442, { jump: true }],
    ],
  },
];
export function inputAt(take: DemoTake, t: number): Control {
  let dir = 0, swing = false, twin = false;
  let tap: Partial<Control> = {};
  for (const [at, c] of take.steps) {
    if (at > t) break;
    if (c.dir !== undefined) dir = c.dir;
    if (c.swing !== undefined) swing = c.swing;
    if (c.twin !== undefined) twin = c.twin;
    if (at === t) tap = c;
  }
  return { ...tap, dir, swing, twin };
}
