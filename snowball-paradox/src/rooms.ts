// The rooms that teach. Each one adds a single idea and leaves everything else out.
// Their first plate lies against the wall, so holding A always ends on it.
import { ground as g, pad, key, bell, type Level, type Surface } from "./world.ts";
import { glass } from "./journeys.ts";

const roof = (x: number, y: number, w: number): Surface => ({ ...g(x, y, w, "ice"), ceiling: true });
const lane = (n: 1 | 2, f: Surface): Surface => ({ ...f, lane: n });
const at = (x: number, y: number) => ({ x, y });
const room = (name: string, spawn: [number, number], goal: [number, number], floors: Surface[], extra: Partial<Level> = {}): Level => ({
  name, art: 0, task: "", hint: [], spawn: at(...spawn), goal: at(...goal), floors, sensors: [], machines: [], ...extra,
});
const hook = { x: 550, y: 198, releaseX: 682, transferX: 682 };

export const lessons: Level[] = [
  room("First Roll", [120, 520], [1150, 430], [g(0, 520, 430), g(560, 520, 270), g(830, 430, 450)]),
  room("Second Self", [340, 520], [1140, 520], [g(0, 520, 600), g(600, 520, 290, "bridge", 0, 0), g(890, 520, 390)], { sensors: [pad(66, 520)] }),
  room("Two Helpers", [235, 560], [1195, 560],
    [g(0, 560, 520), g(330, 450, 170), g(520, 560, 260, "bridge", 0, 0), g(780, 560, 80), g(860, 560, 250, "bridge", 0, 1), g(1110, 560, 170)],
    { sensors: [pad(66, 560), pad(420, 450)] }),
  room("Through the Glass", [120, 540], [1150, 540], [g(0, 540, 640), g(898, 540, 382)], { blocks: [glass(400, 540)] }),
  room("Chain", [300, 560], [250, 350],
    [g(0, 560, 520), g(520, 560, 260, "bridge", 0, 0), g(780, 560, 500), g(700, 450, 190), g(440, 450, 260, "bridge", 0, 1), g(160, 350, 250)],
    { sensors: [pad(66, 560), pad(1070, 560)] }),
  room("The Spring", [330, 560], [1130, 330], [g(0, 560, 800), g(740, 330, 540)], { sensors: [pad(66, 560)], machines: [{ kind: "launcher", x: 610, y: 560, power: 0 }] }),
  room("The Cog", [380, 540], [1160, 540], [g(0, 540, 600), g(600, 540, 280, "bridge", 0, 0), g(880, 540, 400)], { sensors: [key(110, 540, 165)] }),
  room("Updraft", [330, 560], [1130, 330], [g(0, 560, 740), g(700, 330, 580)], { sensors: [pad(66, 560)], machines: [{ kind: "wind", x: 610, y: 560, power: 0, top: 305 }] }),
  room("Two Bells", [550, 540], [1160, 540], [g(0, 540, 1280)], { sensors: [bell(170, 540), bell(930, 540)], chord: { ids: [0, 1], window: 90, hold: 600 } }),
  room("Fall Up", [130, 540], [1150, 540], [g(0, 540, 420), roof(60, 220, 1040), g(960, 540, 320)]),
  room("Rope Ring", [145, 360], [1150, 456], [g(0, 360, 359), g(825, 456, 455)], { sockets: [hook], anchors: [hook] }),
  room("A Step of Ice", [130, 540], [1140, 362], [g(0, 540, 430), g(690, 362, 590)], { charges: 1 }),
  room("Two at Once", [120, 560], [1140, 560], [lane(1, g(0, 560, 1280)), lane(2, g(0, 290, 860))], { twin: { spawn: at(120, 290), goal: at(640, 290), mirror: false } }),
  room("Leg Up", [150, 560], [1140, 310], [g(0, 560, 960), g(640, 310, 640)]),
];
