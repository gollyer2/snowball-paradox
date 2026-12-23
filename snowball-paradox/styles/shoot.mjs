// node styles/shoot.mjs outdir scale id:take:tick [id:rN:tick ...]  rN opens room N. Every still gets its own page, loaded in turn and shot together.
import { chromium } from "playwright-core";
import { createServer } from "vite";
const [out, k, ...shots] = process.argv.slice(2);
const s = await createServer({ root: "styles", configFile: false, logLevel: "error", server: { hmr: false, watch: null, host: "127.0.0.1", port: 0, fs: { allow: [".."] } } });
await s.listen();
const b = await chromium.launch({ channel: "chrome" }), by = Map.groupBy(shots, (x) => x.split(":")[0]);
const pages = [];
for (const [id, list] of by) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1128 }, deviceScaleFactor: +k });
  p.on("pageerror", (e) => console.log("ERR", id, e.stack));
  await p.goto(s.resolvedUrls.local[0] + "#" + id);
  await p.waitForFunction(() => window.preview?.state.style, null, { timeout: 40000 });
  pages.push([p, id, list]);
}
await Promise.all(pages.map(async ([p, id, list]) => {
  for (const shot of list) {
    const [, take, tick, dir = 1] = shot.split(":");
    await p.evaluate(([i, a, t, d]) => (a[0] === "r" ? window.preview.room(i, +a.slice(1), +t, +d) : window.preview.show(i, +a, +t)), [id, take, tick, dir]).catch((e) => console.log("ERR", shot, e.message));
    await p.locator("canvas").screenshot({ path: `${out}/${id}-${take}-${tick}.png` });
  }
}));
await b.close(); await s.close();
