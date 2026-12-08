import { blur2 } from 'd3-array'
import { contours } from 'd3-contour'
import { geoArea, geoCircle, geoRotation } from 'd3-geo'



// SETTINGS

export const MAG_POLE = [-72.7, 80.8]
export const STEPS = [3, 8, 15, 25, 40]

const WIDTH = 361
const HEIGHT = 181
const PAD = 12
const toMagnetic = geoRotation([-MAG_POLE[0], 90 - MAG_POLE[1]])



// GRID

export function toGrid(ovation) {
  const values = new Float64Array(WIDTH * HEIGHT)

  ovation.coordinates.forEach(([lon, lat, value]) => {
    const x = (lon + 180) % 360
    values[(lat + 90) * WIDTH + x] = value
    if (x === 0) values[(lat + 90) * WIDTH + 360] = value
  })

  return { width: WIDTH, height: HEIGHT, values }
}

export function valueAt(grid, lon, lat) {
  const x = (((Math.round(lon) + 180) % 360) + 360) % 360
  const y = Math.max(0, Math.min(180, Math.round(lat) + 90))
  return grid.values[y * grid.width + x]
}

export function ringAt(grid, lon, hemisphere) {
  let ring = null

  for (let lat = 40; lat <= 90; lat++) {
    if (valueAt(grid, lon, hemisphere * lat) < STEPS[1]) continue
    ring = { from: ring?.from ?? lat, to: lat }
  }

  return ring
}

export function strongest(grid, hemisphere) {
  let best = { value: -1, lon: 0, lat: 0 }

  for (let y = 0; y < grid.height; y++) {
    const lat = y - 90
    if (Math.sign(lat) !== hemisphere) continue
    for (let x = 0; x < 360; x++) {
      const value = grid.values[y * grid.width + x]
      if (value > best.value) best = { value, lon: x - 180, lat }
    }
  }

  return best
}



// ESTIMATES

export function estimateGrid(grid, kpChange, hours) {
  const values = new Float64Array(grid.values.length)
  const gain = 1.35 ** kpChange

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const [magLon, magLat] = toMagnetic([x - 180, y - 90])
      const fromLat = Math.max(-90, Math.min(90, magLat + Math.sign(magLat) * 2.5 * kpChange))
      const [lon, lat] = toMagnetic.invert([magLon + 15 * hours, fromLat])
      values[y * grid.width + x] = Math.min(100, valueAt(grid, lon, lat) * gain)
    }
  }

  return { ...grid, values }
}



// SHAPES

export function blurWrapped(grid) {
  const width = 360 + 2 * PAD + 1
  const data = new Float64Array(width * grid.height)
  const values = new Float64Array(grid.values.length)

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < width; x++) data[y * width + x] = grid.values[y * grid.width + (((x - PAD) % 360) + 360) % 360]
  }

  blur2({ data, width, height: grid.height }, 1)

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) values[y * grid.width + x] = data[y * width + x + PAD]
  }

  return values
}

export function auroraShapes(grid) {
  return contours().size([grid.width, grid.height]).thresholds(STEPS)(blurWrapped(grid)).map(shape => {
    shape.coordinates = shape.coordinates.map(polygon => {
      const rings = polygon.map(ring => ring.map(([x, y]) => [Math.max(-180, Math.min(180, x - 180.5)), Math.max(-90, Math.min(90, y - 90.5))]))
      return geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI ? rings.map(ring => ring.reverse()) : rings
    })
    return shape
  })
}

export function nightCircle(date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = (date - start) / 86400000
  const declination = -23.44 * Math.cos(2 * Math.PI / 365 * (day + 10))
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60
  const sunLon = -(hours - 12) * 15

  return geoCircle().center([sunLon + 180, -declination]).radius(90)()
}
