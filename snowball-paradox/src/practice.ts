import { Loop } from "./loop.ts";
import { levels } from "./levels.ts";
import { input, routes, type Take } from "./solutions.ts";
import { bindings, skillKeys, HZ, type Frame, type Pulse } from "./world.ts";

// Teach a rule on the first board that uses it, including direct entry from
// level select. Seen topics are independent of solved levels and skips.
export function topics(index: number) {
  const l = levels[index];
  const has = (kind: string) => l.sensors.some((s) => s.kind === kind);
  return [
    true,
    !!l.blocks?.some((b) => b.glass),
    has("switch"),
    has("bell"),
    l.floors.some((f) => f.kind === "tram"),
    l.floors.some((f) => f.kind === "lift"),
    l.machines.some((d) => d.kind === "launcher"),
    l.machines.some((d) => d.kind === "wind"),
    l.machines.some((d) => d.kind === "reflector"),
    has("star"),
    !!l.blocks?.some((b) => !b.glass),
    !!l.sockets,
    (l.sockets?.length ?? 0) > 1,
    !!l.charges,
    !!l.twin,
    !!l.twin?.mirror,
    l.skill === "vault",
    !!l.chord && l.chord.ids.length > 1,
    !!l.floors.some((f) => f.kind === "belt"),
    !!l.sockets && has("bell"),
    !!l.sockets && l.secondary === "dash",
    !!l.sockets && !!l.charges,
    !!l.twin && l.sensors.length === 4,
  ].reduce((mask, present, bit) => (present ? mask | (1 << bit) : mask), 0);
}

