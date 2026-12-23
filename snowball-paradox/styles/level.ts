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
  spawn: { x: 350, y: 940 },
  goal: { x: 1100, y: 240 },
  twin: { spawn: { x: 520, y: 290 }, goal: { x: 800, y: 290 }, mirror: false },
  floors: [
    g(0, 940, 480),
    g(480, 940, 130, "belt"),
    g(610, 940, 150),
    tram(766, 940, 244, 80),
    g(1206, 860, 344, "ice"),
    g(1554, 860, 146, "lift", 0, 5, 170),
    { ...g(50, 692, 420, "ice"), ceiling: true },
    g(300, 652, 230),
    g(800, 670, 210),
    g(1390, 690, 150),
    g(1704, 690, 216),
    g(1620, 410, 150),
    g(1400, 460, 180),
    g(1236, 460, 164, "bridge", 0, 4),
    g(1010, 240, 190),
    blue(g(440, 290, 440)),
  ],
  sensors: [
    pad(90, 940),
    S(110, 800, "star", 600),
    S(430, 940, "nest", 0, 1),
    S(640, 290, "nest", 0, 2),
    key(905, 670, 600),
    key(1500, 860, 600),
    bell(490, 652),
    bell(1490, 460),
  ],
  machines: [
    { kind: "launcher", x: 690, y: 940, power: 0 },
    { kind: "reflector", x: 1752, y: 690, power: 5, direction: -1 },
    { kind: "wind", x: 1853, y: 690, power: 0, top: 385 },
  ],
  sockets: [{ x: 1190, y: 490, releaseX: 1300, transferX: 1300 }],
  blocks: [
    { x: 215, bottom: 940, top: 735, glass: true },
    { x: 1385, top: 806, bottom: 860 },
  ],
  charges: 1,
  chord: { ids: [6, 7], window: 180, hold: 600 },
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
    steps: [[0, { dir: 1 }], [27, { twin: true }], [146, { jump: true }]],
    end: 174,
  },
  {
    title: "Ride the tram and the lift. The far spring throws you to the bell.",
    steps: [
      [0, { dir: 1, twin: true }], [62, { jump: true }], [116, { dir: 0 }], [196, { dir: 1 }],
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
      [222, { dash: true }], [242, { dir: 0 }], [290, { dir: -1 }], [424, { jump: true }],
      [446, { build: true }], [456, { jump: true }],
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
