import { groundAt } from './horizon.js'
import { bandColors, bandIndex, hexToRgb, skyPalette } from './skyColors.js'



// BACKGROUND

const RAD = Math.PI / 180

export function paintBackground({ cam, sky, tokens, layers, width, height, step, milkyWayLevel, latitude, morning = false }) {
  const w = Math.ceil(width / step)
  const h = Math.ceil(height / step)
  const skyPixels = new Uint8ClampedArray(w * h * 4)
  const groundPixels = new Uint8ClampedArray(w * h * 4)
  const moonBright = sky.moon.alt > 0 && sky.moon.lit > 0.6
  const bands = bandColors(tokens, skyPalette({ sunAlt: sky.sun.alt, morning, moonBright }))
  const lilac = hexToRgb(tokens['--lilac'])
  const ground = { near: hexToRgb(tokens['--snow-shade']), far: hexToRgb(tokens['--far-hills']), pine: hexToRgb(tokens['--ink']) }
  const sinLat = Math.sin(latitude * RAD)
  const cosLat = Math.cos(latitude * RAD)
  const showMilkyWay = layers.milkyWay && sky.sun.alt < -14
  const { cx, cy, scale, right, up, forward } = cam

  for (let j = 0; j < h; j++) {
    const y = (cy - (j * step + step / 2)) / scale

    for (let i = 0; i < w; i++) {
      const x = (i * step + step / 2 - cx) / scale
      const r2 = x * x + y * y
      const k = 4 / (4 + r2)
      const z = (4 - r2) / (4 + r2)
      const north = x * k * right[0] + y * k * up[0] + z * forward[0]
      const east = x * k * right[1] + y * k * up[1] + z * forward[1]
      const upward = x * k * right[2] + y * k * up[2] + z * forward[2]
      const alt = Math.asin(Math.max(-1, Math.min(1, upward))) / RAD
      const az = (Math.atan2(east, north) / RAD + 360) % 360
      const index = (j * w + i) * 4
      let color = bands[bandIndex(alt, az, sky.sun)]

      if (showMilkyWay && alt > 0) {
        const dec = Math.asin(Math.max(-1, Math.min(1, sinLat * upward + cosLat * north))) / RAD
        const hourAngle = Math.atan2(-east, cosLat * upward - sinLat * north) / RAD
        const level = milkyWayLevel(sky.lst * 15 - hourAngle, dec)

        if (level) color = color.map((value, k) => Math.round(value + (lilac[k] - value) * Math.min(level, 4) * 0.05))
      }

      skyPixels[index] = color[0]
      skyPixels[index + 1] = color[1]
      skyPixels[index + 2] = color[2]
      skyPixels[index + 3] = 255

      const part = groundAt(az, alt)

      if (part) {
        const fill = ground[part]
        groundPixels[index] = fill[0]
        groundPixels[index + 1] = fill[1]
        groundPixels[index + 2] = fill[2]
        groundPixels[index + 3] = layers.ground ? 255 : 90
      }
    }
  }

  return { sky: skyPixels, ground: groundPixels, w, h }
}
