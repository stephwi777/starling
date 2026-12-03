import { readFileSync, writeFileSync } from 'node:fs'
import { geoArea, geoCentroid, geoDistance } from 'd3-geo'
import { feature } from 'topojson-client'



// SETTINGS

const ATLAS = new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)
const OUT = new URL('../src/map/countryBounds.json', import.meta.url)
const EARTH_KM = 6371
const NEAR_KM = 900
const BIG_SHARE = 0.2

const CODES = {
  '028': 'AG', '070': 'BA', '086': 'IO', '090': 'SB', '092': 'VG', '104': 'MM', '132': 'CV', '136': 'KY', '140': 'CF', '178': 'CG',
  '180': 'CD', '184': 'CK', '214': 'DO', '226': 'GQ', '234': 'FO', '238': 'FK', '239': 'GS', '248': 'AX', '258': 'PF', '260': 'TF',
  '275': 'PS', '334': 'HM', '336': 'VA', '344': 'HK', '446': 'MO', '580': 'MP', '584': 'MH', '612': 'PN', '654': 'SH', '659': 'KN',
  '662': 'LC', '666': 'PM', '670': 'VC', '678': 'ST', '728': 'SS', '732': 'EH', '780': 'TT', '792': 'TR', '796': 'TC', '807': 'MK',
  '840': 'US', '850': 'VI', '876': 'WF',
}

const JOINS = { Somaliland: 'SO', 'N. Cyprus': 'CY' }
const SKIP = ['Antarctica', 'Ashmore and Cartier Is.', 'Indian Ocean Ter.', 'Siachen Glacier']



// HELPERS

function fold(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '')
}

function codesByName() {
  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  const found = new Map()
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

  for (const a of letters) {
    for (const b of letters) {
      const code = a + b
      const name = names.of(code)
      const current = Intl.getCanonicalLocales(`und-${code}`)[0] === `und-${code}`

      if (current && name && name !== code) found.set(fold(name), code)
    }
  }

  return found
}

function polygonsOf(geometry) {
  if (geometry.type === 'Polygon') return [geometry.coordinates]
  if (geometry.type === 'MultiPolygon') return geometry.coordinates

  return []
}

function mainArea(polygons) {
  const parts = polygons.map(coordinates => {
    const shape = { type: 'Polygon', coordinates }
    return { coordinates, area: geoArea(shape), middle: geoCentroid(shape) }
  })
  const biggest = parts.reduce((best, part) => (part.area > best.area ? part : best))
  const kept = parts.filter(part => part.area >= biggest.area * BIG_SHARE || geoDistance(part.middle, biggest.middle) * EARTH_KM <= NEAR_KM)

  return { type: 'MultiPolygon', coordinates: kept.map(part => part.coordinates) }
}

function round(value) {
  return Math.round(value * 100) / 100
}

function span(longitudes) {
  return Math.max(...longitudes) - Math.min(...longitudes)
}

function boundsOf(area) {
  const points = area.coordinates.flat(2)
  const plain = points.map(([longitude]) => longitude)
  const shifted = plain.map(longitude => (longitude < 0 ? longitude + 360 : longitude))
  const longitudes = span(shifted) < span(plain) ? shifted : plain
  const latitudes = points.map(([, latitude]) => latitude)

  return [round(Math.min(...longitudes)), round(Math.min(...latitudes)), round(Math.max(...longitudes)), round(Math.max(...latitudes))]
}



// BUILD

function build() {
  const atlas = JSON.parse(readFileSync(ATLAS, 'utf8'))
  const byName = codesByName()
  const polygons = new Map()
  const missing = []

  for (const country of feature(atlas, atlas.objects.countries).features) {
    const name = country.properties.name

    if (SKIP.includes(name)) continue

    const code = JOINS[name] ?? CODES[country.id] ?? byName.get(fold(name))

    if (!code) {
      missing.push(name)
      continue
    }

    polygons.set(code, [...(polygons.get(code) ?? []), ...polygonsOf(country.geometry)])
  }

  if (missing.length) throw new Error(`No country code for: ${missing.join(', ')}`)

  const bounds = Object.fromEntries([...polygons].sort(([a], [b]) => a.localeCompare(b)).map(([code, parts]) => [code, boundsOf(mainArea(parts))]))

  writeFileSync(OUT, `${JSON.stringify(bounds)}\n`)
  console.log(`Saved bounds for ${Object.keys(bounds).length} countries`)
}

build()
