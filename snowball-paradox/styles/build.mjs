// Packs the game into one offline page, SNOWBALL-PARADOX.html, and the zip that itch.io takes.
import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const r = await build({ configFile: false, publicDir: false, logLevel: "error", build: { write: false, assetsInlineLimit: 1e9, modulePreload: false } });
const js = r.output.find((f) => f.type === "chunk").code.replaceAll("</script", "<\\/script");
const page = readFileSync("index.html", "utf8").replace(/<script type="module"[^>]*><\/script>/, () => `<script type="module">${js}</script>`);
writeFileSync("SNOWBALL-PARADOX.html", page);
execFileSync("python", ["-c", "import zipfile;z=zipfile.ZipFile('SNOWBALL-PARADOX.zip','w',zipfile.ZIP_DEFLATED);z.write('SNOWBALL-PARADOX.html','index.html');z.close()"]);
console.log("SNOWBALL-PARADOX.html", (page.length / 1e6).toFixed(1), "MB");
