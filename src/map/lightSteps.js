import { toRed } from './redLight.js'



// SETTINGS

export const TILE = 256
export const NIGHT_LIGHTS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8'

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

const EDGE = 85.0511



// ATLAS STEPS

export const NATURAL_SKY = 0.171
export const MAG_LIMITS = [21.99, 21.89, 21.69, 20.49, 19.50, 18.94, 18.38, 17.80]
export const STEP_GRAY = 25
export const STEPS_MAX_ZOOM = 7
export const STEPS_SMOOTH_ZOOM = STEPS_MAX_ZOOM + 3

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



// PAINTING

function rgbOf(hex) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
}

export function paintSteps(steps, light) {
  const colors = new Uint8ClampedArray(STEP_ALPHAS.length * 4)
  const pixels = new Uint8ClampedArray(steps.length * 4)

  for (const [step, hex] of Object.entries(STEP_COLORS)) colors.set([...rgbOf(light === 'red' ? toRed(hex) : hex), STEP_ALPHAS[step]], step * 4)

  for (let i = 0; i < steps.length; i++) {
    const at = steps[i] * 4

    if (!colors[at + 3]) continue

    pixels[i * 4] = colors[at]
    pixels[i * 4 + 1] = colors[at + 1]
    pixels[i * 4 + 2] = colors[at + 2]
    pixels[i * 4 + 3] = colors[at + 3]
  }

  return pixels
}



// SMOOTHING

export function ancestorSquare(z, x, y) {
  const shift = Math.max(0, z - STEPS_MAX_ZOOM)
  const side = TILE >> shift
  const ax = x >> shift
  const ay = y >> shift

  return { x: ax, y: ay, left: (x - (ax << shift)) * side, top: (y - (ay << shift)) * side, side }
}

export function borderedSquare(around, left, top, side) {
  const wide = side + 2
  const middle = around(0, 0)
  const block = new Uint8Array(wide * wide)

  for (let j = 0; j < wide; j++) {
    const gy = top - 1 + j
    const dy = gy < 0 ? -1 : gy >= TILE ? 1 : 0

    for (let i = 0; i < wide; i++) {
      const gx = left - 1 + i
      const dx = gx < 0 ? -1 : gx >= TILE ? 1 : 0
      const next = dx || dy ? around(dx, dy) : middle

      block[j * wide + i] = next ? next[(gy - dy * TILE) * TILE + gx - dx * TILE] : middle[clamp(gy, 0, TILE - 1) * TILE + clamp(gx, 0, TILE - 1)]
    }
  }

  return block
}

function samples(side, size) {
  const low = new Int32Array(size)
  const part = new Float64Array(size)

  for (let i = 0; i < size; i++) {
    const at = ((i + 0.5) * side) / size - 0.5

    low[i] = Math.floor(at) + 1
    part[i] = at - Math.floor(at)
  }

  return { low, part }
}

export function smoothSteps(block, side, size = TILE) {
  const wide = side + 2
  const cols = samples(side, size)
  const rows = samples(side, size)
  const values = new Uint8Array(4)
  const weights = new Float64Array(4)
  const out = new Uint8Array(size * size)

  for (let j = 0; j < size; j++) {
    const upper = rows.low[j] * wide
    const fy = rows.part[j]

    for (let i = 0; i < size; i++) {
      const at = upper + cols.low[i]
      const fx = cols.part[i]

      values[0] = block[at]
      values[1] = block[at + 1]
      values[2] = block[at + wide]
      values[3] = block[at + wide + 1]

      if (!values[(fy < 0.5 ? 0 : 2) + (fx < 0.5 ? 0 : 1)]) continue

      weights[0] = (1 - fx) * (1 - fy)
      weights[1] = fx * (1 - fy)
      weights[2] = (1 - fx) * fy
      weights[3] = fx * fy

      let best = 0
      let most = -1

      for (let k = 0; k < 4; k++) {
        const step = values[k]

        if (!step || step === best) continue

        let sum = 0

        for (let m = 0; m < 4; m++) if (values[m] === step) sum += weights[m]

        if (sum > most + 1e-9 || (sum > most - 1e-9 && step > best)) {
          best = step
          most = sum
        }
      }

      out[j * size + i] = best
    }
  }

  return out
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

export function stepAt(steps, px, py) {
  return steps?.[py * TILE + px] ?? null
}
