import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { KINDS, fromDarkSky, isVague, nameKey, placePosition, restep } from './places/certified.mjs'
import { atlasPath, openAtlas } from './light/atlas.mjs'
import { atlasStepAt } from './light/atlasSteps.mjs'
import { roundedPlace } from './light/placeStep.mjs'
import { withoutDeadLinks } from './places/links.mjs'



// SETTINGS

const AGENT = { 'User-Agent': 'Starling stargazing map builder (class project)' }
const DARKSKY = 'https://darksky.org/wp-json/wp/v2'
const WIKIDATA = 'https://query.wikidata.org/sparql'
const NOMINATIM = 'https://nominatim.openstreetmap.org/search'
const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast'
const FOUND = 'scripts/places/certified-found.json'
const FIXES = 'scripts/places/certified-fixes.json'
const OUT = 'src/map/places/certified.json'
const DEAD_LINKS = 'scripts/places/dead-links.json'
const PAUSE = 1100

const QUERY = `SELECT ?label ?position ?code WHERE {
  VALUES ?kind { wd:Q72114249 wd:Q72114283 wd:Q52216504 wd:Q72114299 wd:Q72114320 wd:Q3457162 }
  { ?item wdt:P1435 ?kind } UNION { ?item wdt:P31 ?kind }
  ?item wdt:P625 ?position ; rdfs:label ?label .
  FILTER(LANG(?label) = "en")
  OPTIONAL { ?item wdt:P17/wdt:P297 ?code }
}`



// HELPERS

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

async function getJson(url, headers = {}) {
  const response = await fetch(url, { headers: { ...AGENT, ...headers } })

  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)

  return response.json()
}

async function readJson(file, empty) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return empty
  }
}

function sorted(object) {
  return Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)))
}



// DARKSKY

async function darkSkyPlaces() {
  const types = await getJson(`${DARKSKY}/idsp_type?per_page=100`)
  const slugOf = new Map(types.filter(type => KINDS[type.slug]).map(type => [type.id, type.slug]))
  const places = []

  for (let page = 1; ; page++) {
    const items = await getJson(`${DARKSKY}/darksky_place?per_page=100&page=${page}&idsp_type=${[...slugOf.keys()].join(',')}&_fields=slug,title,link,content,idsp_type`)

    for (const item of items) {
      const type = item.idsp_type.find(id => slugOf.has(id))
      if (type) places.push(fromDarkSky(item, slugOf.get(type)))
    }

    if (items.length < 100) return places
  }
}



// WIKIDATA

async function wikidataPlaces() {
  const answer = await getJson(`${WIKIDATA}?query=${encodeURIComponent(QUERY)}`, { Accept: 'application/sparql-results+json' })
  const places = new Map()

  for (const row of answer.results.bindings) {
    const [lon, lat] = row.position.value.replace(/^Point\(|\)$/g, '').split(' ').map(Number)
    const key = nameKey(row.label.value)

    if (!places.has(key)) places.set(key, { latitude: lat, longitude: lon, country: row.code?.value ?? null })
  }

  return places
}



// LOOKUPS

async function geocode(text) {
  const params = new URLSearchParams({ q: text, format: 'jsonv2', limit: '1', addressdetails: '1' })
  const [hit] = await getJson(`${NOMINATIM}?${params}`)

  await wait(PAUSE)

  return hit ? { latitude: Number(hit.lat), longitude: Number(hit.lon), country: hit.address?.country_code?.toUpperCase() ?? null, level: hit.addresstype ?? null } : null
}

async function timeZoneAt({ latitude, longitude }) {
  const params = new URLSearchParams({ latitude, longitude, timezone: 'auto', forecast_days: '1', current: 'is_day' })

  return (await getJson(`${OPEN_METEO}?${params}`)).timezone
}



// STEPS ONLY

const atlas = openAtlas(atlasPath(process.argv))

if (process.argv.includes('--steps-only')) {
  const before = JSON.parse(await readFile(OUT, 'utf8'))
  const { places: after, changed } = restep(before, (lon, lat) => atlasStepAt(atlas, lon, lat))

  await writeFile(OUT, `${JSON.stringify(after, null, 2)}\n`)
  console.log(`${after.length} certified places: ${changed} steps changed`)
  atlas.close()
  process.exit(0)
}



// BUILD

const fixes = await readJson(FIXES, {})
const found = await readJson(FOUND, {})
const places = await darkSkyPlaces()
const wikidata = await wikidataPlaces()
const save = () => writeFile(FOUND, `${JSON.stringify(sorted(found), null, 2)}\n`)

for (const [id, fix] of Object.entries(fixes)) {
  if (fix.latitude !== undefined && found[id]?.latitude !== undefined) delete found[id]
}

for (const place of places) {
  if (placePosition(place, { fixes, wikidata, found: {} }) || found[place.id]?.latitude !== undefined) continue

  const hit = (place.address && (await geocode(place.address))) || (await geocode(place.name))

  if (hit) {
    found[place.id] = { ...found[place.id], ...hit }
    await save()
  }
}

const written = []
const missing = []
const counts = { fix: 0, wikidata: 0, geocoder: 0 }

for (const place of places) {
  const position = placePosition(place, { fixes, wikidata, found })

  if (!position) {
    missing.push(place.name)
    continue
  }

  let { timeZone } = position

  if (!timeZone) {
    timeZone = await timeZoneAt(position)
    found[place.id] = { ...found[place.id], timeZone }
    await save()
  }

  const spot = roundedPlace(position.longitude, position.latitude, (lon, lat) => atlasStepAt(atlas, lon, lat))

  counts[position.from]++
  written.push({
    id: place.id,
    name: place.name,
    kind: place.kind,
    latitude: spot.latitude,
    longitude: spot.longitude,
    country: position.country,
    timeZone,
    year: place.year,
    website: place.website,
    darkSky: place.darkSky,
    step: spot.step,
  })
}

written.sort((a, b) => a.id.localeCompare(b.id))
await mkdir('src/map/places', { recursive: true })
await writeFile(OUT, `${JSON.stringify(withoutDeadLinks(written, new Set(await readJson(DEAD_LINKS, []))), null, 2)}\n`)

const kinds = Object.groupBy(written, place => place.kind)

console.log(`${written.length} certified places written to ${OUT}`)
console.log(Object.entries(kinds).map(([kind, list]) => `${kind}: ${list.length}`).join(', '))
console.log(`Positions: ${counts.fix} hand fixes, ${counts.wikidata} Wikidata, ${counts.geocoder} geocoder`)
const vague = written.filter(place => placePosition(place, { fixes, wikidata, found }).from === 'geocoder' && isVague(found[place.id]?.level))

if (vague.length) console.log(`Found only as a region's middle, check by hand (add to ${FIXES}):\n- ${vague.map(place => place.name).join('\n- ')}`)
if (missing.length) console.log(`Left out, no position yet (add to ${FIXES}):\n- ${missing.join('\n- ')}`)

atlas.close()
