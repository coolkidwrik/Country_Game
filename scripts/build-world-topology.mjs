// Converts the Natural Earth 1:110m admin-0 GeoJSON into a compact TopoJSON file for the globe.
//
//   npm run build:world
//
// - Keeps only the properties the globe needs (id + name).
// - Normalises Natural Earth's ADM0_A3 codes to ISO 3166-1 alpha-3 where they differ, so every
//   part of the app (globe, quiz data, flags later) speaks the same ids.
// - Quantisation shrinks the file a lot with no visible change at globe scale.
import { readFile, writeFile } from "node:fs/promises";
import { topology } from "topojson-server";

const SOURCE = new URL("./world.source.geo.json", import.meta.url);
const OUTPUT = new URL("../components/globe/data/world.topo.json", import.meta.url);

/** Natural Earth ADM0_A3 → ISO alpha-3 (or a widely used user-assigned code). */
const ID_OVERRIDES = {
  SDS: "SSD", // South Sudan
  PSX: "PSE", // Palestine
  SAH: "ESH", // Western Sahara
  KOS: "XKX", // Kosovo (user-assigned code used by the EU, IMF, etc.)
};

const source = JSON.parse(await readFile(SOURCE, "utf8"));

const features = source.features.map((feature, index) => {
  const raw = feature.properties.ADM0_A3;
  const base = raw && raw !== "-99" ? raw : `${feature.properties.ISO_A3}-${index}`;
  return {
    type: "Feature",
    id: ID_OVERRIDES[base] ?? base,
    properties: { name: feature.properties.ADMIN },
    geometry: feature.geometry,
  };
});

const ids = features.map((f) => f.id);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicates.length) throw new Error(`Duplicate country ids: ${duplicates.join(", ")}`);

const topo = topology({ countries: { type: "FeatureCollection", features } }, 1e5);
const json = JSON.stringify(topo);
await writeFile(OUTPUT, json);

const before = (await readFile(SOURCE)).byteLength;
console.log(
  `world.topo.json: ${features.length} countries, ${(json.length / 1024).toFixed(0)} KB ` +
    `(source GeoJSON ${(before / 1024).toFixed(0)} KB)`,
);