type LessonStep = {
  code: string;
  control: string;
  key: string;
  title: string;
  why: string;
  start: number;
  end: number;
  record: boolean;
};
type Note = [string, string];
const first: Note[] = [
  [
    "Roll left to the blue diamond",
    "You control the white snowball. Reach the gold door on the right. Rolling onto the blue plate raises the bridge.",
  ],
  [
    "Save a copy of your run",
    "Each run lasts ten seconds. Press E to finish early. A blue echo will repeat your moves in the next run.",
  ],
  [
    "Follow the bridge to the right",
    "Your echo rolls left on its own. Watch it press the plate while you cross.",
  ],
  [
    "Break the violet crystal",
    "Shift dashes in the direction you face. Time stops here so you can try it.",
  ],
  [
    "Jump up to the clock door",
    "In live play, keep holding D and tap Space. The open clock door finishes the puzzle.",
  ],
];
const arch: Note[] = [
  [
    "Jump left to the high bell",
    "The door needs two bells within three seconds. In live play, press A and Space together.",
  ],
  [
    "Save the high bell",
    "E leaves a copy of your jump. It rings this bell while you work on the other one.",
  ],
  [
    "Roll right toward the edge",
    "The dotted circle is empty. You need to leave a snowball in it to create a rope ring.",
  ],
  [
    "Jump into the dotted circle",
    "In live play, keep holding D and press Space just before the edge.",
  ],
  [
    "Save the ring in midair",
    "E saves your run. Inside the halo the echo becomes a solid gold ring for the next loop.",
  ],
  [
    "Swing through the low bell",
    "Click once or tap W from rest. The ring catches and releases you automatically. Roll right after landing.",
  ],
];
const lessonNotes: Record<number, Note[]> = {
  0: first,
  12: arch,
  1: [
    [
      "Approach the left cog",
      "Cogs light up when you touch them. Hit both within 1.5 seconds to open the door.",
    ],
    [
      "Jump left onto the cog",
      "Hold A and jump. The cog only stays lit briefly, so save this jump for the next run.",
    ],
    [
      "Save the left jump",
      "E starts another ten-second loop. Your echo repeats your jump at exactly the same time.",
    ],
    [
      "Race your echo to the other cog",
      "Start right as soon as the echo starts left. Watch the two paths mirror each other.",
    ],
    [
      "Jump right onto the second cog",
      "Press Space while rolling right. When both cogs glow, the clock opens for four seconds.",
    ],
    [
      "Dash through the crystal",
      "Shift breaks violet glass. Stay on the ledge and aim right.",
    ],
    [
      "Jump onto the clock ledge",
      "Keep rolling right as you jump. If you miss in live play, hold Z to rewind and release to pause.",
    ],
  ],
  2: [
    [
      "Roll toward the left wall",
      "The spring on the right gets power from the diamond on the left.",
    ],
    [
      "Dash left through the glass",
      "Shift goes the way you face. Stop on the plate after you break through.",
    ],
    [
      "Save the power supply",
      "Your echo will hold down the plate while you take the launch.",
    ],
    [
      "Ride the belt to the spring",
      "The moving belt speeds you up. Keep D held and the spring will throw you onto the high cog.",
    ],
    [
      "Jump from the cog",
      "The cog opens the door briefly. Jump right while it glows.",
    ],
  ],
  3: [
    [
      "Roll onto the station diamond",
      "The plate starts the carriage. Leave an echo here so you can ride it.",
    ],
    [
      "Save the station run",
      "The carriage waits a moment before leaving. Use that time to board.",
    ],
    [
      "Board the carriage",
      "Roll right and let go near the center. Stay aboard as it passes through the bell.",
    ],
    [
      "Roll to the front",
      "The bell has opened the clock. Take a short run along the carriage.",
    ],
    [
      "Jump from the far end",
      "Keep rolling right. A jump alone is too short, so save your dash for the top.",
    ],
    [
      "Dash across the last gap",
      "Shift works in the air. Your dash recharges when you land.",
    ],
  ],
  4: [
    [
      "Jump left onto the cog",
      "Press A and Space together. The cog powers the column of wind for five seconds.",
    ],
    [
      "Save the wind timing",
      "Your echo will switch on the wind as you approach it.",
    ],
    [
      "Ride the wind",
      "Roll right and release D in the center of the updraft. Wait for the wind to lift you.",
    ],
    [
      "Drift onto the high diamond",
      "When you rise above the ledge, roll right and stop on the plate.",
    ],
    [
      "Save the high plate",
      "You now have two helpers. One powers the wind and the other holds the bridge.",
    ],
    [
      "Ride the updraft again",
      "Stop in the wind and let it lift you as high as your second echo.",
    ],
    [
      "Follow the upper echo",
      "Move right onto the high ledge as the bridge rises.",
    ],
    [
      "Dash across the bridge",
      "Keep moving right and break the violet glass with Shift.",
    ],
  ],
  6: [
    [
      "Pass both stars on the floor",
      "Red spikes end a run. Stop before the edge and leave a path under both stars.",
    ],
    [
      "Save a moving echo",
      "An echo can help at several points. Follow its timing on the ceiling.",
    ],
    [
      "Flip up and roll right",
      "Use Q and D together. Each star lights when the two grounded paths line up.",
    ],
    [
      "Drop beyond the thorns",
      "Wait until you pass the red spikes, then use Q to fall to the bank.",
    ],
  ],
  13: [
    [
      "Approach the first halo",
      "Each dotted halo needs its own saved echo. Make the near ring first.",
    ],
    [
      "Jump into the near halo",
      "Keep D held and press Space just before the edge.",
    ],
    [
      "Make the first ring",
      "Save the echo here. It becomes a fixed pivot for your next crossing.",
    ],
    [
      "Swing toward the second halo",
      "One click carries you up and away from the first ring.",
    ],
    [
      "Make the second ring",
      "Save while the far halo glows. Both gold rings will stay in place.",
    ],
    [
      "Start the first swing",
      "Click once or tap W. This time you can chain two swings.",
    ],
    [
      "Catch the second ring",
      "Click again. In live play you can queue this click during the first swing. Roll right after you land.",
    ],
  ],
  14: [
    [
      "Approach the near halo",
      "The violet wall blocks the path to the far ring. First, make a launch point.",
    ],
    [
      "Jump out over the gap",
      "Keep D held as you jump into the glowing circle.",
    ],
    [
      "Pin the near ring",
      "E turns the echo into a pivot. Next time you can swing toward the glass.",
    ],
    [
      "Swing toward the wall",
      "A tap releases you on the upswing. Watch for the moment the rope lets go.",
    ],
    [
      "Dash through the glass",
      "Tap Shift just after release. You can only break the violet glass while dashing.",
    ],
    [
      "Pin the far ring",
      "Save an echo inside the second halo. The glass returns every loop.",
    ],
    [
      "Swing from the near ring",
      "Start the crossing again. This time both gold rings are ready.",
    ],
    ["Break the glass again", "Use Shift after the first rope releases."],
    [
      "Swing onto the far bank",
      "Click again for the second ring. Keep rolling right after you land.",
    ],
  ],
  18: [
    [
      "Approach the edge",
      "You need a ring for distance and a shelf for height.",
    ],
    [
      "Jump into the halo",
      "Hold D and jump from the edge. Look for the halo to light up.",
    ],
    [
      "Pin the ring",
      "Leave this echo in the air. Your next loop starts with the ring ready.",
    ],
    [
      "Swing up the far side",
      "Click once and wait for the rope to release. You can build as soon as you are free.",
    ],
    [
      "Catch your flight with ice",
      "Press F near the top of your flight to place a shelf under you.",
    ],
    [
      "Jump from your new shelf",
      "Keep D held and press Space to reach the high door.",
    ],
  ],
  21: [
    [
      "Move in opposite directions",
      "Hold D. White rolls right while blue rolls left. Both still jump together.",
    ],
    [
      "Leave blue in its nest",
      "Hold S when blue reaches the upper nest and keep rolling white to the edge.",
    ],
    [
      "Jump only the white ball",
      "Keep S held and press Space. Blue stays put while white crosses the gap.",
    ],
    ["Save both nests", "E saves both snowballs in one recording."],
    [
      "Roll both toward the gaps",
      "Let blue move freely this time. Get close to both edges before jumping.",
    ],
    [
      "Jump both across",
      "Press Space with D held. The twins jump at the same time in opposite directions.",
    ],
    [
      "Park blue at the upper door",
      "Hold S and keep white moving until both are at their clocks.",
    ],
  ],
  26: [
    [
      "Roll to the low diamond",
      "The diamond powers a lift. Keep it pressed with an echo so you can ride up.",
    ],
    [
      "Save the lift operator",
      "Your echo will turn the lift on while you board.",
    ],
    ["Ride the lift", "Roll right, stop in the middle and wait for the top."],
    [
      "Move onto the upper plate",
      "This plate holds the last bridge. You also need an echo here for a high jump.",
    ],
    [
      "Save the upper echo",
      "Your next run can use the echo as a launch point.",
    ],
    [
      "Take the same lift",
      "Ride up beside your echo. Match its movement to stay within reach.",
    ],
    [
      "Leave the lift together",
      "Roll right. The vault is ready while you are close to your echo.",
    ],
    [
      "Vault onto the high cog",
      "Hold D and tap V beside the echo. Roll across before the cog goes dark.",
    ],
  ],
  31: [
    [
      "Tilt the mirror",
      "Jump left with A and Space. The diamond turns the mirror into a spring angled to the right.",
    ],
    [
      "Save the tilted mirror",
      "Keep the mirror powered while you work on the two bells.",
    ],
    ["Return to the left ledge", "Use the same jump as your first echo."],
    [
      "Ring the high bell",
      "Jump left again. The two bells must ring within 1.5 seconds of each other.",
    ],
    [
      "Save the upper bell",
      "Your echo will ring this bell while you travel right.",
    ],
    [
      "Ride the reflection",
      "Hold D from the start. The tilted mirror launches you through the second bell.",
    ],
    [
      "Jump from the ice",
      "Ice keeps you moving. Jump right before the edge to reach the clock.",
    ],
  ],
  5: [
    [
      "Roll right under the star",
      "Two snowballs need to line up on opposite sides of a star, one on the floor and one on the ceiling.",
    ],
    [
      "Leave an echo under the star",
      "Your echo will wait on the floor. You will travel across the ceiling.",
    ],
    [
      "Flip onto the ceiling",
      "Hold D and tap Q on the ground. Pass directly above your echo to light the star.",
    ],
    [
      "Drop onto the far bank",
      "The star stays lit for this run. Tap Q from the ceiling and keep rolling right to the clock.",
    ],
  ],
  10: [
    [
      "Roll right toward the edge",
      "You need a gold ring to cross. The dotted circle marks where you can make one.",
    ],
    [
      "Jump into the dotted circle",
      "Keep rolling right and tap Space just before you leave the ledge.",
    ],
    [
      "Pin an echo in the air",
      "Press E while the circle glows. Saving here turns the echo into a gold ring.",
    ],
    [
      "Click once to swing",
      "A tap handles the approach, catch and release. W does the same. Roll to the clock after landing.",
    ],
  ],
  15: [
    [
      "Roll toward the edge",
      "The bank is too high. Each loop gives you one ice charge to make a step.",
    ],
    [
      "Jump out over the gap",
      "The higher you are when you make ice, the higher the step will be.",
    ],
    [
      "Make ice under your feet",
      "Press F near the top of the jump. Watch a shelf appear under your snowball.",
    ],
    [
      "Save the shelf",
      "The ice stays solid. Your next snowball starts here with a fresh charge.",
    ],
    [
      "Take a short run right",
      "Each saved shelf is a new starting point. Use the edge for a longer jump.",
    ],
    ["Jump toward the clock", "In live play, keep D held and press Space."],
    [
      "Make a second step",
      "Press F in the air to stop the fall and give yourself another jump.",
    ],
    ["Jump to the door", "Press Space from the new shelf and roll right."],
  ],
  20: [
    [
      "Roll both snowballs right",
      "You control both lanes together. Put one snowball in each glowing nest.",
    ],
    [
      "Hold blue in the upper nest",
      "In live play, hold S while rolling right with D. The white ball keeps moving alone.",
    ],
    [
      "Save the pair in their nests",
      "E records both lanes. The copies will fill the nests while you head for the doors.",
    ],
    [
      "Roll both toward the clocks",
      "The live snowballs must reach their own doors together.",
    ],
    [
      "Park blue at its clock",
      "Hold S and keep moving white with D. Both doors open once the echoes settle.",
    ],
  ],
  25: [
    [
      "Roll left toward the step",
      "Three bells must ring within 1.5 seconds. Use one run for each outer bell.",
    ],
    ["Jump up to the left bell", "Land by the bell and listen for it to ring."],
    [
      "Save the left bell",
      "Your echo will make the same jump at the same time.",
    ],
    [
      "Roll right this time",
      "Now you need a second recording for the opposite bell.",
    ],
    ["Jump up to the right bell", "Match the timing of the left jump."],
    [
      "Save the right bell",
      "Both echoes will start beside you. That gives you a way up to the middle bell.",
    ],
    [
      "Vault straight up",
      "Tap V near a saved echo to jump extra high. Watch the three bells light together.",
    ],
    [
      "Roll right off the ledge",
      "The bells opened the clock. Drop down to the right platform.",
    ],
    ["Jump up to the exit", "Keep D held and press Space to finish."],
  ],
};

