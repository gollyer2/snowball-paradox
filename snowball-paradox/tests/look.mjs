import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = process.argv[2]
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5192 } });
await server?.listen();
const browser = await chromium.launch({
  channel: process.argv[3] || "chrome",
  headless: true,
});
try {
  const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  tab.on("pageerror", (e) => console.log("ERROR", String(e)));
  tab.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 200));
  });
  await tab.goto(process.argv[2] || server.resolvedUrls.local[0]);
  const snap = async (name) => {
    await tab.waitForTimeout(250);
    await tab.screenshot({ path: ".qa/" + name + ".jpg", quality: 92 });
  };
  await tab.waitForSelector(".title", { timeout: 14000 });
  await snap("menu");
  await tab.keyboard.press("Enter");
  await snap("practice");
  if (await tab.locator(".trainer").count()) await tab.keyboard.press("Escape");
  await snap("first");
  await tab.keyboard.down("a");
  await tab.waitForTimeout(910);
  await tab.keyboard.up("a");
  await snap("plate");
  await tab.keyboard.press("e");
  await tab.waitForTimeout(580);
  await tab.keyboard.down("d");
  await tab.waitForTimeout(1330);
  await snap("duet");
  await tab.keyboard.up("d");
  await tab.keyboard.press("Escape");
  await snap("pause");
  await tab.click("[data-action=settings]");
  await snap("settings");
} finally {
  await browser.close();
  await server?.close();
}
