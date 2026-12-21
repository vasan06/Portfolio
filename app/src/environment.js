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
  const { horizon, zenith } = sky.material.uniforms
  const peach = new THREE.Color(0xffe5cb)
  const blue = new THREE.Color(0x77bfea)
  const lavender = new THREE.Color(0x8288c4)
  const indigo = new THREE.Color(0x171d49)
  // Leave the entire table clear through most of the tour.
  scene.fog = new THREE.Fog(peach, 54, 135)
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
