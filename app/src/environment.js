import * as THREE from 'three'
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

// Camera-relative dome stays behind the model even at maximum orbit distance.
function skyDome() {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: { value: new THREE.Color() },
        zenith: { value: new THREE.Color() },
      },
      vertexShader: `
        varying vec3 ray;
        void main() {
          ray = position;
          vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.);
          gl_Position = clip.xyww;
        }
      `,
      fragmentShader: `
        uniform vec3 horizon, zenith;
        varying vec3 ray;
        void main() {
          float elevation = max(normalize(ray).y, 0.);
          gl_FragColor = vec4(mix(horizon, zenith, smoothstep(.01, .64, elevation)), 1.);
          #include <colorspace_fragment>
        }
      `,
    }),
  )
  dome.frustumCulled = false
  dome.name = 'Alpine sky'
  return dome
}

export function environment(scene) {
  const sky = skyDome()
  scene.add(sky)
  landscape(scene)
  const { horizon, zenith } = sky.material.uniforms
  const peach = new THREE.Color(0xffe5cb)
  const blue = new THREE.Color(0x77bfea)
  const lavender = new THREE.Color(0x8288c4)
  const indigo = new THREE.Color(0x171d49)
  // Leave the entire table clear through most of the tour.
  scene.fog = new THREE.Fog(peach, 76, 152)
  let previous = 0
  let dusk = 0
  function tick(seconds, night = false) {
    dusk = THREE.MathUtils.damp(dusk, night ? 1 : 0, 2.5, Math.max(0, seconds - previous))
    previous = seconds
    horizon.value.copy(peach).lerp(lavender, dusk)
    zenith.value.copy(blue).lerp(indigo, dusk)
    scene.fog.color.copy(horizon.value)
  }
  tick(0)
  return tick
}

// Rounded rectangle following the brass border of the Blender plaza. Keep
// the inner skirt below the paving and all slopes outside the exhibits.
function landscape(scene) {
  const segments = 96
  const positions = []
  const colors = []
  const indices = []
  const point = new THREE.Vector3()
  const color = new THREE.Color()
  const rows = [
    // offset, mean height, relief, albedo
    [0, -0.6, 0, 0x578274],
    [3, 0.9, 0.6, 0x91ad77],
    [7, 2.3, 1.6, 0x97ba84],
    [12, 1.8, 1.4, 0x72a288],
    [18, 5, 3, 0x5c917e],
    [24, 4, 3, 0x557c79],
    [34, 10, 7, 0x699298],
    [41, 6, 4, 0x547789],
    [54, 15, 10, 0x7c96a7],
    [62, 23, 12, 0xbdced2],
    [78, 2, 2, 0x88a8bf],
  ]
  rows.forEach(([offset, height, relief, albedo], row) => {
    for (let i = 0; i < segments; i++) {
      const a = i * 2 * Math.PI / segments
      const x = Math.cos(a)
      const z = Math.sin(a)
      const r = (x ** 8 + z ** 8) ** (-1 / 8)
      const hills = 0.51 * Math.sin(7 * a + row * 0.85)
        + 0.33 * Math.sin(13 * a - row)
        + 0.16 * Math.cos(31 * a + row * 2)
      point.set(1 + x * r * (28 + offset), height + relief * hills,
        -9 + z * r * (23 + offset))
      positions.push(point.x, point.y, point.z)
      color.setHex(albedo).multiplyScalar(1 + 0.17 * hills)
      colors.push(color.r, color.g, color.b)
      if (row === 0) continue
      const inner = (row - 1) * segments
      const p = inner + i
      const q = inner + (i + 1) % segments
      indices.push(p, q, p + segments, q, q + segments, p + segments)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  const terrain = new THREE.Mesh(geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true }))
  terrain.name = 'Foothills'
  scene.add(terrain)
  plantForest(scene, geometry.attributes.position, segments)
}

// Tiered crowns share one geometry, including the bark. Plant on the actual
// terrain triangles instead of estimating height from the ridge profile.
function plantForest(scene, positions, segments) {
  function tier(top, base, height, y, tint) {
    const layer = new THREE.CylinderGeometry(top, base, height, 7)
    layer.translate(0, y, 0)
    const rgb = new THREE.Color(tint)
    const colors = new Float32Array(layer.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    layer.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return layer
  }
  const pine = mergeGeometries([
    tier(0.036, 0.056, 0.52, 0.16, 0x805e4c),
    tier(0.03, 0.26, 0.48, 0.46, 0x246360),
    tier(0.02, 0.21, 0.42, 0.64, 0x397c6d),
    tier(0, 0.15, 0.36, 0.82, 0x64a381),
  ])
  const forest = new THREE.InstancedMesh(pine,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true }), 380)
  forest.name = 'Mountain pines'
  // Keep placement repeatable without changing Three's global random seed.
  let seed = 125
  const sample = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const tree = new THREE.Object3D()
  const triangle = new THREE.Triangle()
  const tint = new THREE.Color()
  for (let i = 0; i < forest.count; i++) {
    const row = 1 + Math.floor(sample() * 5)
    const column = Math.floor(sample() * segments)
    const a = row * segments + column
    const b = row * segments + (column + 1) % segments
    triangle.a.fromBufferAttribute(positions, a)
    triangle.b.fromBufferAttribute(positions, b)
    triangle.c.fromBufferAttribute(positions, a + segments)
    const u = sample()
    const v = sample() * (1 - u)
    tree.position.copy(triangle.a).multiplyScalar(1 - u - v)
      .addScaledVector(triangle.b, u).addScaledVector(triangle.c, v)
    tree.rotation.y = sample() * Math.PI
    tree.scale.setScalar((0.5 + sample()) * (1.7 + row * 0.5))
    tree.updateMatrix()
    forest.setMatrixAt(i, tree.matrix)
    forest.setColorAt(i, tint.setScalar(0.7 + sample() * 0.55))
  }
  scene.add(forest)
}
