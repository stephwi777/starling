// SETTINGS

export const TILE = 256
export const SHARP_AREA = { west: -179.5, east: -50.75, south: 10.91, north: 50.4 }
export const HANDOVER = 2
export const WORLD_EDGE = 72.7
export const POLE_FADE = 5
export const REACH_MILES = 150
export const RING_FADE = 15
export const BLOCK_PIXELS = 1024
export const BLOCK_MARGIN = 0.125
export const NO_DATA = 255
export const CLOUDY = 0.35

const R = 6378137
const EARTH = 2 * Math.PI * R
const EARTH_MILES = 3958.8



// EARTH MATH

const rad = d => (d * Math.PI) / 180
const deg = r => (r * 180) / Math.PI

export const mercX = lon => R * rad(lon)
export const mercY = lat => R * Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))
export const lonOf = x => deg(x / R)
export const latOf = y => deg(2 * Math.atan(Math.exp(y / R)) - Math.PI / 2)

export function ease(t) {
  const clamped = Math.min(Math.max(t, 0), 1)

  return clamped * clamped * (3 - 2 * clamped)
}

export const cloudiness = gray => ease((gray / 255 - 0.45) / 0.4)

export function tileBox(z, x, y) {
  const size = EARTH / 2 ** z
  const west = -Math.PI * R + x * size
  const north = Math.PI * R - y * size

  return [west, north - size, west + size, north]
}

export function milesBetween(a, b) {
  const dLat = rad(b.latitude - a.latitude)
  const dLon = rad(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2

  return EARTH_MILES * 2 * Math.asin(Math.sqrt(h))
}

export function tileSpot(z, lon, lat) {
  const n = 2 ** z
  const fx = ((mercX(lon) + Math.PI * R) / EARTH) * n
  const fy = ((Math.PI * R - mercY(lat)) / EARTH) * n

  return { x: Math.floor(fx), y: Math.floor(fy), index: Math.floor((fy % 1) * TILE) * TILE + Math.floor((fx % 1) * TILE) }
}



// FADES

export function sharpWeight(lat, lon) {
  const inward = Math.min(lat - SHARP_AREA.south, SHARP_AREA.north - lat, lon - SHARP_AREA.west, SHARP_AREA.east - lon)

  return ease(inward / HANDOVER)
}

export const poleFade = lat => ease((WORLD_EDGE - Math.abs(lat)) / POLE_FADE)

export const ringFade = (home, point) => ease((REACH_MILES - milesBetween(home, point)) / RING_FADE)

export function sharpCover(z, x, y) {
  const box = tileBox(z, x, y)
  const [west, south, east, north] = [lonOf(box[0]), latOf(box[1]), lonOf(box[2]), latOf(box[3])]

  if (!(east > SHARP_AREA.west && west < SHARP_AREA.east && north > SHARP_AREA.south && south < SHARP_AREA.north)) return 'none'

  const inward = Math.min(south - SHARP_AREA.south, SHARP_AREA.north - north, west - SHARP_AREA.west, SHARP_AREA.east - east)

  return inward > HANDOVER ? 'all' : 'edge'
}

export function tileTouchesRing(home, z, x, y) {
  const box = tileBox(z, x, y)
  const latitude = Math.min(Math.max(home.latitude, latOf(box[1])), latOf(box[3]))

  return [0, -360, 360].some(shift => {
    const longitude = Math.min(Math.max(home.longitude + shift, lonOf(box[0])), lonOf(box[2]))

    return milesBetween({ latitude: home.latitude, longitude: home.longitude + shift }, { latitude, longitude }) <= REACH_MILES
  })
}



export function tileInsideRing(home, z, x, y) {
  const [west, south, east, north] = tileBox(z, x, y)

  return [[west, south], [west, north], [east, south], [east, north]].every(([mx, my]) => milesBetween(home, { latitude: latOf(my), longitude: lonOf(mx) }) <= REACH_MILES - RING_FADE)
}



// WORLD BLOCKS

export const blockLevel = z => (z <= 4 ? 2 : 4)

export function blockBox(bz, bx, by) {
  const [west, south, east, north] = tileBox(bz, bx, by)
  const margin = (east - west) * BLOCK_MARGIN

  return { core: [west, south, east, north], outer: [west - margin, Math.max(south - margin, -EARTH / 2), east + margin, Math.min(north + margin, EARTH / 2)], margin }
}

export function blockKeys(z, box) {
  const bz = blockLevel(z)
  const n = 2 ** bz
  const size = EARTH / n
  const reach = size * BLOCK_MARGIN
  const column = mx => Math.floor((mx + EARTH / 2) / size)
  const row = my => Math.floor((EARTH / 2 - my) / size)
  const keys = []

  for (let bx = Math.max(column(box[0] - reach), 0); bx <= Math.min(column(box[2] + reach), n - 1); bx++) {
    for (let by = Math.max(row(box[3] + reach), 0); by <= Math.min(row(box[1] - reach), n - 1); by++) keys.push({ bz, bx, by })
  }

  return keys
}

export function sampleBlock(block, mx, my) {
  const [west, south, east, north] = block.outer
  const fx = ((mx - west) / (east - west)) * block.width - 0.5
  const fy = ((north - my) / (north - south)) * block.height - 0.5
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  let sum = 0
  let weight = 0

  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x = x0 + dx
    const y = y0 + dy

    if (x < 0 || y < 0 || x >= block.width || y >= block.height) continue

    const value = block.clouds[y * block.width + x]

    if (value === NO_DATA) continue

    const w = (1 - Math.abs(fx - x)) * (1 - Math.abs(fy - y))

    sum += (value / 254) * w
    weight += w
  }

  return weight > 0 ? sum / weight : null
}

