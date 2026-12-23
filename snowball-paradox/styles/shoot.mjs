// node styles/shoot.mjs outdir scale look:room:step:tick[:path|title|pause|list|won|chapter] ...   Rooms and steps count from 1.
import { chromium } from "playwright-core";
import { createServer } from "vite";
const [out, k, ...shots] = process.argv.slice(2);
const s = await createServer({ configFile: false, logLevel: "error", server: { hmr: false, watch: null, host: "127.0.0.1", port: 0 }, optimizeDeps: { noDiscovery: true } });
await s.listen();
const b = await chromium.launch({ channel: "chrome" }), by = Map.groupBy(shots, (x) => x.split(":")[0]);
await Promise.all([...by].map(async ([id, list]) => {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: +k });
  p.on("pageerror", (e) => console.log("ERR", id, e.stack));
  await p.goto(s.resolvedUrls.local[0] + "#" + id); await p.waitForFunction(() => window.preview?.state.style, null, { timeout: 40000 });
  for (const shot of list) {
    const [, room, step, tick, flag = ""] = shot.split(":");
    await p.evaluate(([i, r, n, t, f]) => window.preview.still(i, r - 1, n - 1, +t, { path: f === "path", menu: f === "path" ? "" : f }), [id, room, step, tick, flag]).catch((e) => console.log("ERR", shot, e.message));
    await p.locator("canvas").screenshot({ path: `${out}/${shot.replaceAll(":", "-")}.png` });
  }
}));
await b.close(); await s.close();
