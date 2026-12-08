import { writeFileSync } from 'node:fs'



// SETTINGS

const SOURCE = 'https://ssd-api.jpl.nasa.gov/cad.api?date-min=now&date-max=%2B3650&dist-max=0.05&fullname=true&diameter=true'
const OUT = new URL('../src/sky/calendar/flybys.json', import.meta.url)
const BIG = 22
const MOON_AU = 0.00257
const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' }



// BUILD

function plainName(full) {
  const text = full.trim()
  const named = text.match(/^\d+ ([^(]+?) \(/)

  return named ? named[1] : text.replace(/^\d+\s*/, '').replace(/[()]/g, '')
}

function isoDate(cd) {
  const [, year, month, day, time] = cd.match(/^(\d+)-(\w+)-(\d+) (\d+:\d+)$/)

  return `${year}-${MONTHS[month]}-${day}T${time}:00Z`
}

export function buildFlybys(cad, made) {
  const rows = cad.data.map(row => Object.fromEntries(cad.fields.map((field, i) => [field, row[i]])))

  const approaches = rows
    .filter(row => (row.h !== null && Number(row.h) <= BIG) || Number(row.dist) < MOON_AU)
    .map(row => ({
      name: plainName(row.fullname),
      date: isoDate(row.cd),
      au: Number(row.dist),
      h: row.h === null ? null : Number(row.h),
      ...(row.diameter && { km: Number(row.diameter) }),
      speed: Number(Number(row.v_rel).toFixed(2)),
    }))

  return { made, approaches }
}



// MAIN

async function main() {
  const response = await fetch(SOURCE)
  const flybys = buildFlybys(await response.json(), new Date().toISOString().slice(0, 10))

  writeFileSync(OUT, `${JSON.stringify(flybys, null, 1)}\n`)
  console.log(`${flybys.approaches.length} flybys written`)
}

if (process.argv[1] === new URL(import.meta.url).pathname) main()
