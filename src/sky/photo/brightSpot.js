// SETTINGS

const SATURATED = 250
const BRIGHT = 90
const STANDOUT = 40
const PEAK_REACH = 3
const RING_NEAR = 8
const RING_FAR = 14



// BRIGHT SPOT

function luminance(image, x, y) {
  const index = (y * image.width + x) * 4

  return 0.2126 * image.data[index] + 0.7152 * image.data[index + 1] + 0.0722 * image.data[index + 2]
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)

  return sorted[Math.floor(sorted.length / 2)]
}

export function brightSpot(image, x, y) {
  const column = Math.round(x)
  const row = Math.round(y)

  if (column < 0 || column >= image.width || row < 0 || row >= image.height) return false

  let peak = 0
  const ring = []

  for (let dy = -RING_FAR; dy <= RING_FAR; dy += 1) {
    for (let dx = -RING_FAR; dx <= RING_FAR; dx += 1) {
      const px = column + dx
      const py = row + dy
      if (px < 0 || px >= image.width || py < 0 || py >= image.height) continue

      const distance = Math.hypot(dx, dy)
      if (Math.abs(dx) <= PEAK_REACH && Math.abs(dy) <= PEAK_REACH) peak = Math.max(peak, luminance(image, px, py))
      if (distance >= RING_NEAR && distance <= RING_FAR) ring.push(luminance(image, px, py))
    }
  }

  if (peak >= SATURATED) return true

  return peak >= BRIGHT && ring.length > 0 && peak - median(ring) >= STANDOUT
}
