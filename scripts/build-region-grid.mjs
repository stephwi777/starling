import { readFileSync, writeFileSync } from 'node:fs'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'



// SETTINGS

const STEP = 2
const ATLAS = new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)
const OUT = new URL('../src/sky/calendar/regionGrid.json', import.meta.url)

const NAMES = {
  'United States of America': 'the United States',
  'United Kingdom': 'the United Kingdom',
  'Dem. Rep. Congo': 'the Democratic Republic of the Congo',
  'Central African Rep.': 'the Central African Republic',
  'Dominican Rep.': 'the Dominican Republic',
  'Eq. Guinea': 'Equatorial Guinea',
  'S. Sudan': 'South Sudan',
  'W. Sahara': 'Western Sahara',
  'Bosnia and Herz.': 'Bosnia and Herzegovina',
  'Fr. S. Antarctic Lands': 'the French Southern Lands',
  'Falkland Is.': 'the Falkland Islands',
  'Solomon Is.': 'the Solomon Islands',
  'N. Cyprus': 'Cyprus',
  'Philippines': 'the Philippines',
  'Netherlands': 'the Netherlands',
  'Bahamas': 'the Bahamas',
  'United Arab Emirates': 'the United Arab Emirates',
  'Czechia': 'the Czech Republic',
  'Somaliland': 'Somalia',
  'Heard I. and McDonald Is.': 'the Heard and McDonald Islands',
  'S. Geo. and the Is.': 'South Georgia',
}



// BUILD

export function buildRegionGrid(countries, step = STEP) {
  const names = []
  const rows = []

  for (let lat = 90 - step / 2; lat > -90; lat -= step) {
    const row = []

    for (let lon = -180 + step / 2; lon < 180; lon += step) {
      const found = countries.find(country => geoContains(country, [lon, lat]))
      const name = found ? (NAMES[found.properties.name] ?? found.properties.name) : null
      let index = name === null ? -1 : names.indexOf(name)

      if (name !== null && index === -1) index = names.push(name) - 1

      if (row.length && row.at(-2) === index) row[row.length - 1] += 1
      else row.push(index, 1)
    }

    rows.push(row)
  }

  return { step, names, rows }
}



// MAIN

function main() {
  const atlas = JSON.parse(readFileSync(ATLAS, 'utf8'))
  const grid = buildRegionGrid(feature(atlas, atlas.objects.countries).features)

  writeFileSync(OUT, `${JSON.stringify(grid)}\n`)
  console.log(`${grid.names.length} names, ${grid.rows.length} rows`)
}

if (process.argv[1] === new URL(import.meta.url).pathname) main()
