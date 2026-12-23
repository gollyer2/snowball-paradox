import { ground as g, pad, key, bell, type Level } from "./world.ts";
export const levels: Level[] = [
  {
    name: "The First Memory",
    art: 1,
    task: "Hold the left plate and reach the clock.",
    hint: "Roll left onto the diamond. Stop there and press E to finish the loop. Then roll right with your echo and jump up to the clock.",
    spawn: { x: 366, y: 520 },
    goal: { x: 1152, y: 429 },
    floors: [
      g(0, 520, 558),
      g(558, 520, 336, "bridge", 0, 0),
      g(894, 520, 386),
      g(1000, 429, 280),
    ],
    sensors: [pad(122, 520)],
    machines: [],
  },
];
