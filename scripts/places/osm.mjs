import { cellId } from '../../src/map/osmCells.js'
import { DARK } from '../../src/map/darkScale.js'
import { kindWord } from '../../src/map/placeWords.js'
import { nameKey, placeId } from './certified.mjs'



// SETTINGS

const MIN_HECTARES = 20
const SAME_PLACE_KM = 5
const SAME_AREA_KM = 50
const SITE_MARGIN_KM = 0.1
const CAMPSITE_KM = 0.6
const CAMPSITE_CELL = 0.02
const CERTIFIED_KM = 50
const EARTH_KM = 6371
const METRES_PER_DEGREE = 111320

const AREA_KINDS = new Set(['national-park', 'state-park', 'provincial-park', 'local-park', 'reserve-area', 'forest', 'landscape'])

const GROUPS = {
  campground: 'camp',
  viewpoint: 'view',
  observatory: 'dome',
  planetarium: 'dome',
}

const TITLES = [
  [/state park/, 'state-park'],
  [/provincial park/, 'provincial-park'],
  [/forest/, 'forest'],
  [/national park\b/, 'national-park'],
  [/area of outstanding natural beauty|national landscape|national scenic area/, 'landscape'],
]

const OSM_TYPES = { node: 'n', way: 'w', relation: 'r' }

const PLACEHOLDERS = [
  /^[a-z]{0,2}-?\d+[a-z]?$/i,
  /^(camp ?site|site|loop|pad|spot|pitch|lot)\s*#?\s*[\w-]{1,4}$/i,
  /^(blm|usfs|wma|state trust( land)?)$/i,
  /\(unnamed\)/i,
  /^[^\p{L}]*$/u,
]

const FILLER = new Set(['park', 'reserve', 'nature', 'conservation', 'national', 'state', 'forest', 'campground', 'campsite', 'camp', 'site', 'camping', 'viewpoint', 'lookout', 'overlook', 'area', 'heritage', 'agreement'])
const GENERIC = /^(the )?((scenic|designated|dispersed|primitive|group|family|tent|free|wild|walk-in|hike-in|rustic|overflow|public|backcountry|horse|equestrian) )*(camp|camping|camp ?grounds?|camp ?sites?|caravan park|view ?point|view|vista( point)?|lookout( point)?|overlook|belv[eé]d[eè]re|observation (deck|platform|point|tower)|viewing (platform|area|point)|bench|pull ?out|car ?park|parking( area| lot)?|picnic (area|site)|rest area|observatory|planetarium|park|reserve|nature reserve|forest)$/i
const RENAMED_KINDS = new Set(['campground', 'viewpoint'])

const PRIVATE_NAMES = /easement|open space con?venant|heritage agreement|private nature reserve/i
const AT_SEA = /\bmarine\b|\bpark zone\b/
const SHORE_PARKS = /\b(state|provincial)\b.*\bpark\b/



// KINDS

function title(tags) {
  return `${tags.protection_title ?? ''} ${tags.designation ?? ''} ${tags['source:type'] ?? ''}`.replace(/_/g, ' ').toLowerCase()
}

export function osmKind(tags) {
  if (tags.amenity === 'planetarium') return 'planetarium'
  if (tags.man_made === 'observatory') return 'observatory'
  if (tags.tourism === 'camp_site') return 'campground'
  if (tags.tourism === 'viewpoint') return 'viewpoint'

  const named = TITLES.find(([pattern]) => pattern.test(title(tags)))

  if (named) return named[1]
  if (tags.boundary === 'national_park') {
    const ownName = TITLES.slice(0, 2).find(([pattern]) => pattern.test((tags.name ?? '').toLowerCase()))

    return ownName ? ownName[1] : 'national-park'
  }

  const plain = tags.leisure === 'park' ? 'local-park' : tags.boundary === 'protected_area' || tags.leisure === 'nature_reserve' ? 'reserve-area' : null

  return plain && /\bstate forest\b/i.test(tags.name ?? '') ? 'forest' : plain
}

function kindGroup(kind) {
  return GROUPS[kind] ?? 'outdoors'
}



// SHAPES

function polygons(geometry) {
  if (geometry.type === 'Polygon') return [geometry.coordinates]
  if (geometry.type === 'MultiPolygon') return geometry.coordinates

  return []
}

function ringArea(ring, scale) {
  let sum = 0

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j][0] * scale * ring[i][1] - ring[i][0] * scale * ring[j][1]

  return Math.abs(sum) / 2
}

function polygonArea(rings, scale) {
  return rings.reduce((total, ring, i) => total + (i ? -1 : 1) * ringArea(ring, scale), 0)
}

