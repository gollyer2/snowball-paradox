import { chromium } from "playwright-core";
import { routes } from "./routes.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { preview } from "vite";
import { resolve } from "node:path";
import { mkdir, mkdtemp } from "node:fs/promises";
import { execFileSync } from "node:child_process";
const offline = process.argv.includes("--offline");
const folder = offline ? "offline" : "archive";
await mkdir(".qa/" + folder, { recursive: true });
const extracted = offline ? "" : await mkdtemp(resolve(".qa/package-"));
if (!offline)
  execFileSync("python", [
    "-m",
    "zipfile",
    "-e",
    "SNOWBALL-PARADOX.zip",
    extracted,
  ]);
const server = offline
  ? null
  : await preview({
      build: { outDir: extracted },
      preview: { host: "127.0.0.1", port: 5194 },
    });
const browser = await chromium.launch({
  channel: process.argv.includes("--edge") ? "msedge" : "chrome",
  headless: true,
});
const errors = [];
try {
  const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  tab.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  tab.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  tab.on("response", (r) => {
    if (r.status() >= 400)
      errors.push("HTTP " + r.status() + " " + r.url().slice(0, 90));
  });
  tab.on("request", (req) => {
    if (
      /^https?:/.test(req.url()) &&
      (offline || !req.url().startsWith("http://127.0.0.1:"))
    )
      errors.push("external request");
  });
  // Supply a controllable browser frame clock. No application state or levels are injected.
  await tab.addInitScript(() => {
    let pending = [],
      time,
      manual = false;
    const native = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      manual
        ? pending.push(cb)
        : native((t) => {
            time = t;
            cb(t);
          });
    window.freeze = () =>
      new Promise((r) => {
        manual = true;
        native(() =>
          native(() => {
            time ??= performance.now();
            r();
          }),
        );
      });
    window.ticks = (n) => {
      while (n > 0) {
        const jump = Math.min(n, 5);
        time += jump * 16.66669;
        n -= jump;
        const run = pending;
        pending = [];
        for (const cb of run) cb(time);
      }
    };
  });
  const url = offline
    ? pathToFileURL(resolve("SNOWBALL-PARADOX.html")).href
    : server.resolvedUrls.local[0];
  const snap = async (name) =>
    await tab.screenshot({
      path: ".qa/" + folder + "/" + name + ".jpg",
      quality: 92,
    });
  const press = (k) => tab.keyboard.press(k);
  const step = (n) => tab.evaluate((n) => window.ticks(n), n);
  const click = (id) =>
    tab.evaluate(
      (id) => document.querySelector('[data-action="' + id + '"]').click(),
      id,
    );
  const read = () => tab.locator("#ui").innerText();
  await tab.goto(url);
  await tab.waitForSelector(".title", { timeout: 14000 });
  await tab.evaluate(() => document.fonts.ready);
  await snap("menu");
  await click("select");
  await tab
    .locator(".grid img")
    .evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
  await snap("locked");
  await click("back");
  await press("Enter");
  await tab.evaluate(() => window.freeze());
  await step(10);
  await press("h");
  await press("Escape");
  await tab.keyboard.down("d");
  await step(25);
  await tab.keyboard.up("d");
  await press("Escape");
  const txt = await read();
  await step(40);
  assert.equal(await read(), txt);
  await click("settings");
  await snap("settings");
  await click("back");
  await click("resume");
  await press("r");
  await step(35);
  await press("Enter");
  await step(600);
  await step(35);
  assert.match(await read(), /1 echo/);
  await press("Backspace");
  await step(35);
  assert.match(await read(), /0 echoes/);
  for (const [i, takes] of routes.entries()) {
    const level = i + 1;
    await step(2);
    await snap("level" + level);
    for (const [j, take] of takes.entries()) {
      let held = null,
        now = 0;
      const advance = async (target) => {
        const mid = [89, 88, 78, 149, 89, 83, 87, 172, 78, 78, 199, 112][i];
        if (j === takes.length - 1 && now < mid && target >= mid) {
          await step(mid - now);
          now = mid;
          await snap("duet" + level);
        }
        await step(target - now);
        now = target;
      };
      for (const [t, dir, jump] of take) {
        await advance(t);
        if (held) await tab.keyboard.up(held);
        held = dir === 0 ? null : dir === -1 ? "a" : "d";
        if (held) await tab.keyboard.down(held);
        if (!held && t === 0) await press("Enter");
        if (jump) await press("Space");
      }
      if (j < takes.length - 1) {
        await advance(now + 25);
        await press("e");
        await step(36);
        assert.ok((await read()).includes(j + 1 + " echo"), await read());
      } else {
        await advance(355);
        if (level === routes.length) await snap("dawn");
        await step(level === routes.length ? 200 : 78);
      }
      if (held) await tab.keyboard.up(held);
    }
    await snap("solved" + level);
    console.log(
      "Level",
      level,
      (await read()).slice(0, 105).replaceAll("\n", " "),
    );
    assert.match(
      await read(),
      i === routes.length - 1 ? /kingdom wakes/ : /Time flows again/,
    );
    if (i === 0 || i === routes.length - 1) {
      await click("replay");
      await step(125);
      await snap("replay" + level);
      await step(i === routes.length - 1 ? 420 : 190);
      assert.match(
        await read(),
        i === routes.length - 1 ? /kingdom wakes/ : /Time flows again/,
      );
    }
    await press("Enter");
  }
  await tab.reload();
  await tab.waitForSelector(".title", { timeout: 14000 });
  await click("select");
  await tab
    .locator(".grid img")
    .evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
  await snap("select");
  assert.equal(await tab.locator(".grid img").count(), routes.length);
  assert.equal(
    await tab.locator(".grid button:not(:disabled)").count(),
    routes.length,
  );
  await click("back");
  await click("continue");
  assert.match(await read(), /The Final Snowfall/);
  console.log(
    "Replays, timeout, retry, undo, pause, unlocks and continue passed.",
  );
  assert.deepEqual(errors, []);
} finally {
  console.log(folder, "errors", errors.slice(0, 8));
  await browser.close();
  await server?.close();
}
