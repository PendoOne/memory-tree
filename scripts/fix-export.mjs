// Next's static export with a relative assetPrefix writes font urls as
// `_next/static/media/...` inside CSS, which then resolve against the CSS file.
// Rewrite them to a correct path relative to `_next/static/css/`.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "out", "_next", "static", "css");
for (const name of readdirSync(dir)) {
  if (!name.endsWith(".css")) continue;
  const file = join(dir, name);
  const css = readFileSync(file, "utf8");
  const fixed = css.replace(/url\(_next\/static\/media\//g, "url(../media/");
  if (fixed !== css) writeFileSync(file, fixed);
}

// Make every runtime chunk discoverable by static hosts that only crawl HTML/CSS,
// and keep the favicon relative so the export also works under a sub-path.
import { existsSync } from "node:fs";
const outDir = join(process.cwd(), "out");
const chunkDir = join(outDir, "_next", "static", "chunks");
const chunks = [];
const walk = (d, rel = "") => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) walk(join(d, e.name), `${rel}${e.name}/`);
    else if (e.name.endsWith(".js")) chunks.push(`./_next/static/chunks/${rel}${e.name}`);
  }
};
walk(chunkDir);
for (const page of ["index.html", "404.html"]) {
  const file = join(outDir, page);
  if (!existsSync(file)) continue;
  let html = readFileSync(file, "utf8");
  html = html.replace(/href="\/icon\.svg/g, 'href="./icon.svg');
  const links = chunks.map((c) => `<link rel="preload" as="script" href="${c}"/>`).join("");
  html = html.replace("</head>", `${links}</head>`);
  writeFileSync(file, html);
}
