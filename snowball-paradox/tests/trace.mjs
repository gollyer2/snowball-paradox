import { Loop } from "../src/loop.ts";
import { levels } from "../src/levels.ts";
import { routes, input } from "./routes.mjs";
for (const [i, r] of routes.entries()) {
  if (process.argv[2] && !process.argv.slice(2).includes(String(i + 1)))
    continue;
  const l = new Loop(levels[i]);
  console.log(l.level.name);
  for (const path of r) {
    let last = -2,
      debug = [];
    while (l.state === "rolling") {
      l.advance(input(path, l.tick));
      const p = l.hero;
      if (p.ground !== last || l.events.some((e) => e.kind !== "tick")) {
        debug.push(
          [
            l.tick,
            Math.round(p.x),
            Math.round(p.y + 19),
            p.ground,
            ...l.events
              .filter((e) => e.kind !== "tick")
              .map((e) => e.kind + (e.id ?? "")),
          ].join(":"),
        );
        last = p.ground;
      }
    }
    console.log(l.state, Math.round(l.hero.x), l.net.seen, debug.join(" "));
    if (!l.record()) break;
  }
}
