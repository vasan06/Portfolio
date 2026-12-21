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
writeFileSync("public/world.glb.gz", data);
