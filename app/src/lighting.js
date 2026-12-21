import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  SRGBColorSpace,
} from 'three'

export function lighting(scene, renderer) {
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06

  const sunlight = new DirectionalLight(0xffdfb6, 3.55)
  sunlight.position.set(-31, 42, 21)
  sunlight.target.position.set(0, 2, -9)

  // Keep the brass silhouettes distinct from the warm limestone.
  const edge = new DirectionalLight(0xc1dcff, 1.15)
  edge.position.set(22, 16, -32)
  const bounce = new HemisphereLight(0xe1f2ff, 0xbd8a70, 1.1)
  scene.add(sunlight, sunlight.target, edge, bounce)
}
