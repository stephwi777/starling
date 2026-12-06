import { toRed } from './baseStyle.js'



// SETTINGS

export const TILE = 256
export const NIGHT_LIGHTS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8'
export const BLUR = { local: [0.11, 0.8, 40], wide: [0.44, 3.2, 84] }

export const STEP_COLORS = {
  2: '#2b2a72',
  3: '#3a3392',
  4: '#5244ac',
  5: '#6e58bc',
  6: '#8f6fc2',
  7: '#b98aa8',
  8: '#e2b484',
  9: '#f6ead0',
}

export const NIGHT_STOPS = ['#17163f', '#caac92', '#ffffff']

export const STEP_ALPHAS = [0, 0, 135, 175, 205, 222, 232, 236, 240, 244]

const LIMITS = [0, 14, 22, 32, 46, 64, 88, 120, 165]
const EDGE = 85.0511
const BLUE_LAND = 0.55
const WARM = 1.8
const MIX = { local: 0.3, wide: 1.2, core: 0.12 }
const CORE_MAX = 210



// STEPS

export function stepFor(value) {
  let step = 1

  for (let i = 1; i < LIMITS.length; i++) if (value >= LIMITS[i]) step = i + 1

  return step
}

export function lightOf(pixels, i) {
  return Math.max(0, (pixels[i] - BLUE_LAND * pixels[i + 2]) * WARM)
}

export function skyLight({ local, wide, core }) {
  return MIX.local * local + MIX.wide * wide + MIX.core * Math.min(core, CORE_MAX)
}

export function stepsFromPixels(local, wide, sharp) {
  const steps = new Uint8Array(sharp.length / 4)

  for (let i = 0; i < steps.length; i++) {
    steps[i] = stepFor(skyLight({ local: lightOf(local, i * 4), wide: lightOf(wide, i * 4), core: lightOf(sharp, i * 4) }))
  }

  return steps
}



// ATLAS STEPS

export const NATURAL_SKY = 0.171
export const MAG_LIMITS = [21.99, 21.89, 21.69, 20.49, 19.50, 18.94, 18.38, 17.80]
export const STEP_GRAY = 25
export const STEPS_MAX_ZOOM = 7

export function skyMagnitude(artificial) {
  const added = Number.isFinite(artificial) && artificial > 0 ? artificial : 0

  return 12.58 - 2.5 * Math.log10((added + NATURAL_SKY) / 1000)
}

export function stepForMagnitude(mag) {
  return 1 + MAG_LIMITS.filter(limit => mag < limit).length
}

export function skyStep(artificial) {
  return stepForMagnitude(skyMagnitude(artificial))
}

export function grayForStep(step) {
  return step * STEP_GRAY
}

export function stepsFromGray(rgba) {
  const steps = new Uint8Array(rgba.length / 4)

  for (let i = 0; i < steps.length; i++) steps[i] = clamp(Math.round(rgba[i * 4] / STEP_GRAY), 1, 9)

  return steps
}

export function stepTileUrl(base, z, x, y) {
  const n = 2 ** z

  if (y < 0 || y >= n) return null

  return `${base}light/${z}/${((x % n) + n) % n}/${y}.png`
}



// BLUR

function kernel(sigma) {
  const reach = Math.max(1, Math.ceil(sigma * 4))
  const weights = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)))
  const total = weights.reduce((sum, weight) => sum + weight, 0)

  return weights.map(weight => weight / total)
}

function pass(plane, side, weights, along) {
  const out = new Float32Array(plane.length)
  const across = along === 1 ? side : 1
  const reach = (weights.length - 1) / 2

  for (let line = 0; line < side; line++) {
    const start = line * across

    for (let p = 0; p < side; p++) {
      let sum = 0

      for (let k = Math.max(0, reach - p); k < weights.length && p + k - reach < side; k++) sum += weights[k] * plane[start + (p + k - reach) * along]

      out[start + p * along] = sum
    }
  }

  return out
}

export function blurPlane(plane, side, sigma) {
  if (sigma <= 0) return plane

  const weights = kernel(sigma)

  return pass(pass(plane, side, weights, 1), side, weights, side)
}

export function blurSize([size, low, high], z) {
  return clamp(size * 2 ** z, low, high)
}

export function lightNear(plane, side, px, py, sigma) {
  const weights = kernel(sigma)
  const reach = (weights.length - 1) / 2
  let sum = 0

  for (let j = 0; j < weights.length; j++) {
    const y = py + j - reach

    if (y < 0 || y >= side) continue

    for (let i = 0; i < weights.length; i++) {
      const x = px + i - reach

      if (x >= 0 && x < side) sum += weights[j] * weights[i] * plane[y * side + x]
    }
  }

  return sum
}

export function blurLight(pixels, side, sigma) {
  const out = new Uint8ClampedArray(pixels.length)

  for (const channel of [0, 2]) {
    const plane = new Float32Array(side * side)

    for (let i = 0; i < plane.length; i++) plane[i] = pixels[i * 4 + channel]

    blurPlane(plane, side, sigma).forEach((value, i) => {
      out[i * 4 + channel] = value
    })
  }

  for (let i = 3; i < out.length; i += 4) out[i] = 255

  return out
}



// PAINTING

function rgbOf(hex) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
}

export function paintSteps(steps, light) {
  const colors = Object.fromEntries(Object.entries(STEP_COLORS).map(([step, hex]) => [step, rgbOf(light === 'red' ? toRed(hex) : hex)]))
  const pixels = new Uint8ClampedArray(steps.length * 4)

  steps.forEach((step, i) => {
    if (!colors[step]) return

    pixels.set([...colors[step], STEP_ALPHAS[step]], i * 4)
  })

  return pixels
}



// TILES

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}

export function tilePoint(lon, lat, z) {
  const n = 2 ** z
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180
  const r = (clamp(lat, -EDGE, EDGE) * Math.PI) / 180
  const fx = ((wrapped + 180) / 360) * n
  const fy = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n
  const x = clamp(Math.floor(fx), 0, n - 1)
  const y = clamp(Math.floor(fy), 0, n - 1)

  return { x, y, px: clamp(Math.floor((fx - x) * TILE), 0, TILE - 1), py: clamp(Math.floor((fy - y) * TILE), 0, TILE - 1) }
}

export function allAround(images, z, y) {
  return images.every((image, i) => {
    const row = y + Math.floor(i / 3) - 1

    return Boolean(image) || row < 0 || row >= 2 ** z
  })
}

export function stepAt(steps, px, py) {
  return steps?.[py * TILE + px] ?? null
}
