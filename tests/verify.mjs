// From the repository root: node tests/verify.mjs. No build step or packages required.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { runInNewContext, Script } from "node:vm";
const text = (path) => readFileSync(path, "utf8");
const html = text("index.html");
for (const [, file] of html.matchAll(/(?:src|href)="([^"]+)"/g))
  if (!file.startsWith("data:")) assert(existsSync(file), file);
for (const file of readdirSync("src")) new Script(text("src/" + file), { filename: file });
const names = readdirSync("assets").filter((f) => f.endsWith(".glb"));
for (let name of names) {
  const data = readFileSync("assets/" + name);
  assert.equal(data.toString("ascii", 0, 4), "glTF", name);
  assert.equal(data.readUInt32LE(8), data.length, name);
  const json = JSON.parse(data.toString("utf8", 20, 20 + data.readUInt32LE(12)));
  assert(json.skins.length && json.animations.length && json.meshes.length, name);
  const embedded = text("assets/" + name.replace(".glb", ".js")).split(/["']/);
  assert.equal(embedded[1], name.slice(0, -4));
  assert(data.equals(Buffer.from(embedded[3], "base64")), name);
}
const context = {};
runInNewContext(
  text("src/map.js") + "\nthis.data={places,secrets,inside,elevation,ponds,paths,S,border};",
  context,
);
let { places, secrets, inside, elevation, paths, S, border } = context.data;
assert(places.length >= 12 && secrets.length >= 10);
for (let [name, x, z] of places.concat(secrets)) {
  assert(inside(x, z), name);
  assert(Number.isFinite(elevation(x, z)), name);
}
const area =
  border.reduce((a, [x, z], i) => {
    let [u, v] = border[(i + 1) % border.length];
    return a + x * v - z * u;
  }, 0) * 0.5;
console.log({
  rigs: names.length,
  places: places.length,
  secrets: secrets.length,
  paths: paths.length,
  areaKm2: (area * S * S) / 1e6,
  previousKm2: (area * 1.5 ** 2) / 1e6,
});
