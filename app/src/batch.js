import { Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// GLTFLoader sanitizes Blender names (including replacing spaces with "_").
// Most large surfaces have already been joined in Blender. Don't copy them.
const fixed = /^(SELECT_|SPIN_CONTROL|REDRAW_|DRAW_CONTROL|CLOUD_STAGE_|Skill_screen_LED|Physical_display_vertical_divider)/i

function eligible(mesh) {
  if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.isInstancedMesh || mesh.children.length ||
      mesh.animations.length || mesh.morphTargetInfluences || !mesh.visible) return false
  const {material,geometry} = mesh
  if (Array.isArray(material) || material.transparent || material.transmission ||
      geometry.groups.length || geometry.drawRange.count !== Infinity) return false
  // Mirrored transforms need a separate front-face convention.
  return mesh.matrix.determinant() > 0
}

function mergeChildren(parent, protectedNodes, names) {
  const groups = new Map()
  for (const child of parent.children) {
    if (protectedNodes.has(child) || !names.test(child.name) || !eligible(child)) continue
    const {material,geometry,castShadow,receiveShadow,renderOrder,layers} = child
    const key = [material.uuid, castShadow, receiveShadow, renderOrder, layers.mask,
      !!geometry.index, ...Object.keys(geometry.attributes).sort()].join(':')
    if (!groups.has(key)) groups.set(key,[])
    groups.get(key).push(child)
  }

  let saved = 0
  for (const group of groups.values()) {
    if (group.length < 2) continue
    // Source geometry may be shared by other GLB instances.
    const geometry = mergeGeometries(group.map(mesh =>
      mesh.geometry.clone().applyMatrix4(mesh.matrix)))
    if (!geometry) continue
    const first = group[0]
    const joined = new Mesh(geometry,first.material)
    joined.name = 'Batch ' + first.material.name
    joined.castShadow = first.castShadow
    joined.receiveShadow = first.receiveShadow
    joined.renderOrder = first.renderOrder
    joined.layers.mask = first.layers.mask
    parent.remove(...group)
    parent.add(joined)
    saved += group.length - 1
  }
  return saved
}

// Only direct leaf children qualify. Nested transforms stay intact.
export function batch(model, protectedNodes = new Set()) {
  model.updateMatrixWorld(true)
  return mergeChildren(model, protectedNodes, fixed)
}
