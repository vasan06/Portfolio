import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const dist = new URL("../dist/", import.meta.url);
const html = await readFile(new URL("index.html", dist), "utf8");
const assets = [
  ...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi),
]
  .map(([, path]) => new URL(path, "https://portfolio.invalid/"))
  .filter((url) => url.origin === "https://portfolio.invalid");

assert(
  assets.some((url) => /\.m?js$/.test(url.pathname)),
  "Missing JavaScript entry",
);
for (const url of assets) {
  const file = await stat(new URL(url.pathname.slice(1), dist));
  assert(file.isFile() && file.size > 0, `Empty asset ${url.pathname}`);
}

// The optimized mesh must preserve every named rig and selectable object.
const root = new URL("../../world-assembly/revision/", import.meta.url);
const spec = JSON.parse(await readFile(new URL("asset-checksums.json", root)))
  .reconstructed["Engineering_World.glb.gz"];
const source = Buffer.concat(
  await Promise.all(spec.parts.map((p) => readFile(new URL(p, root)))),
);
assert.equal(createHash("sha256").update(source).digest("hex"), spec.sha256);
function parse(data) {
  const glb = gunzipSync(data, { maxOutputLength: 32_000_000 });
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  assert.equal(glb.readUInt32LE(8), glb.length);
  return JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
}
const model = parse(await readFile(new URL("world.glb.gz", dist)));
const names = (m) => m.nodes.map((n) => n.name).sort();
assert.deepEqual(names(model), names(parse(source)));
const triangles = model.meshes
  .flatMap((m) => m.primitives)
  .reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
assert(triangles > 400000 && triangles < 600000);
console.log("Verified entry assets, rig names and triangle budget", triangles);
