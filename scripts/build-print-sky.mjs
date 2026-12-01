import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'



// SETTINGS

const RAW = new URL('../data/raw/', import.meta.url)
const OUT = new URL('../src/sky/print/', import.meta.url)
const LABEL_MAG = 5.5
const MILKY_EPSILON = 0.25



// HELPERS

const RAD = Math.PI / 180

function read(file) {
  return JSON.parse(readFileSync(new URL(file, RAW), 'utf8'))
}

function round(value, places) {
  const scale = 10 ** places

  return Math.round(value * scale) / scale
}

function raDegrees(lon) {
  return round((lon + 360) % 360, 2)
}

function vector([lon, lat]) {
  return [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)]
}

function gap(point, start, end) {
  const [p, a, b] = [vector(point), vector(start), vector(end)]
  const ab = b.map((value, i) => value - a[i])
  const ap = p.map((value, i) => value - a[i])
  const length = ab.reduce((sum, value) => sum + value * value, 0)
  const t = length ? Math.max(0, Math.min(1, ap.reduce((sum, value, i) => sum + value * ab[i], 0) / length)) : 0
  const closest = a.map((value, i) => value + ab[i] * t)

  return Math.hypot(...p.map((value, i) => value - closest[i])) / RAD
}

export function simplifyRing(points, epsilon) {
  if (points.length < 3) return points

  let widest = 0
  let index = 0

  for (let i = 1; i < points.length - 1; i++) {
    const distance = gap(points[i], points[0], points[points.length - 1])

    if (distance > widest) {
      widest = distance
      index = i
    }
  }

  if (widest <= epsilon) return [points[0], points[points.length - 1]]

  const left = simplifyRing(points.slice(0, index + 1), epsilon)
  const right = simplifyRing(points.slice(index), epsilon)

  return [...left.slice(0, -1), ...right]
}



// STARS

function buildStars() {
  const names = read('starnames.json')

  return read('stars.6.json').features
    .map(star => {
      const [lon, lat] = star.geometry.coordinates
      const info = names[star.id] ?? {}
      const label = star.properties.mag <= LABEL_MAG ? (info.name || (info.bayer ? `${info.bayer} ${info.c}` : '')) : ''

      return label
        ? [raDegrees(lon), round(lat, 2), round(star.properties.mag, 2), label]
        : [raDegrees(lon), round(lat, 2), round(star.properties.mag, 2)]
    })
    .sort((a, b) => b[2] - a[2])
}



// MILKY WAY

function buildMilkyWay() {
  const outline = read('mw.json').features.find(feature => feature.id === 'ol1')

  return outline.geometry.coordinates.flatMap(polygon => polygon.map(ring => {
    const half = Math.floor(ring.length / 2)
    const simple = [...simplifyRing(ring.slice(0, half + 1), MILKY_EPSILON).slice(0, -1), ...simplifyRing(ring.slice(half), MILKY_EPSILON)]

    return simple.map(([lon, lat]) => [raDegrees(lon), round(lat, 2)])
  }))
}



// BORDERS

function buildBorders() {
  return read('constellations.bounds.json').features.flatMap(feature => {
    const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates

    return polygons.flatMap(polygon => polygon.map(ring => ring.map(([lon, lat]) => [raDegrees(lon), round(lat, 2)])))
  })
}



// MAIN

function main() {
  mkdirSync(OUT, { recursive: true })

  const sky = { stars: buildStars(), milkyWay: buildMilkyWay(), borders: buildBorders() }

  writeFileSync(new URL('printSky.json', OUT), JSON.stringify(sky))
  console.log(`${sky.stars.length} stars, ${sky.milkyWay.reduce((sum, ring) => sum + ring.length, 0)} Milky Way points, ${sky.borders.length} borders`)
}

if (process.argv[1] === new URL(import.meta.url).pathname) main()