function movement(take: Take, j: number) {
  const [tick, dir, jump, action] = take[j];
  const previous = take[j - 1]?.[3];
  if (action === "record") return;
  if (action === "swing") return ["MouseLeft", "swing", "Left click / W"];
  if (jump) return ["Space", "jump", "Space"];
  if (action && (action !== "twin" || previous !== "twin"))
    return [bindings[action].code, action, bindings[action].key];
  if (previous === "swing") return;
  if (dir) return dir === 1 ? ["KeyD", "roll", "D"] : ["KeyA", "roll", "A"];
  if (!tick) return ["Enter", "wait", "Enter"];
}

function note(
  index: number,
  step: number,
  loop: number,
  code: string,
  control: string,
  prev?: string,
): Note {
  const level = levels[index];
  const manual = lessonNotes[index]?.[step];
  if (manual) return manual;
  const right = code === "KeyD";
  const tip = level.hint[loop];
  if (control === "echo")
    return [
      "Save this run",
      "E starts a new loop. Your echo repeats what you just did while you move freely.",
    ];
  if (control === "dash")
    return [
      "Dash forward",
      "Tap Shift to burst through violet glass or cross a wide gap. Land to recharge.",
    ];
  if (control === "flip")
    return [
      "Reverse gravity",
      "Tap Q on a surface. A star lights when you and an echo line up on the floor and ceiling.",
    ];
  if (control === "swing")
    return [
      prev === "swing" ? "Catch the second ring" : "Swing from the gold ring",
      tip,
    ];
  if (control === "build")
    return [
      "Make an ice shelf",
      "Tap F in midair to make a solid step. You have one charge per loop.",
    ];
  if (control === "twin")
    return [
      "Park the blue twin",
      "Hold S on solid ground to keep blue still. Release S to move both snowballs again.",
    ];
  if (control === "vault")
    return [
      "Vault beside your echo",
      "Tap V close to a recorded snowball. The extra height lets you reach the next ledge.",
    ];
  if (control === "wait") return ["Start without rolling", tip];
  if (control === "jump") return ["Jump from the ledge", tip];
  return ["Roll " + (right ? "right" : "left"), tip];
}

