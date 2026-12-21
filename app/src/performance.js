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
  let previous, start, frames, fastWindows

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
  return function tick(now) {
    // Discard gaps from background tabs, suspended rendering or loading.
    if (resize() || previous === undefined || now - previous > 250 || now <= previous) {
      previous = start = now
      frames = fastWindows = 0
      return
    }

    previous = now
    frames++
    const elapsed = now - start
    if (elapsed < 1000) return
    const fps = frames * 1000 / elapsed
    start = now
    frames = 0

    // Drop quickly under load, but require sustained headroom before
    // allocating a larger buffer. Between 55 and 58 fps keep the current DPR.
    fastWindows = fps >= 58 ? fastWindows + 1 : 0
    if (fps < 55) {
      const floor = Math.min(1, 0.75 / limit)
      quality = Math.max(floor, quality * (fps < 40 ? 0.8 : 0.9))
    } else if (fastWindows >= 4) {
      quality = Math.min(1, quality + 0.05)
      fastWindows = 0
    } else {
      return
    }
    apply()
  }
}
