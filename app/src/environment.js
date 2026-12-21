import * as THREE from 'three'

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
}
