import {
  ACESFilmicToneMapping,
  Color,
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
  renderer.toneMappingExposure = 0.82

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
  scene.environmentIntensity = 0.66
  studio.dispose()
  generator.dispose()

  const daylight = sunlight.color.clone()
  const moonlight = new Color(0x9aafff)
  const skylight = bounce.color.clone()
  const twilight = new Color(0x8787ef)
  const coolEdge = edge.color.clone()
  const sunset = new Color(0xff955c)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let lastTime
  let dusk = 0

  function tick(elapsedSeconds, night) {
    const target = night ? 1 : 0
    const dt = Math.max(0, elapsedSeconds - (lastTime ?? elapsedSeconds))
    const initial = lastTime === undefined
    lastTime = elapsedSeconds
    if (target === dusk) return
    dusk += (target - dusk) * (1 - Math.exp(-2.5 * dt))
    if (initial || reduced.matches || Math.abs(target - dusk) < 0.001) dusk = target
    sunlight.color.lerpColors(daylight, moonlight, dusk)
    sunlight.intensity = 3.55 - 2.55 * dusk
    bounce.color.lerpColors(skylight, twilight, dusk)
    bounce.intensity = 1.1 - 0.58 * dusk
    edge.color.lerpColors(coolEdge, sunset, dusk)
    scene.environmentIntensity = 0.66 - 0.42 * dusk
  }

  tick.dispose = () => {
    scene.remove(sunlight, sunlight.target, edge, bounce)
    sunlight.shadow.dispose()
    if (scene.environment === reflection.texture) scene.environment = null
    reflection.dispose()
  }
  return tick
}
