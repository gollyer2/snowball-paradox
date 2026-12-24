// What makes each room hard, and a worked way through it. Both were found together: a solver looked for the
// safest way past the spikes, and the spikes were sized until even that way needed the timing the room should ask for.
import type { Control, Level } from "./world.ts";
type Block = NonNullable<Level["blocks"]>[number];
/** Red spikes. Short ones on a floor or a ceiling are teeth. Longer ones are posts, and those bob up by `up` in `period` ticks. */
const spike = (x: number, top: number, bottom: number, lane?: 1 | 2): Block => ({ x, top, bottom, ...(lane ? { lane } : {}) });
const move = (b: Block, dx: number, up: number, period: number, phase = 0): Block => ({ ...b, sway: { dx, dy: -up, period, phase } });
/** ways: one line per run. Each entry is a tick and what the keys do from then on: L, R or O for the roll, s while blue is stopped, w while the rope is held, and a tap of J, D, Q, F or V. E ends the run. */
export type Trial = { blocks: Block[]; clock: number; window?: number; ways: string[] };
export const trials: Record<string, Trial> = {
  "First Roll": { clock: 7.5, blocks: [spike(700, 490, 520), move(spike(985, 338, 430), 0, 150, 150)],
    ways: ["0R 59RJ 112RJ 164RJ"] },
  "Second Self": { clock: 8, blocks: [spike(205, 476, 520), spike(1010, 460, 520)],
    ways: ["0O 7LJ 83O 89E", "0RJ 121O 188R 201O 219RJ"] },
  "Two Helpers": { clock: 6, blocks: [spike(170, 516, 560), move(spike(985, 430, 560), 0, 160, 140)],
    ways: ["0L 4OJ 14L 102O 112E", "0R 11RJ 45O 59E", "0R"] },
  "Through the Glass": { clock: 5.5, blocks: [spike(255, 496, 540), spike(1030, 490, 540)],
    ways: ["0R 9RJ 31RD 76RJ 94RD 142RJ"] },
  "Chain": { clock: 10, blocks: [spike(180, 524, 560), spike(925, 514, 560), move(spike(570, 352, 450), 0, 150, 130)],
    ways: ["0L 14O 24OJ 36L 89O 95E", "0R 19O 75R 138RJ 164O 177R 239O 250E", "0R 43RJ 65O 143R 192LJ 229O 262L 328LJ"] },
  "The Spring": { clock: 8.5, blocks: [spike(200, 536, 560), spike(425, 536, 560), spike(985, 306, 330)],
    ways: ["0O 17LJ 99O 105E", "0O 1R 8RJ 43O 134R 168O 198R 223O 245RJ"] },
  "The Cog": { clock: 7, blocks: [spike(245, 470, 540), spike(1010, 456, 540)],
    ways: ["0L 10O 54LJ 110O 128E", "0R 31O 86R 180O 197RJ"] },
  "The Snowball Machine": { clock: 7.5, blocks: [move(spike(785, 147, 317), 0, 150, 130)],
    ways: ["0L 7LD 27O 40E", "0R 8O 115R 229RJ"] },
  "Updraft": { clock: 6.5, blocks: [spike(200, 507, 560), spike(465, 488, 560), move(spike(880, 174, 330), 0, 150, 120), spike(1035, 277, 330)],
    ways: ["0L 8LJ 90O 108E", "0R 8RJ 62O 78R 108O 121R 135O 149R 183RJ"] },
  "The Frozen Garden": { clock: 7.5, blocks: [spike(430, 504, 566), move(spike(900, 205, 310), 0, 130, 120)],
    ways: ["0LJ 43O 55E", "0R 5O 74RJ 114O 167R 238O 247E", "0R 11RJ 37O 91R 111O 166R 209RJ 233RD 306O"] },
  "Two Bells": { clock: 5, window: 60, blocks: [spike(350, 484, 540), spike(745, 484, 540), move(spike(1050, 410, 540), 0, 160, 110)],
    ways: ["0L 17O 52L 64LJ 130O 136E", "0R 26O 47RJ"] },
  "Two Places at Once": { clock: 5, blocks: [spike(375, 468, 552), spike(590, 468, 552)],
    ways: ["0LJ 42O 50L 55LJ 76O 100E", "0R 8RJ 89RD 95RJ 174O"] },
  "The Lantern Line": { clock: 7, blocks: [spike(205, 431, 486), spike(352, 437, 486), move(spike(985, 129, 250), 0, 110, 150)],
    ways: ["0LJ 40O 55E", "0R 4O 67RJ 116O 185R 205RJ 222RD"] },
  "The Paradox Garden": { clock: 6.5, window: 55, blocks: [spike(875, 293, 333), spike(290, 517, 561)],
    ways: ["0LJ 39O 51E", "0LJ 34O 83LJ 119O 130E", "0R 20RJ 39O 131OJ 142R 196RJ 235O 278R"] },
  "The Sky Harbor": { clock: 5.5, blocks: [spike(510, 472, 544), spike(770, 472, 544), move(spike(300, 152, 310), 0, 140, 110)],
    ways: ["0O 25E", "0R 4O 64R 66O 119RJ 166O 172E", "0L 15O 99OJ 106L 186LJ"] },
  "Fall Up": { clock: 9, blocks: [spike(480, 220, 261), move(spike(800, 220, 269), 90, 0, 170), spike(1060, 504, 540)],
    ways: ["0RQ 56RJ 93O 197R 254OJ 261R 306RQ"] },
  "The Inverted Sea": { clock: 7.5, blocks: [spike(245, 437, 516), spike(640, 202, 288)],
    ways: ["0R 8O 75RJ 118O 137E", "0RQ 9O 68R 157RJ 251RQ"] },
  "Needle Pass": { clock: 8.5, blocks: [spike(520, 490, 540), spike(520, 196, 246)],
    ways: ["0R 33O 34OJ 60R 88O 113R 135O 181OJ 188R 262O 274E", "0O 23RQ 73O 164RJ 290RQ"] },
  "Glass Horizon": { clock: 10, blocks: [spike(375, 490, 540), spike(680, 490, 540), spike(400, 198, 248)],
    ways: ["0L 11O 79LJ 130O 144E", "0RJ 6O 50R 68RJ 74O 88R 108O 126E", "0LQ 9O 37LJ 109R 124O 148R 179RJ 294RD 327RQ 372RJ"] },
  "Falling Stars": { clock: 7, blocks: [spike(890, 457, 533), spike(455, 193, 279)],
    ways: ["0R 44O 105R 116RJ 182RJ 215RD 224O 252E", "0RQ 45RJ 68RD 78O 157R 181RJ 254RQ"] },
  "Rope Ring": { clock: 6, blocks: [spike(950, 421, 456), move(spike(740, 420, 560), 0, 120, 150)],
    ways: ["0Rw 16Ow 67Rw 71RwJ 91Ow 102Rw 156R"] },
  "First Flight": { clock: 5, blocks: [spike(215, 289, 333), spike(950, 380, 430)],
    ways: ["0R 2O 67RJ 95O 125R 136RJ 177E", "0RwJ 86R"] },
  "The Western Bough": { clock: 5, blocks: [move(spike(230, 50, 182), 0, 130, 120), spike(1015, 305, 358)],
    ways: ["0RJ 24O 45E", "0L 3O 55LJ 82O 116OJ 121L 155E", "0LwJ 92L"] },
  "Shatterflight": { clock: 5, blocks: [spike(180, 275, 323), spike(1080, 350, 393)],
    ways: ["0R 4O 30OJ 45R 87RJ 100E", "0Rw 5Ow 52OwJ 58Rw 131RD 156E", "0RwJ 67R 79RD 88Rw 133R"] },
  "Two Golden Rings": { clock: 5, blocks: [spike(1075, 358, 392), spike(175, 296, 330)],
    ways: ["0O 19OJ 29RJ 70OJ 85R 114E", "0RwJ 72R 99E", "0OwJ 2Rw 3Ow 4Rw 75R 82O 98R"] },
  "A Step of Ice": { clock: 6.5, blocks: [spike(260, 461, 540), spike(870, 291, 362)],
    ways: ["0R 15O 39OJ 44R 99RJ 129RF 138RJ 174O 193R 200RJ"] },
  "Stair of Snow": { clock: 5, blocks: [spike(250, 467, 553), spike(930, 128, 214)],
    ways: ["0RJ 59RJ 86RF 96O 110E", "0R 8O 33RJ 54RF 64O 89RJ 134RJ"] },
  "A Bridge of One": { clock: 5, blocks: [spike(175, 448, 488)],
    ways: ["0L 38LJ 86LF 95O 109E", "0L 24LJ 76LF 93LJ"] },
  "The Porcelain Tower": { clock: 5, blocks: [spike(225, 526, 562), spike(1030, 181, 221)],
    ways: ["0R 13O 22OJ 32R 72O 139OJ 143R 174RF 192O 198E", "0L 18LJ 60O 74E", "0R 8RJ 34RF 49RJ 99RJ"] },
  "The Glass Staircase": { clock: 5, blocks: [spike(1050, 144, 201), spike(205, 487, 550)],
    ways: ["0R 6O 84OJ 95R 135RJ 164RF 167O 179E", "0R 16RJ 43RF 54O 65E", "0RJ 38RF 53RJ 60RD 281O 313R"] },
  "Two at Once": { clock: 6, blocks: [spike(330, 510, 560, 1), spike(330, 240, 290, 2), spike(880, 500, 560, 1)],
    ways: ["0R 27O 43OJ 51R 96RJ 128Rs 177RsJ"] },
  "Two at Dawn": { clock: 9.5, blocks: [spike(445, 500, 548, 1), spike(700, 506, 548, 1), spike(960, 491, 548, 1)],
    ways: ["0R 49RsJ 100O 118E", "0R 15O 79R 96O 107R 125O 157RJ 224O 281OJ 287Rs 346RsJ"] },
  "Crossed Tracks": { clock: 5.5, blocks: [spike(280, 506, 540, 1)],
    ways: ["0R 26RJ 31O 52R 66Rs 94RsJ 157O 169E", "0R 15RJ 76RJ 168Rs"] },
  "Staggered Steps": { clock: 5.5, blocks: [spike(250, 531, 565, 1)],
    ways: ["0R 12O 26OJ 42R 69Rs 122O 132E", "0RJ 34Rs 104RJ 184O 190E", "0R 5O 17RJ 30Rs 112RJ"] },
  "The Twin Peaks": { clock: 5, blocks: [spike(255, 535, 561, 1)],
    ways: ["0R 6Rs 16RJ 40Os 90Rs 106Os 113O 119E", "0R 12RJ 36Rs 80RJ 81O 91R 113RJ 126O 135E", "0R 20O 21RJ 29Rs 81RJ 141RJ 177RD"] },
  "Leg Up": { clock: 7.5, blocks: [spike(340, 494, 560), move(spike(890, 168, 310), 0, 150, 120)],
    ways: ["0R 30O 92OJ 101R 170O 182E", "0R 20O 58R 60O 127OJ 133R 198RV"] },
  "The Three Bells": { clock: 5.5, window: 70, blocks: [spike(480, 479, 565), spike(655, 479, 565), move(spike(860, 280, 455), 0, 120, 110)],
    ways: ["0O 4OJ 10L 76LJ 111O 123E", "0R 3O 50RJ 84O 120R 171O 180E", "0OV 60OJ 105R 193RJ"] },
  "Below the Ice": { clock: 6, blocks: [move(spike(656, 256, 366), 0, 130, 120), spike(900, 507, 547)],
    ways: ["0LJ 31O 52E", "0R 34O 115E", "0R 25O 34R 75L 211O 221E", "0R 42L 221LV"] },
  "Clockwork River": { clock: 6, blocks: [spike(215, 459, 545), spike(400, 468, 545)],
    ways: ["0LJ 45O 63E", "0RJ 57O 187R 228O 243E", "0RJ 39O 70R 83O 137RJ 167RV"] },
  "The Final Snowfall": { clock: 7, window: 90, blocks: [spike(440, 534, 578), spike(645, 534, 578), move(spike(790, 134, 244), 0, 110, 110)],
    ways: ["0L 8LJ 66O 78E", "0R 8RJ 67O 78E", "0L 4LJ 70LJ 116O 127E", "0R 9RJ 44O 59LV 87O 139L 175R 266RD 267RJ"] },
};
const TAPS: Record<string, keyof Control> = { J: "jump", D: "dash", Q: "flip", F: "build", V: "vault" };
/** Turns one line of ways into the keys held and tapped at any tick. */
export function read(way: string): { at(t: number): Control; end?: number } {
  const steps = way.split(" ").map((w) => { const [, n, k] = /^(\d+)(.*)$/.exec(w)!; return [+n, k] as const; }), last = steps[steps.length - 1], end = last[1] === "E" ? last[0] : undefined; if (end !== undefined) steps.pop();
  return { end, at(t) {
    let i = steps.length - 1; while (i > 0 && steps[i][0] > t) i--; const [n, k] = steps[i], c: Control = { dir: k[0] === "R" ? 1 : k[0] === "L" ? -1 : 0, twin: k.includes("s"), swing: k.includes("w") };
    if (n === t) for (const q of k) if (TAPS[q]) (c as any)[TAPS[q]] = true; return c;
  } };
}
