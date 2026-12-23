import {
  ground as g,
  bell,
  pad,
  type Level,
  type Skill,
  type Surface,
  type Sensor,
} from "./world.ts";

const pt = (x: number, y: number) => ({ x, y });
// Mark the start of a safe release on the upswing. A transfer to a second
// rope can start sooner than a flight to pin the next halo.
const halo = (
  x: number,
  y: number,
  releaseX: number,
  transferX = releaseX,
) => ({
  x,
  y,
  releaseX,
  transferX,
});
const roof = (x: number, y: number, w: number): Surface => ({
  ...g(x, y, w, "ice"),
  ceiling: true,
});
export const glass = (x: number, bottom: number) => ({
  x,
  bottom,
  top: bottom - 205,
  glass: true,
});
const thorn = (x: number, top: number, bottom: number) => ({ x, top, bottom });
const point = (p: [number, number]) => pt(...p);
const star = (x: number, y: number): Sensor => ({
  x,
  y,
  kind: "star",
  duration: 600,
});
const nest = (lane: 1 | 2, x: number, y: number): Sensor => ({
  x,
  y,
  kind: "nest",
  duration: 0,
  lane,
});
function route(
  skill: Skill,
  name: string,
  art: number,
  spawn: [number, number],
  goal: [number, number],
  task: string,
  hint: string[],
  floors: Surface[],
  extra: Partial<Level>,
): Level {
  return {
    skill,
    name,
    art,
    task,
    hint,
    spawn: point(spawn),
    goal: point(goal),
    floors,
    sensors: [],
    machines: [],
    ...extra,
  };
}

