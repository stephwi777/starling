import { createReadStream } from 'node:fs'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { keepPlace, osmPlace, withoutDoubles } from './places/osm.mjs'
import { withoutDeadLinks } from './places/links.mjs'
import { cutDown, download, exportPlaces, files } from './places/osmium.mjs'
import { nightStep } from './places/nightSteps.mjs'
import { placeId } from './places/certified.mjs'
import { cellId } from '../src/map/osmCells.js'



// SETTINGS

const REGIONS = ['us', 'canada']
const FIXES = 'scripts/places/osm-fixes.json'
const CERTIFIED = 'src/map/places/certified.json'
const STAR_NIGHTS = 'src/map/places/starNights.json'
const DEAD_LINKS = 'scripts/places/dead-links.json'
const OUT = 'public/places/osm'
const MAX_SQUARE = 2 * 1024 * 1024
const MAX_TOTAL = 25 * 1024 * 1024
const SEARCHED = new Set(['national-park', 'state-park', 'provincial-park'])



// FLAGS

function flag(name) {
  return process.argv.includes(`--${name}`)
}

function option(name) {
  const at = process.argv.indexOf(`--${name}`)

  return at < 0 ? null : process.argv[at + 1]
}

const regions = option('region') ? [option('region')] : REGIONS
const out = option('out') ?? OUT
const keep = flag('keep')
const fixesOnly = flag('fixes-only')



// HELPERS

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'))
}

const round = value => Math.round(value * 10000) / 10000

function moved(place, [latitude, longitude]) {
  const id = place.id.replace(/-\d+[ns]\d+[ew]-([nwr]\d+)$/, `-${cellId(latitude, longitude)}-$1`)

  return { ...place, id, latitude, longitude }
}

function added(place) {
  return { ...place, id: place.id ?? `${placeId(place.name)}-${cellId(place.latitude, place.longitude)}-hand`, source: 'osm', area: place.area ?? 0, added: true }
}



// READ

async function prepare(region) {
  if (fixesOnly) return

  const { full, cut } = files(region)

  await download(region)
  console.log(`${region}: cutting down`)
  await cutDown(region)
  console.log(`${region}: exporting places`)
  await exportPlaces(region)
  await rm(cut, { force: true })

  if (!keep) await rm(full, { force: true })
}

async function readPlaces(region) {
  const places = []
  const lines = createInterface({ input: createReadStream(files(region).places), crlfDelay: Infinity })

  for await (const line of lines) {
    const text = line.replace(/^\x1e/, '').trim()

    if (!text) continue

    const place = osmPlace(JSON.parse(text))

    if (place) places.push(place)
  }

  console.log(`${region}: ${places.length.toLocaleString('en-US')} named places`)

  return places
}



// FIX

function applyFixes(places, fixes) {
  const dropped = new Set(fixes.drop ?? [])
  const moves = fixes.move ?? {}
  const fixed = places.filter(place => !dropped.has(place.id)).map(place => (moves[place.id] ? moved(place, moves[place.id]) : place))

  return [...fixed, ...(fixes.add ?? []).map(added)]
}

async function addSteps(places) {
  const ordered = [...places].sort((a, b) => cellId(a.latitude, a.longitude).localeCompare(cellId(b.latitude, b.longitude)) || a.latitude - b.latitude)

  for (const [i, place] of ordered.entries()) {
    place.step = await nightStep(place.longitude, place.latitude)
    if (i && i % 10000 === 0) console.log(`steps: ${i.toLocaleString('en-US')} of ${ordered.length.toLocaleString('en-US')}`)
  }

  return places
}



// WRITE

function shipped({ area, added: _, ...place }) {
  return { ...place, latitude: round(place.latitude), longitude: round(place.longitude) }
}

async function write(places) {
  const squares = new Map()

  for (const place of places) {
    const cell = cellId(place.latitude, place.longitude)

    squares.set(cell, [...(squares.get(cell) ?? []), shipped(place)])
  }

  await mkdir(out, { recursive: true })

  for (const name of await readdir(out)) if (name.endsWith('.json')) await rm(`${out}/${name}`)

  const sizes = []

  for (const [cell, list] of squares) {
    const text = JSON.stringify({ cell, places: list.sort((a, b) => a.id.localeCompare(b.id)) })

    await writeFile(`${out}/${cell}.json`, `${text}\n`)
    sizes.push([cell, Buffer.byteLength(text)])
  }

  const parks = places.filter(place => SEARCHED.has(place.kind)).map(shipped).map(({ id, name, kind, latitude, longitude }) => ({ id, name, kind, latitude, longitude }))

  await writeFile(`${out}/cells.json`, `${JSON.stringify([...squares.keys()].sort())}\n`)
  await writeFile(`${out}/parks.json`, `${JSON.stringify(parks)}\n`)

  return sizes.sort((a, b) => b[1] - a[1])
}

function report(places, sizes) {
  const kinds = Object.entries(Object.groupBy(places, place => place.kind)).map(([kind, list]) => `${kind} ${list.length}`)
  const total = sizes.reduce((sum, [, bytes]) => sum + bytes, 0)

  console.log(`kept ${places.length.toLocaleString('en-US')}: ${kinds.join(', ')}`)
  console.log(`biggest squares: ${sizes.slice(0, 10).map(([cell, bytes]) => `${cell} ${Math.round(bytes / 1024)} KB`).join(', ')}`)
  console.log(`total ${(total / 1024 / 1024).toFixed(1)} MB in ${sizes.length} squares`)

  if (sizes[0]?.[1] > MAX_SQUARE || total > MAX_TOTAL) {
    console.error('Too big: a square is over 2 MB or the folder is over 25 MB. Shorten the place format before shipping.')
    process.exitCode = 1
  }
}



// RUN

for (const region of regions) await prepare(region)

const byId = new Map()

for (const region of regions) for (const place of await readPlaces(region)) byId.set(place.id, place)

const fixes = await readJson(FIXES)
const starNightIds = new Set(Object.keys(await readJson(STAR_NIGHTS)))
const stepped = await addSteps(applyFixes([...byId.values()], fixes))
const dark = stepped.filter(place => place.added || keepPlace(place, starNightIds))
const places = withoutDeadLinks(withoutDoubles(dark, await readJson(CERTIFIED)), new Set(await readJson(DEAD_LINKS)))

report(places, await write(places))
