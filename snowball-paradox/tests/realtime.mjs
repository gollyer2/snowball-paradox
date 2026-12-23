import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 690 } });
  const issues = [];
  p.on("pageerror", (e) => issues.push(e.message));
  // Measure the game's own mix only, before it reaches the speaker.
  await p.addInitScript(() => {
    const compressor = AudioContext.prototype.createDynamicsCompressor;
    AudioContext.prototype.createDynamicsCompressor = function () {
      const node = compressor.call(this),
        analyser = this.createAnalyser();
      analyser.fftSize = 2048;
      node.connect(analyser);
      const pcm = new Float32Array(analyser.fftSize);
      window.mix = () => {
        analyser.getFloatTimeDomainData(pcm);
        return Math.max(...pcm.map(Math.abs));
      };
      return node;
    };
    window.frameTimes = [];
    window.peaks = [];
    const inspect = (t) => {
      window.frameTimes.push(t);
      window.peaks.push(window.mix?.() || 0);
      requestAnimationFrame(inspect);
    };
    requestAnimationFrame(inspect);
  });
  await p.goto(pathToFileURL(resolve("SNOWBALL-PARADOX.html")).href);
  const press = (k) => p.keyboard.press(k);
  const snap = (name) =>
    p.screenshot({ path: ".qa/live-" + name + ".jpg", quality: 92 });
  await p.waitForSelector(".title");
  await p.click("[data-action=new]");
  const live = async () => {
    if (await p.locator(".trainer").count()) await press("Escape");
  };
  assert.match(
    await p.locator("#ui").innerText(),
    /Roll left to the blue diamond/,
  );
  await live();
  await p.evaluate(() => {
    window.frameTimes = [];
    window.peaks = [];
  });
  await p.keyboard.down("a");
  await p.waitForFunction(
    () =>
      document.querySelector(".task span").textContent.startsWith("Stay on"),
    null,
    { timeout: 3500 },
  );
  await p.keyboard.up("a");
  await p.waitForTimeout(250);
  await press("e");
  await p.waitForTimeout(490);
  await p.keyboard.down("d");
  await p.waitForFunction(
    () => parseFloat(document.getElementById("read").textContent) <= 8.75,
    null,
    { timeout: 3800 },
  );
  await press("Shift");
  await p.waitForTimeout(375);
  await press("Space");
  await p.waitForSelector(".complete", { timeout: 4400 });
  await p.keyboard.up("d");
  const sample = await p.evaluate(() => {
    const times = frameTimes
      .slice(1)
      .map((v, i) => v - frameTimes[i])
      .sort((a, b) => a - b);
    const fps = (1000 * times.length) / (frameTimes.at(-1) - frameTimes[0]);
    return {
      frames: times.length,
      meanFps: fps,
      p95ms: times[Math.floor(times.length * 0.95)],
      audioPeak: Math.max(...peaks),
    };
  });
  console.log("Clock and mix", sample);
  assert.ok(sample.audioPeak > 0.01 && sample.audioPeak < 1);
  await snap("win");
  await p.click("[data-action=next]");
  await live();
  await press("Escape");
  await p.click("[data-action=settings]");
  for (const k of ["slow", "still", "low"])
    await p.check("input[name=" + k + "]");
  await p.evaluate(() => {
    for (const r of document.querySelectorAll("input[type=range]")) {
      r.value = 0;
      r.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await p.click("[data-action=back]");
  await p.click("[data-action=resume]");
  await press("Enter");
  await p.waitForTimeout(1450);
  const time = parseFloat(await p.locator("#read").innerText());
  console.log("Slow clock after 1.45 seconds", time);
  assert.ok(time > 8.6 && time < 9.5);
  assert.equal(await p.evaluate(() => window.mix()), 0);
  await p.reload();
  await p.click("[data-action=settings]");
  for (const k of ["slow", "still", "low"])
    assert.ok(await p.isChecked("input[name=" + k + "]"));
  await p.click("[data-action=back]");
  await p.click("[data-action=continue]");
  await p.setViewportSize({ width: 800, height: 450 });
  await snap("small");
  assert.match(await p.locator("#ui").innerText(), /Two Places at Once/);
  // Play a rope puzzle on the native animation clock, including holding the
  // mouse across movement and releasing it away from the original press.
  await press("Escape");
  await p.click("[data-action=settings]");
  await p.uncheck('input[name="slow"]');
  await p.click("[data-action=back]");
  await p.click("[data-action=select]");
  await p.click("[data-action=book2]");
  await p.click("[data-action=level10]");
  await live();
  const until = (time) =>
    p.waitForFunction(
      (t) => parseFloat(document.getElementById("read").textContent) <= t,
      time,
      { timeout: 3500 },
    );
  await p.keyboard.down("d");
  await until(9.3);
  await press("Space");
  await until(8.7);
  await press("e");
  await p.keyboard.up("d");
  await p.waitForTimeout(540);
  assert.match(await p.locator("#echo").innerText(), /1 ring/);
  await p.mouse.move(400, 200);
  await p.mouse.down();
  await p.keyboard.down("d");
  await p.mouse.move(735, 245);
  await until(8.5);
  await p.mouse.up();
  await p.waitForSelector(".complete", { timeout: 4500 });
  await p.keyboard.up("d");
  console.log(
    "Real-time ring creation, mouse hold, release and landing passed.",
  );
  await p.click("[data-action=next]");
  await press("n");
  await live();
  assert.match(await p.locator("#ui").innerText(), /Under the Arch/);
  await p.keyboard.down("a");
  await press("Space");
  await until(9.2);
  await p.keyboard.up("a");
  assert.match(await p.locator(".task").innerText(), /High bell rung/);
  await press("e");
  await p.waitForTimeout(540);
  assert.match(await p.locator("#echo").innerText(), /1 echo/);
  await p.keyboard.down("d");
  await until(9.3);
  await press("Space");
  await until(8.7);
  assert.match(await p.locator("#echo").innerText(), /Pin/);
  await press("e");
  await p.keyboard.up("d");
  await p.waitForTimeout(540);
  assert.match(await p.locator("#echo").innerText(), /2 echoes.*1 ring/);
  // Click directly on the ring in the scaled playfield with all keys up.
  const field = await p.locator("#stage").boundingBox();
  await p.mouse.click(
    field.x + (field.width * 517) / 1280,
    field.y + (field.height * 164) / 720,
  );
  await p.waitForFunction(
    () => document.getElementById("echo").textContent.includes("Swinging"),
    null,
    { timeout: 2600 },
  );
  await until(7.0);
  assert.match(await p.locator(".task").innerText(), /Both bells rang/);
  await snap("arch-landing");
  await press("r");
  await p.waitForTimeout(540);
  console.log(
    "One click on the gold ring from a standstill crossed Under the Arch.",
  );
  await p.mouse.move(400, 200);
  await p.mouse.down();
  await p.keyboard.down("d");
  await p.waitForFunction(
    () => document.getElementById("echo").textContent.includes("Release mouse"),
    null,
    { timeout: 3500 },
  );
  await p.waitForTimeout(190);
  await p.mouse.up();
  await p.waitForSelector(".complete", { timeout: 4500 });
  await p.keyboard.up("d");
  console.log(
    "Under the Arch completed in real time using both recordings and the release prompt.",
  );
  assert.deepEqual(issues, []);
  console.log(
    "Real-time crossing, music and effects output, mute and settings persistence passed.",
  );
} finally {
  await browser.close();
}
