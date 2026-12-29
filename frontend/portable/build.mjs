// Run from frontend/ with node portable/build.mjs. Build the existing editor as a single local HTML file.
import { build } from "vite";
import { resolve } from "node:path";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const out = resolve(process.argv[2] || "dist-portable");
const data = {};
for (const file of [
  "olive.webp",
  "jasmine.webp",
  "butterfly.webp",
  "fern.webp",
  "garden.webp",
  "manor.webp",
  "desk.webp",
  "clock.webp",
  "letter.webp",
  "flower.webp",
  "ivory.webp",
  "pawiwahan.webp",
  "aurora.webp",
  "aurora-film.webp",
  "aurora-camp.webp",
  "telaga.svg",
  "savana.svg",
  "taman.mp3",
]) {
  const path = file.endsWith(".mp3") ? "/" + file : "/covers/" + file;
  const mime = file.endsWith(".svg")
    ? "image/svg+xml"
    : file.endsWith(".webp")
      ? "image/webp"
      : "audio/mpeg";
  data[path] =
    "data:" +
    mime +
    ";base64," +
    readFileSync("public" + path).toString("base64");
}
const result = await build({
  mode: "portable",
  publicDir: false,
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: Infinity,
    modulePreload: false,
    rolldownOptions: {
      input: resolve("portable/main.tsx"),
      output: { codeSplitting: false, format: "es" },
    },
  },
});
const files = (Array.isArray(result) ? result : [result]).flatMap(
  (r) => r.output,
);
const scripts = files.filter((f) => f.type === "chunk");
if (
  scripts.length !== 1 ||
  scripts[0].imports.length ||
  scripts[0].dynamicImports.some((path) => path !== scripts[0].fileName)
)
  throw Error("Unexpected external chunks in portable editor");
const style = files
  .filter((f) => f.fileName.endsWith(".css"))
  .map((f) => f.source)
  .join("\n");
if (!style || style.includes("url(/assets/"))
  throw Error("Missing embedded CSS or fonts");
const code = scripts[0].code.replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; media-src data: blob:; font-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'self' about:; base-uri 'none'; form-action 'none'">
<title>RyneInvite · Cinematic Studio v6</title>
<style>${style}</style></head><body><div id="root"></div>
<script>globalThis.ryneLocalAssets=${JSON.stringify(data)};</script>
<script type="module">${code}</script></body></html>`;
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, "RyneInvite-Cinematic-Studio-v6.html"), html);
