import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PMREMGenerator,
  SRGBColorSpace,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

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

  // One fixed light projection for every stop on the rail. The camera
  // never moves this frustum, so avoid redrawing the city every frame.
  const compact = window.matchMedia('(max-width: 800px), (pointer: coarse)').matches
  const size = Math.min(compact ? 1024 : 2048, renderer.capabilities.maxTextureSize)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(size, size)
  Object.assign(sunlight.shadow.camera, {
    left: -34, right: 34, bottom: -31, top: 31, near: 1, far: 120,
  })
  sunlight.shadow.camera.updateProjectionMatrix()
  sunlight.shadow.bias = -0.00009
  sunlight.shadow.normalBias = compact ? 0.04 : 0.022
  sunlight.shadow.radius = 1.6
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  // Prefilter softbox highlights once. Keep this independent of the sky
  // so the tube reflections remain legible even against a dark horizon.
  const studio = new RoomEnvironment()
  const generator = new PMREMGenerator(renderer)
  const reflection = generator.fromScene(studio, 0.035, 0.1, 100, { size: 128 })
  scene.environment = reflection.texture
  scene.environmentIntensity = 0.92
  studio.dispose()
  generator.dispose()
}
