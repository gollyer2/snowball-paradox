import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
await mkdir("press", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1260, height: 1000 } });
  await p.goto(pathToFileURL(resolve("SNOWBALL-PARADOX.html")).href);
  await p.waitForSelector(".title");
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({
    content: `
#stage{width:100vw;height:100vh}
#game canvas{object-fit:cover;object-position:68% 50%}
.title nav,.tag{display:none}
.title{left:1%;width:61%;top:6%;height:43%;background:none;filter:drop-shadow(0 5px 16px #041633)}
.title h1{font-size:8.5cqw;line-height:.86}
.title h1 span{font-size:9.1cqw}
.emblem img{width:6.5cqw}
#ui{background:linear-gradient(115deg,#0514317a,transparent 58%)}
`,
  });
  await p.waitForTimeout(300);
  await p.screenshot({ path: "press/Cover.jpg", quality: 96 });
} finally {
  await browser.close();
}