export function blockShare(block, mx, my) {
  const [west, south, east, north] = block.outer
  const ramp = 2 * block.margin

  return ease(Math.min(mx - west, east - mx) / ramp) * ease(Math.min(my - south, north - my) / ramp)
}

export function worldAt(blocks, mx, my) {
  let sum = 0
  let weight = 0

  for (const block of blocks) {
    const share = blockShare(block, mx, my)

    if (share <= 0) continue

    const value = sampleBlock(block, mx, my)

    if (value === null) continue
    sum += value * share
    weight += share
  }

  return weight > 0 ? sum / weight : null
}



// PIXELS

export function mixPixel({ close, now, later, blend, lat, lon, allSharp }) {
  const wide = (now + (later - now) * blend) * poleFade(lat)

  if (close === null) return wide
  if (allSharp) return close

  const weight = sharpWeight(lat, lon)

  return close * weight + wide * (1 - weight)
}

const sharpDecides = ({ close, allSharp, lat, lon }) => close !== null && (allSharp || sharpWeight(lat, lon) === 1)

export function storedPixel(pixel) {
  if (pixel.close === null && pixel.now === null && pixel.later === null) return NO_DATA
  if (pixel.lost && !sharpDecides(pixel)) return NO_DATA

  const now = pixel.now ?? 0

  return Math.round(mixPixel({ ...pixel, now, later: pixel.later ?? now }) * 254)
}

export const drawnCloud = stored => (stored === NO_DATA ? 0 : stored / 254)

export function lookupCloud(stored, lat, lon) {
  if (stored === NO_DATA || (poleFade(lat) < 1 && sharpWeight(lat, lon) < 1)) return null

  return stored / 254
}



// RING

export function ringLine(home, miles = REACH_MILES, steps = 128) {
  const d = miles / EARTH_MILES
  const lat1 = rad(home.latitude)
  const line = []

  for (let i = 0; i < steps; i++) {
    const b = rad((i * 360) / steps)
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b))
    const lon2 = Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2))

    line.push([home.longitude + deg(lon2), deg(lat2)])
  }

  return [...line, line[0]]
}
