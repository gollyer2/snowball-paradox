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
  const live = async () => {
    if (await tab.locator(".trainer").count()) await press("Escape");
  };
  await tab.goto(url);
  await tab.waitForSelector(".title", { timeout: 14000 });
  await tab.evaluate(() => document.fonts.ready);
  await snap("menu");
  await click("basics");
  const basics = await tab.locator(".stack").boundingBox();
  assert.ok(basics.y >= 0 && basics.y + basics.height <= 721);
  await snap("basics");
  await press("Escape");
  await click("select");
  await tab
    .locator(".grid img")
    .evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
  await snap("fresh");
  for (let i = 0; i <= 6; i++) {
    await click("book" + i);
    const playable = tab.locator(".grid button:not(:disabled)");
    assert.equal(await playable.count(), i === 6 ? 2 : 5);
    assert.equal(
      await playable.first().getAttribute("data-action"),
      "level" + i * 5,
    );
  }
  await click("book4");
  await click("level23");
  assert.equal(await tab.locator(".trainer").count(), 1);
  assert.match(await read(), /Mirror Ridge/);
  await press("n");
  assert.match(await read(), /The Twin Peaks/);
  await live();
  await press("Escape");
  await snap("skip-pause");
  const pause = await tab.locator(".stack").boundingBox();
  assert.ok(pause.y >= 0 && pause.y + pause.height <= 721);
  await tab.getByRole("button", { name: "Skip Level" }).click();
  assert.match(await read(), /The Three Bells/);
  await tab.reload();
  await tab.waitForSelector(".title", { timeout: 14000 });
  await click("continue");
  assert.match(await read(), /The Three Bells/);
  await live();
  await press("Escape");
  await click("select");
  assert.match(await read(), /0\s*\/\s*30/);
  await click("level29");
  await press("n");
  assert.match(await read(), /The Sky Harbor/);
  await live();
  await tab.locator('.controls [data-action="skipLevel"]').click();
  assert.match(await read(), /The Paradox Garden/);
  await press("n");
  assert.equal(await tab.locator(".grid button").count(), 2);
  assert.deepEqual(await tab.locator(".grid button i").allTextContents(), [
    "",
    "",
  ]);
  await click("book0");
  await click("level0");
  await tab.evaluate(() => window.freeze());
  await step(10);
  if (!(await tab.locator(".trainer").count())) await press("t");
  await step(10);
  await snap("practice-start");
  await tab.mouse.click(600, 380);
  await step(110);
  assert.match(await read(), /Try A for this step/);
  for (const k of ["a", "e", "d", "Shift", "Space"]) {
    await press(k);
    await step(180);
    await snap("lesson-" + k);
  }
  assert.match(await read(), /You reached the clock/);
  await press("Enter");
  await step(6);
  assert.match(await read(), /0 echoes/);
  const fixedControls = await tab.locator(".controls").innerText();
  await press("x");
  await press("q");
  await step(3);
  assert.match(await read(), /ice ceiling/);
  await tab.mouse.click(645, 355);
  await step(10);
  assert.match(await read(), /no halos/);
  assert.equal(await tab.locator("#read").innerText(), "10.0 s");
  await tab.locator('.corner [data-action="hint"]').click();
  await press("Escape");
  await step(8);
  assert.equal(await tab.locator("#read").innerText(), "10.0 s");
  await press("Shift");
  await step(12);
  assert.equal(await tab.locator("#read").innerText(), "9.8 s");
  await press("r");
  await step(35);
  await press("h");
  await press("Escape");
  await tab.keyboard.down("d");
  await step(25);
  await tab.keyboard.up("d");
  const inProgress = await tab.locator("#read").innerText();
  await press("t");
  await step(120);
  await press("a");
  await step(140);
  await press("Escape");
  await step(10);
  assert.equal(await tab.locator("#read").innerText(), inProgress);
  await press("h");
  await click("demo");
  await step(52);
  await snap("walk");
  await press("Space");
  await step(2);
  assert.match(await read(), /Resume/);
  await press("Space");
  await step(750);
  assert.match(await read(), /Solution complete/);
  await press("Escape");
  await step(20);
  assert.equal(await tab.locator("#read").innerText(), inProgress);
  await press("Escape");
  await click("select");
  assert.match(await read(), /0\s*\/\s*30/);
  await click("back");
  await click("resume");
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
  // Fall into the empty gap and recover the same live attempt.
  await tab.keyboard.down("d");
  await step(122);
  await tab.keyboard.up("d");
  assert.match(await read(), /rewind the fall/i);
  await tab.keyboard.down("z");
  await step(11);
  await tab.keyboard.up("z");
  await step(2);
  assert.match(await read(), /Time paused/);
  const pausedTime = await tab.locator("#read").innerText();
  assert.ok(parseFloat(pausedTime) < 10);
  await step(20);
  assert.equal(await tab.locator("#read").innerText(), pausedTime);
  await press("r");
  await step(35);
  // Reproduce a click directly on the ring while waiting at the start.
  // Start with the ring, then record the high bell. No movement key is
  // held during either the mouse tap or the keyboard-only swing.
  await press("Escape");
  await click("select");
  await click("book2");
  await click("level12");
  assert.equal(await tab.locator(".trainer").count(), 1);
  for (const k of ["Space", "e", "d", "Space", "e"]) {
    await press(k);
    await step(140);
  }
  await snap("practice-ring");
  await tab.mouse.click(517, 164);
  await step(350);
  assert.match(await read(), /You reached the clock/);
  await press("Enter");
  await step(6);
  await tab.mouse.click(517, 164);
  await step(20);
  assert.equal(await tab.locator("#read").innerText(), "10.0 s");
  assert.match(await read(), /Dotted halos/);
  await snap("arch-no-ring");
  await tab.keyboard.down("d");
  await step(44);
  await press("Space");
  await step(38);
  await press("e");
  await tab.keyboard.up("d");
  await step(38);
  assert.match(await read(), /Ring ready.*Jump left/);
  await tab.keyboard.down("a");
  await press("Space");
  await step(48);
  await press("e");
  await tab.keyboard.up("a");
  await step(38);
  assert.match(await read(), /2 echoes.*1 ring/);
  assert.match(await read(), /Click to swing/);
  await snap("arch-ready");
  await tab.mouse.click(517, 164);
  await step(18);
  assert.match(await read(), /Catching ring/);
  await step(51);
  assert.match(await read(), /Swinging automatically/);
  await snap("arch-tap");
  await step(112);
  assert.match(await read(), /Both bells rang/);
  await press("r");
  await step(35);
  await tab.keyboard.down("d");
  await step(50);
  await tab.keyboard.up("d");
  await step(13);
  await press("w");
  await step(30);
  assert.match(await read(), /Swinging automatically/);
  await step(115);
  assert.match(await read(), /Both bells rang/);
  await tab.keyboard.down("d");
  await step(165);
  await tab.keyboard.up("d");
  assert.match(await read(), /Time flows again/);
  await click("select");
  await click("book0");
  await click("level0");
  await step(10);
  for (const [i, takes] of routes.entries()) {
    const level = i + 1;
    if (level > 30) {
      await click("select");
      await click("book6");
      await click("level" + i);
    }
    if (await tab.locator(".trainer").count()) {
      await step(2);
      await snap("practice-level" + level);
      await live();
    }
    if ([6, 11, 16, 21, 26, 32].includes(level)) {
      await press("t");
      await step(10);
      await snap("teach" + level);
      await press("Escape");
      await step(4);
    }
    await step(2);
    await snap("level" + level);
    const controls = tab.locator(".controls");
    assert.equal(await controls.innerText(), fixedControls);
    assert.ok(
      await controls.evaluate((el) => el.scrollWidth <= el.clientWidth),
      level + " controls overflow",
    );
    {
      await press("h");
      const sheet = await tab.locator(".stack").boundingBox();
      assert.ok(sheet.y >= 0 && sheet.y + sheet.height <= 721);
      assert.equal(await tab.locator(".plan li").count(), takes.length);
      if (level === 13 || level === 30) await snap("hint" + level);
      await press("Escape");
    }
    if (level === 6) {
      await press("i");
      await step(8);
      assert.notEqual(await tab.locator("#read").innerText(), "10.0 s");
      await press("r");
      await step(35);
      await press("Enter");
      await step(638);
      assert.match(await read(), /1 echo/);
      await press("Backspace");
      await step(35);
    }
    if (level === 11 || level === 13) {
      await tab.locator('.corner [data-action="hint"]').click();
      await press("Escape");
      await step(6);
      assert.equal(await tab.locator("#read").innerText(), "10.0 s");
      await press("h");
      await click("demo");
      await step(level === 11 ? 262 : 750);
      await snap(level === 11 ? "rope-demo" : "arch-demo");
      await step(800);
      assert.match(await read(), /Solution complete/);
      await click("return");
      await step(4);
      assert.match(await read(), /0 echoes/);
    }
    for (const [j, take] of takes.entries()) {
      let power = null,
        held = null,
        now = 0;
      const advance = async (target) => {
        const mid = [
          79, 88, 78, 149, 190, 56, 141, 98, 182, 170, 76, 89, 73, 101, 102, 54,
          84, 99, 111, 63, 179, 93, 181, 249, 166, 46, 242, 202, 261, 144, 83,
          78,
        ][i];
        if (j === takes.length - 1 && now < mid && target >= mid) {
          await step(mid - now);
          now = mid;
          await snap("duet" + level);
        }
        await step(target - now);
        now = target;
      };
      for (const [t, dir, jump, action] of take) {
        await advance(t);
        if (held) await tab.keyboard.up(held);
        if (power === "mouse") await tab.mouse.up();
        else if (power) await tab.keyboard.up(power);
        if (action === "record") {
          held = null;
          power = null;
          break;
        }
        power =
          { flip: "q", swing: "mouse", build: "f", twin: "s", vault: "v" }[
            action
          ] ?? null;
        if (power === "mouse") {
          await tab.mouse.move(655, 366);
          await tab.mouse.down();
        } else if (power) await tab.keyboard.down(power);
        held = dir === 0 ? null : dir === -1 ? "a" : "d";
        if (held) await tab.keyboard.down(held);
        if (!held && t === 0) await press("Enter");
        if (action === "dash")
          await press(level % 2 === 0 ? "ShiftRight" : "ShiftLeft");
        if (jump) await press("Space");
      }
      if (j < takes.length - 1) {
        if (take.at(-1)[3] !== "record") await advance(now + 25);
        await press("e");
        await step(36);
        if (j === takes.length - 2) await snap("plan" + level);
        assert.ok((await read()).includes(j + 1 + " echo"), await read());
      } else {
        await advance(355);
        if (level === 30) await snap("dawn");
        await step(level === 30 ? 200 : 78);
      }
      if (held) await tab.keyboard.up(held);
      if (power === "mouse") await tab.mouse.up();
      else if (power) await tab.keyboard.up(power);
    }
    await snap("solved" + level);
    console.log(
      "Level",
      level,
      (await read()).slice(0, 105).replaceAll("\n", " "),
    );
    assert.match(
      await read(),
      level === 30 ? /kingdom wakes/ : /Time flows again/,
    );
    if ([1, 6, 14, 18, 23, 30].includes(level)) {
      await click("replay");
      await step(125);
      await snap("replay" + level);
      await step(level === 30 ? 475 : 320);
      assert.match(
        await read(),
        level === 30 ? /kingdom wakes/ : /Time flows again/,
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
  for (let j = 0; j <= 6; j++) {
    await click("book" + j);
    await tab
      .locator(".grid img")
      .evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
    await snap("chapter" + (j + 1));
    assert.equal(await tab.locator(".grid img").count(), j === 6 ? 2 : 5);
    assert.equal(
      await tab.locator(".grid button:not(:disabled)").count(),
      j === 6 ? 2 : 5,
    );
    assert.equal(
      await tab
        .locator(".grid button i")
        .allTextContents()
        .then((a) => a.every((x) => x === "✓")),
      true,
    );
  }
  await click("back");
  await click("continue");
  assert.match(await read(), /The Final Snowfall/);
  console.log(
    "Replays, timeout, retry, undo, pause, level selection, skipping and continue passed.",
  );
  assert.deepEqual(errors, []);
} finally {
  console.log(folder, "errors", errors.slice(0, 8));
  await browser.close();
  await server?.close();
}
