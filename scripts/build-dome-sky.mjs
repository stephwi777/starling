import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { simplifyRing } from './build-print-sky.mjs'



// SETTINGS

const RAW = new URL('../data/raw/', import.meta.url)
const OUT = new URL('../src/sky/dome/', import.meta.url)
const MILKY_EPSILON = 0.2
const MILKY_LEVELS = [1, 2, 3, 4]
const DEFAULT_COLOR = 0.6



// HELPERS

function read(file) {
  return JSON.parse(readFileSync(new URL(file, RAW), 'utf8'))
}

function round(value, places) {
  const scale = 10 ** places

  return Math.round(value * scale) / scale
}

function raDegrees(lon) {
  return round((lon + 360) % 360, 3)
}

function color(bv) {
  const value = parseFloat(bv)

  return Number.isFinite(value) ? round(value, 2) : DEFAULT_COLOR
}



// STARS

export function buildDomeStars(raw) {
  return raw.features
    .map(star => {
      const [lon, lat] = star.geometry.coordinates

      return [raDegrees(lon), round(lat, 3), round(star.properties.mag, 2), color(star.properties.bv), star.id]
    })
    .sort((a, b) => a[2] - b[2])
}



// MILKY WAY

export function buildMilkyWay(raw) {
  return MILKY_LEVELS.flatMap(level => {
    const outline = raw.features.find(feature => feature.id === `ol${level}`)

    return outline.geometry.coordinates.map(polygon => ({
      level,
      rings: polygon.map(ring => {
        const half = Math.floor(ring.length / 2)
        const simple = [...simplifyRing(ring.slice(0, half + 1), MILKY_EPSILON).slice(0, -1), ...simplifyRing(ring.slice(half), MILKY_EPSILON)]

        return simple.map(([lon, lat]) => [raDegrees(lon), round(lat, 3)])
      }),
    }))
  })
}



// MAIN

function main() {
  mkdirSync(OUT, { recursive: true })

  const sky = { stars: buildDomeStars(read('stars.6.json')), milkyWay: buildMilkyWay(read('mw.json')) }

  writeFileSync(new URL('domeSky.json', OUT), JSON.stringify(sky))
  console.log(`${sky.stars.length} stars, ${new Set(sky.milkyWay.map(part => part.level)).size} Milky Way levels`)
}

if (process.argv[1] === new URL(import.meta.url).pathname) main()
