// Packs the five looks into one offline page: STYLE-PREVIEWS.html
import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
const r = await build({ root: "styles", configFile: false, logLevel: "error", build: { write: false, assetsInlineLimit: 1e9, modulePreload: false } });
const js = r.output.find((f) => f.type === "chunk").code.replaceAll("</script", "<\\/script");
const page = readFileSync("styles/index.html", "utf8").replace(/<script type="module"[^>]*><\/script>/, () => `<script type="module">${js}</script>`);
writeFileSync("STYLE-PREVIEWS.html", page);
console.log("STYLE-PREVIEWS.html", (page.length / 1e6).toFixed(1), "MB");