export class Practice {
  index: number;
  world: Loop;
  steps: LessonStep[][] = [];
  number = 0;
  cursor = 0;
  running = false;
  fraction = 0;
  cooldown = 0;
  feedback = "";
  constructor(index: number) {
    this.index = index;
    this.world = new Loop(levels[index]);
    let n = 0;
    for (const [loop, take] of routes[index].entries()) {
      const list: LessonStep[] = [];
      const add = (
        start: number,
        code: string,
        control: string,
        key: string,
        record = false,
      ) => {
        const [title, why] = note(
          index,
          n++,
          loop,
          code,
          control,
          list.at(-1)?.control,
        );
        if (list.length) list.at(-1)!.end = start;
        list.push({
          start,
          end: Infinity,
          code,
          control,
          key,
          title,
          why,
          record,
        });
      };
      for (let j = 0; j < take.length; j++) {
        const move = movement(take, j);
        if (move) add(take[j][0], move[0], move[1], move[2]);
      }
      if (loop < routes[index].length - 1) {
        const tail = take.at(-1)!;
        const pin = tail[3] === "record";
        add(tail[0] + (pin ? 0 : 25), "KeyE", "echo", "E", true);
        if (pin && !lessonNotes[index])
          Object.assign(list.at(-1)!, {
            title: "Pin the ring in midair",
            why: "E saves an echo. Inside this dotted halo, the echo becomes a gold ring you can swing from.",
          });
      }
      this.steps.push(list);
    }
  }
  get done() {
    return this.world.state === "won";
  }
  get loop() {
    return this.world.tracks.length;
  }
  get step() {
    return this.steps[this.loop][this.cursor];
  }
  get total() {
    return this.steps.reduce((sum, row) => sum + row.length, 0);
  }
  get take() {
    return routes[this.index][this.loop];
  }
  get liveKeys() {
    const { control, key, start } = this.step;
    const move = input(this.take, start);
    const held = move.dir === -1 ? "A" : move.dir === 1 ? "D" : "";
    if (control === "swing") return "Click once or tap W";
    if (control === "echo") return "Tap E to save";
    if (control === "roll")
      return "Hold " + key + (move.twin ? " and S" : "") + " to roll";
    if (control === "twin") return "Hold S" + (held ? " and " + held : "");
    const keys = [held, move.twin ? "S" : ""].filter(Boolean).join(" + ");
    return keys ? "Hold " + keys + " and tap " + key : "Tap " + key;
  }
  get waiting() {
    return !this.running && !this.cooldown && !this.done;
  }
  act(code: string) {
    if (!this.waiting) return;
    const skill = skillKeys.get(code);
    const actual = skill
      ? bindings[skill].code
      : code === "ArrowLeft"
        ? "KeyA"
        : code === "ArrowRight"
          ? "KeyD"
          : code;
    if (actual !== this.step.code) {
      this.feedback = "Try " + this.step.key + " for this step.";
      return;
    }
    this.feedback = "";
    if (this.step.record) {
      this.world.finish();
      if (!this.world.record()) throw Error("Invalid practice recording");
      this.number++;
      this.cursor = 0;
      this.cooldown = 0.42;
      this.fraction = 0;
    } else this.running = true;
  }
  update(dt: number, effect: (e: Pulse) => void) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.running || this.done) return;
    const l = this.world;
    this.fraction += dt * HZ * 0.8;
    while (this.fraction >= 1 && this.running) {
      this.fraction--;
      l.advance(input(this.take, l.tick));
      for (const e of l.events) effect(e);
      if (this.done) {
        this.running = false;
        return;
      }
      if (l.state !== "rolling") throw Error("Invalid practice step");
      if (l.tick === this.step.end) {
        this.running = false;
        this.cursor++;
        this.number++;
        this.fraction = 0;
      }
    }
  }
  // Preview only the path of the current move. Run a private copy through
  // the same physics, including existing echoes and moving platforms.
  preview(): Frame[] {
    if (!this.waiting || this.step.record) return [];
    const copy = this.world.performance();
    while (copy.state === "rolling" && copy.tick < this.step.end)
      copy.advance(input(this.take, copy.tick));
    return copy.path.slice(this.step.start);
  }
}