const sky = [
  route(
    "flip",
    "The Inverted Sea",
    13,
    [130, 516],
    [1140, 490],
    "Light the star between two snowballs, one on the floor and one on the ceiling.",
    [
      "Roll right and press E directly under the star. Your echo will wait there.",
      "Start with D + Q to flip onto the ceiling. Pass above your echo to light the star. Tap Q over the far bank to fall.",
    ],
    [g(0, 516, 503), roof(66, 202, 961), g(793, 490, 487)],
    { sensors: [star(365, 359)] },
  ),
  route(
    "flip",
    "Needle Pass",
    3,
    [110, 540],
    [1160, 456],
    "Light both stars in one loop. A moving echo can help with both.",
    [
      "Hold D along the floor past both stars. Press E before you reach the gap.",
      "Start with D + Q. Match your echo on the ceiling. Tap Q once you pass the red thorns.",
    ],
    [g(0, 540, 839), roof(68, 196, 1005), g(943, 456, 337)],
    {
      sensors: [star(328, 368), star(720, 368)],
      blocks: [thorn(873, 349, 570)],
    },
  ),
  route(
    "flip",
    "The Long Way Down",
    11,
    [1150, 480],
    [135, 488],
    "Pair up across the valley. Only grounded snowballs can light stars.",
    [
      "Roll left along the floor. Jump the gap after the first star. Press E beneath the second.",
      "Start with A + Q. Jump down from the ceiling to pass under the thorn. Tap Q after the second star to drop left.",
    ],
    [g(792, 480, 488), g(300, 480, 378), roof(203, 186, 1012), g(0, 488, 237)],
    {
      sensors: [star(924, 333), star(463, 333)],
      blocks: [thorn(731, 156, 246)],
    },
  ),
  route(
    "flip",
    "Glass Horizon",
    10,
    [531, 540],
    [1175, 443],
    "One star behind you, one ahead. How will your echoes cover both?",
    [
      "Roll left and press E beneath the left star.",
      "Roll right and press E beneath the right star.",
      "Start with A + Q. At the first star turn right. Dash through the wall with Shift, tap Q at the second star and jump up.",
    ],
    [g(0, 540, 748), roof(50, 198, 995), g(748, 540, 323), g(1075, 443, 205)],
    {
      secondary: "dash",
      sensors: [star(233, 369), star(807, 369)],
      blocks: [glass(648, 394)],
    },
  ),
  route(
    "flip",
    "Falling Stars",
    13,
    [145, 533],
    [1140, 400],
    "Weave three stars together. Can two paths catch all three?",
    [
      "Roll right. Jump the gap, dash through the low wall with Shift and press E beneath the last star.",
      "Start with D + Q. Dash after the first star and jump under the thorn after the second. Tap Q at the third star.",
    ],
    [g(0, 533, 406), g(514, 533, 548), roof(86, 193, 1018), g(1062, 400, 218)],
    {
      secondary: "dash",
      sensors: [star(323, 363), star(629, 363), star(976, 363)],
      blocks: [
        { ...glass(456, 333), top: 164 },
        { ...glass(793, 535), top: 386 },
        thorn(794, 143, 249),
      ],
    },
  ),
];
const swing = [
  route(
    "swing",
    "First Flight",
    14,
    [125, 333],
    [1144, 430],
    "Jump into the dotted halo. Press E in the air to leave a rope ring.",
    [
      "Hold D, jump near the edge and press E in the dotted halo. This gives your next snowball a fixed rope ring.",
      "Click the gold ring once or tap W. You roll, catch and release automatically. Hold D after landing. To time the release yourself, hold left click until prompted.",
    ],
    [g(0, 333, 339), g(809, 430, 471)],
    { sockets: [halo(530, 171, 662)] },
  ),
  route(
    "swing",
    "The Western Bough",
    9,
    [1098, 358],
    [132, 182],
    "The western clock is too high for a jump. Find a way to ride the wind.",
    [
      "Jump right and press E on the high diamond to power the wind.",
      "Roll left. Jump near the edge and press E in the halo to pin a ring.",
      "Click the gold ring or tap W. Let the swing carry you into the wind. Roll left with A to the clock.",
    ],
    [
      g(930, 358, 350),
      g(305, 420, 223, "ice"),
      g(0, 182, 305),
      g(1124, 252, 156),
    ],
    {
      sensors: [pad(1205, 252)],
      machines: [{ kind: "wind", x: 410, y: 420, power: 0, top: 155 }],
      sockets: [halo(742, 177, 475)],
    },
  ),
  route(
    "swing",
    "Under the Arch",
    6,
    [125, 315],
    [1148, 425],
    "Ring both bells within three seconds of each other. Swing under the red tip.",
    [
      "Jump left with A + Space. Press E on the high ledge to save the bell.",
      "Hold D, jump near the edge and press E in the dotted halo to make a ring.",
      "Click the gold ring once or tap W. Stay on the ground at the start. The swing catches the low bell and releases for you. Hold D after landing.",
    ],
    [g(0, 315, 340), g(820, 425, 460), g(0, 206, 125)],
    {
      sensors: [bell(57, 206), bell(537, 485)],
      chord: { ids: [0, 1], window: 180, hold: 600 },
      sockets: [halo(517, 164, 665)],
      blocks: [thorn(656, 174, 292)],
    },
  ),
  route(
    "swing",
    "Two Golden Rings",
    14,
    [112, 330],
    [1155, 392],
    "The second halo is out of reach. Use one echo to place another.",
    [
      "Roll right, jump near the edge and press E in the first halo.",
      "Click once or tap W to swing. After the rope releases, press E inside the far halo.",
      "Click once for the first swing. While swinging, click again to queue the second. Hold D after landing.",
    ],
    [g(0, 330, 286), g(985, 392, 295)],
    { sockets: [halo(425, 177, 628, 549), halo(858, 221, 969)] },
  ),
  route(
    "swing",
    "Shatterflight",
    12,
    [117, 323],
    [1155, 393],
    "The crystal separates the two halos. Reach both, then swing to the clock.",
    [
      "Jump right from the edge and press E in the first halo.",
      "Click the gold ring or tap W to swing. Tap Shift at the wall just after release. Press E in the far halo.",
      "Click once for the first swing and again to queue the second. Dash with Shift through the wall after release. Roll right to the clock.",
    ],
    [g(0, 323, 295), g(1014, 393, 266)],
    {
      sockets: [halo(425, 177, 607, 535), halo(919, 213, 1020)],
      secondary: "dash",
      blocks: [{ ...glass(692, 564), top: 94 }],
    },
  ),
];
const craft = [
  route(
    "build",
    "Stair of Snow",
    15,
    [132, 553],
    [1125, 214],
    "Make ice with F in midair. Save it with E to start there next loop.",
    [
      "Jump right from the edge. Tap F at the peak to make ice under you. Press E there to start on this shelf next time.",
      "Run to the shelf edge and jump right. Tap F at the peak, then jump again from your new shelf.",
    ],
    [g(0, 553, 403), g(771, 214, 509)],
    { charges: 1 },
  ),
  route(
    "build",
    "A Bridge of One",
    1,
    [1146, 409],
    [119, 488],
    "Stretch two shelves across the lake. Height costs you distance.",
    [
      "Jump left from the edge. As you fall back to your starting height, tap F to make a shelf and press E on it.",
      "Jump left from the end of the shelf. Wait until you drop back down to tap F. Jump again from the new shelf to the bank.",
    ],
    [g(972, 409, 308), g(0, 488, 255)],
    { charges: 1 },
  ),
  route(
    "build",
    "The Porcelain Tower",
    15,
    [121, 562],
    [1145, 221],
    "One staircase, two bells. Ring them within two seconds of each other.",
    [
      "Jump right near the edge. Tap F at the peak and press E to save the shelf.",
      "From the shelf, jump back left to the first bell and press E there.",
      "Jump right from the same shelf. Tap F at the peak, then jump over the thorns to the second bell.",
    ],
    [g(0, 562, 342), g(769, 221, 511), g(0, 325, 296)],
    {
      charges: 1,
      blocks: [thorn(708, 339, 573)],
      sensors: [bell(192, 325), bell(917, 221)],
      chord: { ids: [0, 1], window: 120, hold: 600 },
    },
  ),
  route(
    "build",
    "The Last Branch",
    14,
    [100, 341],
    [1160, 255],
    "A ring can get you over the valley. Can ice get you up to the door?",
    [
      "Jump right from the edge and press E inside the halo to make a ring.",
      "Click the ring or tap W. After the rope releases, tap F near the top of your flight to build a shelf. Jump right from it.",
    ],
    [g(0, 341, 335), g(1035, 255, 245)],
    { charges: 1, secondary: "swing", sockets: [halo(507, 175, 678)] },
  ),
  route(
    "build",
    "The Glass Staircase",
    2,
    [123, 550],
    [1156, 201],
    "Leave a path above the thorns. Save the dash for the glass.",
    [
      "Jump right near the edge. Tap F at the peak and press E on your shelf.",
      "Take a short run right. Jump, tap F at the peak and press E to save the higher shelf.",
      "Jump right and tap F above the thorns. Run to the edge of this shelf and tap Shift to dash through the glass.",
    ],
    [g(0, 550, 312), g(951, 201, 329)],
    {
      charges: 1,
      secondary: "dash",
      blocks: [thorn(659, 353, 556), { ...glass(925, 571), top: 99 }],
    },
  ),
];
function twins(
  name: string,
  art: number,
  task: string,
  hint: string[],
  mirror: boolean,
  end: number,
  lower: Surface[],
  upper: Surface[],
  extra: Partial<Level> = {},
) {
  const sky = upper.map((f) => ({ ...f, lane: 2 as const }));
  const spawn = mirror ? 1160 : 120;
  return route(
    "twin",
    name,
    art,
    [120, lower[0].y],
    [1140, lower.at(-1)!.y],
    task,
    hint,
    [...lower.map((f) => ({ ...f, lane: 1 as const })), ...sky],
    {
      twin: {
        mirror,
        spawn: pt(spawn, upper[0].y),
        goal: pt(end, upper.at(-1)!.y),
      },
      ...extra,
    },
  );
}

