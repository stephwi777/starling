import { toRed } from './baseStyle.js'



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

export function stepAt(steps, px, py) {
  return steps?.[py * TILE + px] ?? null
}
