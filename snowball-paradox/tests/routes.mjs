import { input } from "../src/solutions.ts";
export { routes, input } from "../src/solutions.ts";
export function advance(l, route) {
  if (route.at(-1)[3] === "record" && l.tick === route.at(-1)[0]) l.finish();
  else l.advance(input(route, l.tick));
}
