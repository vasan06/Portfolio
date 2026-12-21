import {
  BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
} from 'three'

// Silhouette from skirt to crown. Slightly scalloped seams separate the fabric gores.
function envelope() {
  const profile = [
    [0.34, -2.3], [0.39, -2.08], [0.52, -1.91], [1.15, -1.15],
    [1.52, -0.57], [1.72, -0.04], [1.76, 0.4], [1.69, 0.84],
    [1.5, 1.22], [1.22, 1.51], [0.87, 1.72], [0.45, 1.84], [0, 1.88],
  ]
  const positions = [], colors = [], indices = []
  const red = new Color('#dc3426'), cream = new Color('#fff3cf')
  const panels = 16, subdivisions = 6
  for (let panel = 0; panel < panels; panel++) {
    for (let j = 0; j <= subdivisions; j++) {
      const t = j / subdivisions
      const angle = (panel + t) * Math.PI * 2 / panels
      profile.forEach(([radius, y], row) => {
        const r = radius * (1 + 0.047 * Math.sin(Math.PI * t))
        positions.push(r * Math.cos(angle), y, r * Math.sin(angle))
        const color = panel % 2 && row > 1 && row < 11 ? cream : red
        colors.push(color.r, color.g, color.b)
        if (row && j) {
          const i = positions.length / 3 - 1, prev = i - profile.length
          indices.push(prev - 1, prev, i, prev - 1, i, i - 1)
        }
      })
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true }))
}

export function play(scene) {
  const balloon = new Group()
  balloon.name = 'Alpine balloon'
  balloon.add(envelope())
  scene.add(balloon)
  function tick(seconds, reduced) {
    const t = reduced ? 0 : seconds
    balloon.position.set(25 + 1.4 * Math.sin(t * 0.13), 12 + 0.6 * Math.sin(t * 0.43), -6)
    balloon.rotation.set(0.04 * Math.cos(t * 0.45), t * 0.041, 0.065 * Math.sin(t * 0.39))
  }
  tick(0, true)
  return tick
}
