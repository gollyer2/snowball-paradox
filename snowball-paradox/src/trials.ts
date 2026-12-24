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
  "First Roll": { clock: 7, blocks: [spike(700, 434, 520), move(spike(985, 255, 430), 0, 150, 100)],
    ways: ["0RJ 61RJ 109RJ 174RJ"] },
  "Second Self": { clock: 6.5, blocks: [spike(205, 476, 520), spike(1010, 460, 520)],
    ways: ["0O 7LJ 83O 89E", "0RJ 121O 157R 169O 186RJ"] },
  "Two Helpers": { clock: 6, blocks: [spike(170, 474, 560), move(spike(985, 385, 560), 0, 160, 140), spike(330, 476, 560)],
    ways: ["0OJ 6L 94O 101E", "0R 1RJ 5RJ 43O 54E", "0RJ"] },
  "Through the Glass": { clock: 5, blocks: [spike(255, 464, 540), spike(1030, 454, 540), spike(465, 482, 540)],
    ways: ["0R 11RJ 32RD 75RJ 94RD 139RJ"] },
  "Chain": { clock: 9, blocks: [spike(180, 507, 560), spike(925, 493, 560), move(spike(570, 307, 450), 0, 150, 130)],
    ways: ["0L 13O 15OJ 23L 74O 80E", "0R 19O 69R 132RJ 158O 171R 233O 244E", "0R 32RJ 65O 142R 191LJ 229O 259L 325LJ"] },
  "The Spring": { clock: 7, blocks: [spike(200, 536, 560), spike(425, 536, 560), spike(985, 306, 330)],
    ways: ["0O 7LJ 81O 87E", "0O 2R 7RJ 42O 112R 162O 178R 206O 223RJ"] },
  "The Cog": { clock: 6.5, blocks: [spike(245, 454, 540), spike(1010, 454, 540), move(spike(495, 421, 540), 0, 170, 160)],
    ways: ["0L 10O 56LJ 106O 120E", "0R 4O 14R 35O 90R 189O 206RJ"] },
  "The Snowball Machine": { clock: 6.5, blocks: [move(spike(785, 142, 317), 0, 150, 130), spike(225, 445, 531), move(spike(671, 129, 275), 0, 160, 120)],
    ways: ["0LJ 14LD 38O 64E", "0R 8O 115R 223RJ"] },
  "Updraft": { clock: 5, blocks: [spike(200, 474, 560), spike(465, 474, 560), move(spike(880, 155, 330), 0, 150, 120), spike(1035, 244, 330), move(spike(672, 250, 365), 0, 150, 140)],
    ways: ["0L 8LJ 79O 97E", "0R 7RJ 63O 72R 102O 111R 125O 138R 170RJ"] },
  "The Frozen Garden": { clock: 7.5, blocks: [spike(430, 480, 566), move(spike(900, 135, 310), 0, 130, 120), spike(210, 480, 566), move(spike(577, 129, 304), 0, 160, 120)],
    ways: ["0LJ 43O 55E", "0R 5O 74RJ 114O 157R 226O 235E", "0R 6RJ 39O 151R 228O 268RD"] },
  "Two Bells": { clock: 4.5, window: 60, blocks: [spike(350, 454, 540), spike(745, 454, 540), move(spike(1050, 365, 540), 0, 160, 110)],
    ways: ["0L 25O 33LJ 108O 114E", "0R 24O 45RJ"] },
  "Two Places at Once": { clock: 4.5, blocks: [spike(375, 466, 552), spike(590, 466, 552), spike(988, 354, 440), spike(720, 476, 552)],
    ways: ["0LJ 41O 49L 51LJ 76O 96E", "0R 7RJ 79RJ 98RD"] },
  "The Lantern Line": { clock: 6, blocks: [spike(205, 400, 486), spike(352, 400, 486), move(spike(985, 75, 250), 0, 110, 150)],
    ways: ["0LJ 40O 55E", "0R 1O 67RJ 114O 177R 201RJ 209RD"] },
  "The Paradox Garden": { clock: 5, window: 55, blocks: [spike(875, 286, 333), spike(290, 510, 561), spike(480, 499, 561), move(spike(1000, 225, 333), 0, 140, 120)],
    ways: ["0LJ 39O 51E", "0LJ 34O 75LJ 118O 129E", "0R 1RJ 39O 114OJ 125R 176RJ 217O"] },
  "The Sky Harbor": { clock: 5.5, blocks: [spike(510, 472, 544), spike(770, 472, 544), move(spike(300, 152, 310), 0, 140, 110)],
    ways: ["0O 25E", "0R 4O 64R 66O 119RJ 166O 172E", "0L 15O 99OJ 106L 186LJ"] },
  "Fall Up": { clock: 7.5, blocks: [spike(480, 220, 306), move(spike(800, 220, 306), 90, 0, 170), spike(1060, 454, 540), spike(225, 454, 540)],
    ways: ["0RQ 62RJ 95O 176R 235OJ 242R 285RQ"] },
  "The Inverted Sea": { clock: 7, blocks: [spike(245, 465, 516), spike(640, 202, 253), spike(1048, 439, 490), spike(800, 202, 245)],
    ways: ["0R 8O 75RJ 118O 137E", "0RQ 9O 63R 147RJ 198RJ 256RQ"] },
  "Needle Pass": { clock: 7.5, blocks: [spike(520, 454, 540), spike(520, 196, 282), spike(1033, 380, 456), spike(210, 461, 540)],
    ways: ["0R 6RJ 34O 60R 88O 114R 136O 182OJ 191R 263O 277E", "0O 22RQ 73O 157RJ 294RQ"] },
  "Glass Horizon": { clock: 8.5, blocks: [spike(375, 490, 540), spike(680, 490, 540), spike(400, 198, 248)],
    ways: ["0L 8O 76LJ 127O 141E", "0RJ 6O 50R 68RJ 74O 80R 108O 124E", "0LQ 9O 37LJ 109R 124O 144R 175RJ 275RD 297RQ 337RJ"] },
  "Falling Stars": { clock: 6.5, blocks: [spike(890, 447, 533), spike(455, 193, 279), spike(769, 447, 533), spike(720, 193, 278)],
    ways: ["0R 43O 108RJ 179RJ 212RD 237O 251E", "0RQ 43RJ 65RD 84O 163R 172RJ 253RQ"] },
  "Rope Ring": { clock: 5.5, blocks: [spike(950, 419, 456), move(spike(740, 414, 544), 0, 120, 150, 0.4), spike(270, 317, 360)],
    ways: ["0R 13RJ 61Ow 90R"] },
  "First Flight": { clock: 4.5, blocks: [spike(215, 289, 333), spike(950, 380, 430)],
    ways: ["0R 2O 67RJ 95O 125R 136RJ 177E", "0RJ 37Rw 86R"] },
  "The Western Bough": { clock: 4.5, blocks: [move(spike(230, 50, 182), 0, 130, 120), spike(1015, 305, 358)],
    ways: ["0RJ 24O 45E", "0L 3O 55LJ 82O 116OJ 121L 155E", "0LJ 32Lw 92L"] },
  "Shatterflight": { clock: 4.5, blocks: [spike(180, 251, 323), spike(1080, 329, 393)],
    ways: ["0R 4O 30OJ 45R 87RJ 100E", "0R 5O 52OJ 58R 92Rw 131RD 156E", "0RJ 40Rw 65R 79RD 89Rw 132R"] },
  "Two Golden Rings": { clock: 4.5, blocks: [spike(1075, 346, 392), spike(175, 284, 330)],
    ways: ["0O 19OJ 29RJ 70OJ 85R 114E", "0RJ 38Rw 72R 99E", "0OJ 2R 38Rw 75R 80O 109R"] },
  "A Step of Ice": { clock: 6, blocks: [spike(260, 454, 540), spike(870, 276, 362), move(spike(1005, 209, 362), 0, 160, 160)],
    ways: ["0R 15O 23OJ 28R 78RJ 114RF 130RJ 166O 180R 181RJ"] },
  "Stair of Snow": { clock: 4.5, blocks: [spike(250, 485, 553), spike(930, 146, 214), move(spike(531, 383, 475), 0, 160, 130)],
    ways: ["0RJ 56RJ 75RF 84O 92E", "0R 2RJ 31RF 49RJ 94RJ"] },
  "A Bridge of One": { clock: 4.5, blocks: [spike(175, 448, 488)],
    ways: ["0L 34LJ 82LF 91O 105E", "0L 25LJ 77LF 97LJ"] },
  "The Porcelain Tower": { clock: 4.5, blocks: [spike(225, 533, 562), spike(1030, 189, 221)],
    ways: ["0R 13O 18OJ 28R 67O 116OJ 121R 152RF 172O 178E", "0L 18LJ 60O 74E", "0R 3RJ 30RF 39RJ 103RJ"] },
  "The Glass Staircase": { clock: 4.5, blocks: [spike(1050, 144, 201), spike(205, 487, 550)],
    ways: ["0R 6O 84OJ 95R 135RJ 164RF 167O 179E", "0R 16RJ 43RF 54O 65E", "0RJ 38RF 52RJ 57RD 290O"] },
  "Two at Once": { clock: 5.5, blocks: [spike(330, 494, 560, 1), spike(330, 224, 290, 2), spike(880, 481, 560, 1), spike(555, 516, 560, 1)],
    ways: ["0R 34O 39OJ 47R 89RJ 102Rs 166RsJ"] },
  "Two at Dawn": { clock: 8, blocks: [spike(445, 472, 548, 1), spike(700, 481, 548, 1), spike(960, 462, 548, 1)],
    ways: ["0R 51RsJ 100O 118E", "0R 16O 67R 89O 100R 117O 127RJ 192O 238OJ 244Rs 301RsJ"] },
  "Crossed Tracks": { clock: 5, blocks: [spike(280, 514, 540, 1)],
    ways: ["0R 26RJ 31O 55R 69Rs 97RsJ 160O 172E", "0R 13RJ 77RJ 168Rs"] },
  "Staggered Steps": { clock: 5.5, blocks: [spike(250, 531, 565, 1)],
    ways: ["0R 12O 26OJ 42R 69Rs 122O 132E", "0RJ 36Rs 99RJ 182O 188E", "0R 5O 10RJ 22Rs 105RJ"] },
  "The Twin Peaks": { clock: 4.5, blocks: [spike(255, 535, 561, 1)],
    ways: ["0R 6Rs 16RJ 40Os 81Rs 98Os 105O 111E", "0R 12RJ 36Rs 80RJ 81O 91R 113RJ 126O 135E", "0R 20O 21RJ 27Rs 79RJ 145RJ 174RD"] },
  "Leg Up": { clock: 7, blocks: [spike(340, 487, 560), move(spike(890, 153, 310), 0, 150, 120), spike(1000, 263, 310)],
    ways: ["0R 30O 82OJ 91R 159O 171E", "0R 17O 57R 64O 123OJ 130R 190RV 283RJ"] },
  "The Three Bells": { clock: 5, window: 63, blocks: [spike(480, 479, 565), spike(655, 479, 565), move(spike(860, 280, 455), 0, 120, 110)],
    ways: ["0O 1OJ 3L 59LJ 104O 116E", "0R 3O 50RJ 84O 114R 171O 180E", "0OV 62OJ 107R 204RJ"] },
  "Below the Ice": { clock: 5, blocks: [move(spike(656, 250, 366), 0, 130, 120), spike(900, 505, 547)],
    ways: ["0LJ 34O 52E", "0R 35O 115E", "0R 25O 34R 75L 211O 221E", "0R 42L 224LV"] },
  "Clockwork River": { clock: 6, blocks: [spike(215, 459, 545), spike(400, 459, 545)],
    ways: ["0LJ 45O 63E", "0RJ 55O 187R 228O 243E", "0RJ 39O 77R 90O 138OJ 140R 170RV"] },
  "The Final Snowfall": { clock: 7, window: 90, blocks: [spike(440, 492, 578), spike(645, 492, 578), move(spike(790, 69, 244), 0, 110, 110)],
    ways: ["0L 6LJ 65O 75E", "0R 7RJ 67O 78E", "0L 3LJ 69LJ 113O 124E", "0R 6RJ 45O 58LV 86O 136L 171R 262RD 263RJ"] },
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
