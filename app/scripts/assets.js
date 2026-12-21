import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const read = (file) =>
  readFileSync(
    new URL("../../world-assembly/revision/" + file, import.meta.url),
  );
const spec = JSON.parse(read("asset-checksums.json")).reconstructed[
  "Engineering_World.glb.gz"
];
const data = Buffer.concat(spec.parts.map(read));
if (createHash("sha256").update(data).digest("hex") !== spec.sha256)
  throw Error("Model checksum mismatch");
mkdirSync("public", { recursive: true });
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { simplifyPrimitive } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import { gunzipSync, gzipSync } from "node:zlib";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.readBinary(gunzipSync(data));
await MeshoptSimplifier.ready;
let before = 0,
  after = 0;
for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const count = prim.getIndices().getCount();
    before += count;
    // Keep letterforms and fine interaction details intact.
    if (count > 1500 && !/letter|ink|text|label/i.test(mesh.getName())) {
      simplifyPrimitive(prim, {
        simplifier: MeshoptSimplifier,
        ratio: 0.32,
        error: mesh.getName().startsWith("Static") ? 0.00045 : 0.004,
      });
    }
    after += prim.getIndices().getCount();
  }
}
console.log("Model triangles", before / 3, "→", after / 3);
writeFileSync("public/world.glb.gz", gzipSync(await io.writeBinary(doc)));