function scaleAt(geometry) {
  const lats = polygons(geometry).flatMap(rings => rings[0].map(([, lat]) => lat))
  const middle = lats.reduce((sum, lat) => sum + lat, 0) / (lats.length || 1)

  return Math.cos((middle * Math.PI) / 180)
}

export function areaHectares(geometry) {
  const scale = scaleAt(geometry)
  const degrees = polygons(geometry).reduce((total, rings) => total + polygonArea(rings, scale), 0)

  return (degrees * METRES_PER_DEGREE ** 2) / 10000
}

function centroid(ring) {
  let [x, y, twice] = [0, 0, 0]

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]

    x += (ring[j][0] + ring[i][0]) * cross
    y += (ring[j][1] + ring[i][1]) * cross
    twice += cross
  }

  return twice ? [x / (3 * twice), y / (3 * twice)] : ring[0]
}

function inRings(rings, [lon, lat]) {
  let inside = false

  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]
      const [xj, yj] = ring[j]

      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
    }
  }

  return inside
}

function across(rings, lat) {
  const crossings = rings.flatMap(ring => ring.slice(1).flatMap((end, i) => {
    const start = ring[i]

    if (start[1] > lat === end[1] > lat) return []

    return [start[0] + ((end[0] - start[0]) * (lat - start[1])) / (end[1] - start[1])]
  })).sort((a, b) => a - b)

  let best = null

  for (let i = 0; i + 1 < crossings.length; i += 2) {
    if (!best || crossings[i + 1] - crossings[i] > best[1] - best[0]) best = [crossings[i], crossings[i + 1]]
  }

  return best
}

export function labelPoint(geometry) {
  if (geometry.type === 'Point') return geometry.coordinates

  const scale = scaleAt(geometry)
  const rings = polygons(geometry).reduce((big, each) => (polygonArea(each, scale) > polygonArea(big, scale) ? each : big))
  const middle = centroid(rings[0])

  if (inRings(rings, middle)) return middle

  const stretch = across(rings, middle[1])

  return stretch ? [(stretch[0] + stretch[1]) / 2, middle[1]] : rings[0][0]
}



// PLACES

function website(tags) {
  const link = tags.website ?? tags['contact:website'] ?? tags.url

  return link && /^https?:\/\/[^\s]+\.[a-z]{2,}/i.test(link.trim()) ? link.trim() : undefined
}

function saysNoName(name) {
  const [first, ...rest] = name.toLowerCase().split(/\s+/)

  if (first === 'unnamed') return true

  return first === 'unknown' && rest.every(word => /\d/.test(word) || FILLER.has(word.replace(/[^\p{L}]/gu, '')))
}

export function isGeneric(name) {
  return GENERIC.test(name.trim())
}

function counts(tags, kind, area) {
  const name = tags.name?.trim()

  if (!name || PLACEHOLDERS.some(pattern => pattern.test(name)) || saysNoName(name)) return false
  if (isGeneric(name) && !RENAMED_KINDS.has(kind)) return false
  if (tags.access === 'private' || tags.access === 'no' || tags.ownership === 'private') return false
  if (PRIVATE_NAMES.test(`${name} ${title(tags)}`)) return false
  if (AT_SEA.test(title(tags)) && !SHORE_PARKS.test(title(tags))) return false
  if (kind === 'observatory' && tags['observatory:type'] && tags['observatory:type'] !== 'astronomical') return false
  if (kind === 'observatory' && tags['telescope:type'] === 'radio') return false

  return !(AREA_KINDS.has(kind) && area > 0 && area < MIN_HECTARES)
}

export function osmPlace(feature) {
  const { '@type': type, '@id': osmId, ...tags } = feature.properties
  const kind = osmKind(tags)

  if (!kind) return null

  const area = areaHectares(feature.geometry)

  if (!counts(tags, kind, area)) return null

  const name = tags.name.trim()
  const [longitude, latitude] = labelPoint(feature.geometry)
  const link = website(tags)

  return {
    id: `${placeId(name)}-${cellId(latitude, longitude)}-${OSM_TYPES[type]}${osmId}`,
    name,
    kind,
    latitude,
    longitude,
    ...(link && { website: link }),
    source: 'osm',
    area: Math.round(area),
  }
}



// DOUBLES

function km(a, b) {
  const rad = Math.PI / 180
  const dLat = (b.latitude - a.latitude) * rad
  const dLon = (b.longitude - a.longitude) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2

  return 2 * EARTH_KM * Math.asin(Math.sqrt(h))
}

function reach(camp) {
  return Math.sqrt((camp.area * 10000) / Math.PI) / 1000 + SITE_MARGIN_KM
}

