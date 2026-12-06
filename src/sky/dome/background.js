import { glowLift, skyGradient, skyPalette, skyStops } from './skyColors.js'



// SETTINGS

const RAD = Math.PI / 180
const MW_FLOOR = 40
const MW_RANGE = 170
const MW_MOST = 0.55
const MW_CURVE = 1.3
const MOONLIGHT = 0.65

const TO_GALACTIC = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.4448296300, 0.7469822445],
  [-0.8676661490, -0.1980763734, 0.4559837762],
]



// GALACTIC

export function galactic(raDeg, dec) {
  const a = raDeg * RAD
  const d = dec * RAD
  const x = Math.cos(d) * Math.cos(a)
  const y = Math.cos(d) * Math.sin(a)
  const z = Math.sin(d)
  const [gx, gy, gz] = TO_GALACTIC.map(row => row[0] * x + row[1] * y + row[2] * z)

  return { l: (Math.atan2(gy, gx) / RAD + 360) % 360, b: Math.asin(Math.max(-1, Math.min(1, gz))) / RAD }
}



// MILKY WAY STRENGTH

function milkyWayStrength(sky) {
  const dark = Math.max(0, Math.min(1, (-12 - sky.sun.alt) / 6))
  const moon = sky.moon.alt > 0 ? 1 - MOONLIGHT * sky.moon.lit : 1

  return dark * moon
}



// BACKGROUND

export function paintBackground({ cam, sky, tokens, layers, width, height, step, milkyWay, latitude, morning = false, tint = null }) {
  const w = Math.ceil(width / step)
  const h = Math.ceil(height / step)
  const pixels = new Uint8ClampedArray(w * h * 4)
  const moonBright = sky.moon.alt > 0 && sky.moon.lit > 0.6
  const stops = skyStops(tokens, skyPalette({ sunAlt: sky.sun.alt, morning, moonBright }))
  const sinLat = Math.sin(latitude * RAD)
  const cosLat = Math.cos(latitude * RAD)
  const strength = layers.milkyWay ? milkyWayStrength(sky) : 0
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
      const color = skyGradient(alt - glowLift(az, sky.sun), stops)
      const index = (j * w + i) * 4

      if (strength > 0 && alt > -2) {
        const dec = Math.asin(Math.max(-1, Math.min(1, sinLat * upward + cosLat * north))) / RAD
        const hourAngle = Math.atan2(-east, cosLat * upward - sinLat * north) / RAD
        const { l, b } = galactic(sky.lst * 15 - hourAngle, dec)
        const glow = milkyWay(l, b)

        if (glow) {
          const lum = 0.3 * glow[0] + 0.59 * glow[1] + 0.11 * glow[2]
          const amount = Math.max(0, Math.min(1, (lum - MW_FLOOR) / MW_RANGE)) ** MW_CURVE * MW_MOST * strength
          const light = tint ? tint.map(value => value * Math.min(1, lum / 180)) : glow

          for (let c = 0; c < 3; c++) color[c] += (light[c] - color[c]) * amount
        }
      }

      pixels[index] = color[0]
      pixels[index + 1] = color[1]
      pixels[index + 2] = color[2]
      pixels[index + 3] = 255
    }
  }

  return { sky: pixels, w, h }
}