const pairs = [
  twins(
    "Two at Dawn",
    16,
    "Fill both nests with one recorded pair. Guide the live pair to the clocks.",
    [
      "Roll right together. Hold S to park blue in the upper nest while white rolls to the lower one. Press E to save both.",
      "Roll right again. Hold S when blue reaches its clock and keep rolling white to the other clock.",
    ],
    false,
    795,
    [g(0, 548, 1280)],
    [g(0, 276, 893)],
    { sensors: [nest(1, 582, 548), nest(2, 337, 276)] },
  ),
  twins(
    "Crossed Tracks",
    5,
    "Blue rolls in reverse. Leave one pair on opposite sides of the gap.",
    [
      "Hold D. Blue moves left. Hold S when blue reaches its nest, jump white across the gap and press E at the lower nest.",
      "Hold D and jump both across the gaps. Park blue at its clock with S while white rolls on.",
    ],
    true,
    432,
    [g(0, 540, 470), g(612, 540, 668)],
    [g(810, 265, 470), g(327, 265, 341)],
    { sensors: [nest(1, 731, 540), nest(2, 968, 265)] },
  ),
  twins(
    "Staggered Steps",
    15,
    "All four nests must stay filled. How can the same pair reach both banks?",
    [
      "Roll right. Hold S on the first blue nest and roll white to its first nest. Press E to save the pair.",
      "Park blue there again. At the lower edge release S, jump both together and press E on the far nests.",
      "Repeat the paired jump. Keep rolling both to their clocks.",
    ],
    false,
    906,
    [g(0, 565, 574), g(680, 482, 600)],
    [g(0, 297, 340), g(446, 214, 562)],
    {
      sensors: [
        nest(1, 500, 565),
        nest(2, 266, 297),
        nest(1, 930, 482),
        nest(2, 696, 214),
      ],
    },
  ),
  twins(
    "Mirror Ridge",
    10,
    "Blue must travel farther than white. Try parking blue on the way back.",
    [
      "Hold D and jump twice. Hold S as blue lands in the upper nest. Roll white back left to its nest and press E.",
      "Press Enter and wait one second so the nests fill in time. Hold D and repeat both jumps. Hold S at the blue clock and jump white across.",
    ],
    true,
    369,
    [g(0, 556, 281), g(403, 556, 517), g(1000, 486, 280)],
    [g(702, 278, 578), g(262, 278, 354)],
    { sensors: [nest(1, 509, 556), nest(2, 522, 278)] },
  ),
  twins(
    "The Twin Peaks",
    16,
    "Fill both pairs of nests, then line up the twins to break both crystals.",
    [
      "Roll right. Hold S at the first blue nest and press E when white reaches the lower nest.",
      "Repeat the start. Release S near the lower edge and jump both together. Press E at the middle nests.",
      "Repeat that crossing. Jump both from the next edge and tap Shift in the air to break both walls.",
    ],
    false,
    950,
    [g(0, 561, 443), g(564, 514, 263), g(960, 495, 320)],
    [g(0, 288, 260), g(354, 241, 326), g(758, 233, 345)],
    {
      sensors: [
        nest(1, 391, 561),
        nest(2, 218, 288),
        nest(1, 688, 514),
        nest(2, 500, 241),
      ],
      secondary: "dash",
      blocks: [
        { ...glass(927, 510), lane: 1, top: 310 },
        { ...glass(718, 233), lane: 2, top: 78 },
      ],
    },
  ),
];
export const newChapters = [...sky, ...swing, ...craft, ...pairs];