function sameName(a, b) {
  return a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))
}

function folded(name) {
  return nameKey(name).replace(/^the /, '')
}

function campRank(camp, areas) {
  const named = areas.some(area => km(area, camp) <= reach(area) && sameName(folded(area.name), folded(camp.name)))

  return (named ? 0 : 4) + (camp.website ? 0 : 2) + (/campground/i.test(camp.name) ? 0 : 1)
}

function campCell(camp, dLat = 0, dLon = 0) {
  return `${Math.floor(camp.latitude / CAMPSITE_CELL) + dLat},${Math.floor(camp.longitude / CAMPSITE_CELL) + dLon}`
}

function withoutCampsites(places) {
  const areas = places.filter(place => AREA_KINDS.has(place.kind) && place.area)
  const points = places.filter(place => place.kind === 'campground' && !place.area)
  const cells = new Map()
  const kept = new Set()
  const dropped = new Set()

  for (const camp of points) cells.set(campCell(camp), [...(cells.get(campCell(camp)) ?? []), camp])

  const ranked = points.map(camp => ({ camp, rank: campRank(camp, areas) })).sort((a, b) => a.rank - b.rank)

  for (const { camp } of ranked) {
    if (dropped.has(camp)) continue

    kept.add(camp)

    for (const dLat of [-1, 0, 1]) {
      for (const dLon of [-1, 0, 1]) {
        for (const other of cells.get(campCell(camp, dLat, dLon)) ?? []) {
          if (!kept.has(other) && km(camp, other) <= CAMPSITE_KM) dropped.add(other)
        }
      }
    }
  }

  return places.filter(place => !dropped.has(place))
}

export function withoutDoubles(places, certified) {
  const certifiedKeys = certified.map(place => ({ place, key: folded(place.name) }))
  const kept = new Map()
  const keep = new Set()
  const campAreas = []

  const biggestFirst = [...places].sort((a, b) => (b.area ?? 0) - (a.area ?? 0))

  for (const place of biggestFirst) {
    const name = folded(place.name)

    if (kindGroup(place.kind) !== 'dome' && certifiedKeys.some(each => sameName(each.key, name) && km(each.place, place) <= CERTIFIED_KM)) continue

    if (place.kind === 'campground' && !place.area && campAreas.some(camp => km(camp, place) <= reach(camp))) continue

    const key = `${kindGroup(place.kind)} ${name}`
    const twins = kept.get(key) ?? []
    const link = AREA_KINDS.has(place.kind) ? SAME_AREA_KM : SAME_PLACE_KM
    const joins = twins.some(twin => km(twin, place) <= link)

    twins.push(place)
    kept.set(key, twins)

    if (joins) continue

    keep.add(place)
    if (place.kind === 'campground' && place.area) campAreas.push(place)
  }

  return withoutCampsites(places.filter(place => keep.has(place)))
}



// PARK NAMES

export function withParkNames(places) {
  const areas = places.filter(place => AREA_KINDS.has(place.kind) && place.area && !isGeneric(place.name))

  return places.flatMap(place => {
    if (place.added || !RENAMED_KINDS.has(place.kind) || !isGeneric(place.name)) return [place]

    const park = areas.filter(area => Math.abs(area.latitude - place.latitude) * 111 <= reach(area) && km(area, place) <= reach(area)).sort((a, b) => a.area - b.area)[0]

    return park ? [{ ...place, name: `${park.name} ${kindWord(place.kind, place).toLowerCase()}` }] : []
  })
}



// HAND FIXES

function moved(place, [latitude, longitude]) {
  const id = place.id.replace(/-\d+[ns]\d+[ew]-([nwr]\d+)$/, `-${cellId(latitude, longitude)}-$1`)

  return { ...place, id, latitude, longitude }
}

function added(place) {
  return { ...place, id: place.id ?? `${placeId(place.name)}-${cellId(place.latitude, place.longitude)}-hand`, source: 'osm', area: place.area ?? 0, added: true }
}

export function applyFixes(places, fixes) {
  const dropped = new Set(fixes.drop ?? [])
  const moves = fixes.move ?? {}
  const edits = fixes.edit ?? {}
  const fixed = places
    .filter(place => !dropped.has(place.id))
    .map(place => ({ ...place, ...edits[place.id] }))
    .map(place => (moves[place.id] ? moved(place, moves[place.id]) : place))

  return [...fixed, ...(fixes.add ?? []).map(added)]
}



// DARK ENOUGH

export function keepPlace(place, starNightIds) {
  if (kindGroup(place.kind) === 'dome') return true

  return (place.step !== null && place.step !== undefined && place.step <= DARK) || starNightIds.has(place.id)
}
