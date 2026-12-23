// node styles/shoot.mjs outdir scale id:take:tick [id:take:tick ...]  Every still gets its own page, all at once.
import { chromium } from "playwright-core";
import { createServer } from "vite";
const [out, k, ...shots] = process.argv.slice(2);
const s = await createServer({ root: "styles", configFile: false, logLevel: "error", server: { host: "127.0.0.1", port: 0, fs: { allow: [".."] } } });
await s.listen();
const b = await chromium.launch({ channel: "chrome" });
await Promise.all(shots.map(async (shot) => {
  const [id, take, tick] = shot.split(":"), p = await b.newPage({ viewport: { width: 1920, height: 1128 }, deviceScaleFactor: +k });
  p.on("pageerror", (e) => console.log("ERR", id, e.stack));
  await p.goto(s.resolvedUrls.local[0] + "#" + id);
  await p.waitForFunction(() => window.preview?.state.style, null, { timeout: 60000 });
  console.log(id, await p.evaluate(([i, a, t]) => window.preview.show(i, a, t), [id, +take, +tick]));
  await p.locator("canvas").screenshot({ path: `${out}/${id}-${take}-${tick}.png` });
}));
await b.close(); await s.close();
