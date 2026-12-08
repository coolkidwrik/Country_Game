// Copies the flags the quiz needs from the flag-icons package into public/flags.
//
//   npm run build:flags
//
// Files are named by a hash of their contents rather than by country code, for two reasons:
// - The file name doesn't give the answer away (hovering or inspecting shows "/flags/3fa9….svg",
//   not "/flags/ken.svg").
// - Content-hashed files never change, so they can be cached forever (see next.config.ts).
//
// The id → URL map is written to data/flags.generated.json. Commit both outputs; rerun this
// script only when data/iso2.json or the flag-icons version changes.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const root = new URL("..", import.meta.url);
const require = createRequire(import.meta.url);
const flagsDir = path.join(
  path.dirname(require.resolve("flag-icons/package.json")),
  "flags",
  "4x3",
);
const outDir = new URL("public/flags/", root);
const mapFile = new URL("data/flags.generated.json", root);

const iso2 = JSON.parse(await readFile(new URL("data/iso2.json", root), "utf8"));

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const urls = {};
let bytes = 0;
for (const [id, code] of Object.entries(iso2)) {
  const svg = await readFile(path.join(flagsDir, `${code}.svg`));
  const hash = createHash("sha256").update(svg).digest("hex").slice(0, 12);
  await writeFile(new URL(`${hash}.svg`, outDir), svg);
  urls[id] = `/flags/${hash}.svg`;
  bytes += svg.byteLength;
}

await writeFile(mapFile, `${JSON.stringify(urls, null, 2)}\n`);
const files = (await readdir(outDir)).length;
console.log(
  `${files} flag files for ${Object.keys(urls).length} countries, ${(bytes / 1024).toFixed(0)} KB`,
);
