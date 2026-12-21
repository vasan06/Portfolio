// Budget physical pixels, so zooming in or using a high-DPI screen never
// requires a full-resolution 4K color + depth buffer on a phone.
function pixelLimit(width, height, density) {
  const compact = Math.min(width, height) < 740
  const budget = compact ? 1_300_000 : 3_000_000
  return Math.min(density, compact ? 1.75 : 2, Math.sqrt(budget / (width * height)))
}

export function adaptive(renderer) {
  let width, height, density, limit
  let quality = 1

  function apply() {
    const target = Math.min(limit, Math.max(0.75, limit * quality))
    if (Math.abs(renderer.getPixelRatio() - target) > 0.001) {
      renderer.setPixelRatio(target)
    }
  }

  function resize() {
    if (width === window.innerWidth && height === window.innerHeight &&
        density === window.devicePixelRatio) return false

    width = window.innerWidth
    height = window.innerHeight
    density = window.devicePixelRatio
    limit = pixelLimit(width, height, density)
    apply()
    return true
  }

  resize()
  return resize
}
