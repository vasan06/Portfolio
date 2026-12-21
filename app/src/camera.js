import { MathUtils, Vector3 } from 'three'

// Keep the hopper below the skyline, with space above the near corner for type.
// Interpolating the shot also handles square tablets and resizable windows.
function overview(aspect, sorterTarget) {
  const wide = MathUtils.smoothstep(aspect, 0.65, 1.65)
  const target = sorterTarget.clone().add(
    new Vector3(-0.6, 6.1, -0.5).lerp(new Vector3(-6, 5.25, -2.5), wide)
  )
  const offset = new Vector3(-7, 12, 30).lerp(new Vector3(-19, 14, 39), wide)
  return { pos: target.clone().add(offset), target, fov: 48 - 6 * wide }
}

export function compose(s, aspect, sorterTarget) {
  if (s.id === 'opening') return overview(aspect, sorterTarget)
  const target = s.target.clone()
  const offset = s.offset.clone()
  offset.multiplyScalar(MathUtils.clamp(1.18 / aspect, 1, 1.75))
  return { pos: target.clone().add(offset), target, fov: s.fov }
}
