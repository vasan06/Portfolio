import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, Mesh, BoxGeometry, MeshStandardMaterial, Box3 } from "three";
import { batch } from "../src/batch.js";

function fixture(prefix) {
  const group = new Group();
  group.position.set(7, 2, -4);
  group.rotation.y = Math.PI / 4;
  const material = new MeshStandardMaterial();
  const geometry = new BoxGeometry();
  geometry.clearGroups();
  for (let i = 0; i < 4; i++) {
    const mesh = new Mesh(geometry, material);
    mesh.name = prefix + i;
    mesh.position.x = 2 * i;
    group.add(mesh);
  }
  return group;
}

test("resting controls keep their bounds, pick targets and shared source vertices", () => {
  const model = fixture("SELECT_");
  const [pick, unknown] = model.children;
  unknown.name = "Hopper_ball";
  const before = new Box3().setFromObject(model, true);
  assert.equal(batch(model, new Set([pick])), 1);
  assert.equal(pick.parent, model);
  assert.equal(unknown.parent, model);
  const after = new Box3().setFromObject(model, true);
  assert.ok(before.min.distanceTo(after.min) < 1e-6);
  assert.ok(before.max.distanceTo(after.max) < 1e-6);
  assert.equal(pick.geometry.attributes.position.count, 24);
});

test("a rotating rig preserves its independent jaw and translucent surfaces", () => {
  const pivot = fixture("ARM_WRIST_");
  const [jaw, glass] = pivot.children;
  glass.material = glass.material.clone();
  glass.material.transparent = true;
  assert.equal(batch(new Group(), new Set([jaw]), [pivot]), 1);
  assert.equal(jaw.parent, pivot);
  assert.equal(glass.parent, pivot);
  assert.equal(pivot.children[2].geometry.index.count, 72);
});
