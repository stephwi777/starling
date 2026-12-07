import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { applyFixes, areaHectares, keepPlace, labelPoint, osmKind, osmPlace, withParkNames, withoutDoubles } from './osm.mjs'
import { cellId } from '../../src/map/osmCells.js'



// HELPERS

const POINT = { type: 'Point', coordinates: [-90, 38] }

function feature(tags, geometry = POINT, type = 'node', id = 1) {
  return { type: 'Feature', geometry, properties: { '@type': type, '@id': id, ...tags } }
}

function square(metres, lat = 38, lon = -90) {
  const dLat = metres / 111320 / 2
  const dLon = metres / (111320 * Math.cos((lat * Math.PI) / 180)) / 2

  return { type: 'Polygon', coordinates: [[[lon - dLon, lat - dLat], [lon + dLon, lat - dLat], [lon + dLon, lat + dLat], [lon - dLon, lat + dLat], [lon - dLon, lat - dLat]]] }
}

function grid(points) {
  return points.map(([x, y]) => [-90 + x * 0.01, 38 + y * 0.01])
}

function inRing(ring, lon, lat) {
  let inside = false

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]

    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }

  return inside
}

function inside(shape, lon, lat) {
  const polygons = shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates

  return polygons.some(rings => rings.filter(ring => inRing(ring, lon, lat)).length % 2 === 1)
}

const cShape = { type: 'Polygon', coordinates: [grid([[0, 0], [3, 0], [3, 1], [1, 1], [1, 2], [3, 2], [3, 3], [0, 3], [0, 0]])] }
const bigPiece = { type: 'Polygon', coordinates: [grid([[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]])] }
const twoPieces = { type: 'MultiPolygon', coordinates: [[grid([[5, 0], [6, 0], [6, 1], [5, 1], [5, 0]])], bigPiece.coordinates] }

const hawnArea = { id: 'hawn-state-park-35n95w-w1', name: 'Hawn State Park', kind: 'state-park', latitude: 37.83, longitude: -90.24, area: 1900 }
const hawnPoint = { id: 'hawn-state-park-35n95w-n2', name: 'Hawn State Park', kind: 'local-park', latitude: 37.84, longitude: -90.23, area: 0 }
const otherHawnFarAway = { id: 'hawn-state-park-30n95w-w3', name: 'Hawn State Park', kind: 'local-park', latitude: 35.2, longitude: -91.5, area: 40 }
const bigBendOsm = { id: 'big-bend-national-park-25n105w-r4', name: 'Big Bend National Park', kind: 'national-park', latitude: 29.3, longitude: -103.2, area: 300000 }
const bigBendCertified = { id: 'big-bend-national-park', name: 'Big Bend National Park', kind: 'park', latitude: 29.25, longitude: -103.25 }



// KINDS

test('state parks, campgrounds, viewpoints, observatories and planetariums get their kinds', () => {
  expect(osmKind({ boundary: 'protected_area', protection_title: 'State Park' })).toBe('state-park')
  expect(osmKind({ leisure: 'park', designation: 'provincial_park' })).toBe('provincial-park')
  expect(osmKind({ boundary: 'national_park' })).toBe('national-park')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'National Forest' })).toBe('forest')
  expect(osmKind({ leisure: 'nature_reserve' })).toBe('reserve-area')
  expect(osmKind({ tourism: 'camp_site' })).toBe('campground')
  expect(osmKind({ tourism: 'viewpoint' })).toBe('viewpoint')
  expect(osmKind({ man_made: 'observatory' })).toBe('observatory')
  expect(osmKind({ amenity: 'planetarium' })).toBe('planetarium')
})

test('a provincial or state park drawn as a national park boundary keeps its real kind', () => {
  expect(osmKind({ boundary: 'national_park', 'source:type': 'Provincial Park' })).toBe('provincial-park')
  expect(osmKind({ boundary: 'national_park', protection_title: 'State Park' })).toBe('state-park')
  expect(osmKind({ boundary: 'national_park', protection_title: 'National Park' })).toBe('national-park')
  expect(osmKind({ boundary: 'national_park', name: 'The Anchorage Provincial Park' })).toBe('provincial-park')
  expect(osmKind({ boundary: 'national_park', name: 'Kanawha State Park' })).toBe('state-park')
  expect(osmKind({ boundary: 'national_park', name: 'Big Bend National Park' })).toBe('national-park')
})

test('a park’s own name never decides its kind', () => {
  expect(osmKind({ leisure: 'park', name: 'Forest Park' })).toBe('local-park')
})

test('an area named as a state forest is a forest even with no title, like Victoria’s', () => {
  expect(osmKind({ leisure: 'nature_reserve', name: 'Richardsons State Forest' })).toBe('forest')
  expect(osmKind({ leisure: 'park', name: 'Pureora State Forest Park' })).toBe('forest')
  expect(osmKind({ tourism: 'camp_site', name: 'Guttram State Forest' })).toBe('campground')
  expect(osmKind({ leisure: 'slipway', name: 'Worthington State Forest Boat Launch' })).toBeNull()
})

test('a national park known only by its title, like the UK and Australian ones, is a national park', () => {
  expect(osmKind({ boundary: 'protected_area', protection_title: 'national_park', designation: 'national_park' })).toBe('national-park')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'National Park', leisure: 'nature_reserve' })).toBe('national-park')
  expect(osmKind({ boundary: 'protected_area', designation: 'national_parkway' })).toBe('reserve-area')
})

test('areas of outstanding natural beauty, national landscapes and national scenic areas are protected landscapes', () => {
  expect(osmKind({ boundary: 'protected_area', designation: 'area_of_outstanding_natural_beauty' })).toBe('landscape')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'National Landscape' })).toBe('landscape')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'national_scenic_area', designation: 'national_scenic_area' })).toBe('landscape')
})

test('parks outside North America never read as state or provincial parks unless titled so', () => {
  expect(osmKind({ boundary: 'protected_area', protection_title: 'State Forest' })).toBe('forest')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'Forest Park' })).toBe('forest')
  expect(osmKind({ boundary: 'protected_area', designation: 'national_forest_for_wales' })).toBe('forest')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'Conservation Park' })).toBe('reserve-area')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'State Conservation Area' })).toBe('reserve-area')
  expect(osmKind({ leisure: 'park', designation: 'country_park' })).toBe('local-park')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'State Park' })).toBe('state-park')
})



// WHICH COUNT

test('unnamed, private, small, weather and radio features are left out', () => {
  expect(osmPlace(feature({ tourism: 'viewpoint' }))).toBeNull()
  expect(osmPlace(feature({ name: 'Back 40', leisure: 'park', access: 'private' }, square(1000)))).toBeNull()
  expect(osmPlace(feature({ name: 'Pocket Park', leisure: 'park' }, square(300)))).toBeNull()
  expect(osmPlace(feature({ name: 'Big Woods', leisure: 'nature_reserve' }, square(300)))).toBeNull()
  expect(osmPlace(feature({ name: 'Weather Station', man_made: 'observatory', 'observatory:type': 'meteorological' }))).toBeNull()
  expect(osmPlace(feature({ name: 'Dish', man_made: 'observatory', 'telescope:type': 'radio' }))).toBeNull()
  expect(osmPlace(feature({ name: 'Hawn State Park', boundary: 'protected_area', protection_title: 'State Park' }, square(2000))).kind).toBe('state-park')
})

test('names that are only a number, a site code or an agency are left out', () => {
  for (const name of ['90', 'B12', 'A-3', 'PS001', 'Campsite 3', 'Site 12', 'Loop B', 'Pad 4', 'BLM', 'USFS', 'WMA', 'State Trust', 'State Trust Land']) {
    expect(osmPlace(feature({ tourism: 'camp_site', name }))).toBeNull()
  }
  expect(osmPlace(feature({ tourism: 'camp_site', name: 'Loop Campground' }))).not.toBeNull()
  expect(osmPlace(feature({ tourism: 'viewpoint', name: 'Route 66 Overlook' }))).not.toBeNull()
})

test('names that only say a place has no name are left out', () => {
  for (const name of ['Unnamed WA12952 5(1)(h) Reserve', 'Unnamed (No.HA1342) Heritage Agreement', 'unnamed reserve', 'State Forest (Unnamed)', 'Unknown', 'Unknown Campsite']) {
    expect(osmPlace(feature({ leisure: 'nature_reserve', name }))).toBeNull()
  }
  expect(osmPlace(feature({ leisure: 'nature_reserve', name: 'Knowsley State Forest' }))).not.toBeNull()
})

test('real names that start with Unknown stay, while names starting with Unnamed are still left out', () => {
  for (const name of ['Unknown Lake Campground', 'Unknown Pond Campsite']) {
    expect(osmPlace(feature({ tourism: 'camp_site', name })).name).toBe(name)
  }
  for (const name of ['Unnamed Park', 'Unnamed Reserve R 31780', 'Unnamed WA30393 Other']) {
    expect(osmPlace(feature({ leisure: 'nature_reserve', name }))).toBeNull()
  }
})

test('a bare generic name is only kept on campgrounds and viewpoints, for naming after their park later', () => {
  for (const name of ['Campground', 'Viewpoint', 'Lookout', 'Car park', 'Scenic Overlook', 'Designated Campsite', 'Belvédère']) {
    expect(osmPlace(feature({ tourism: 'viewpoint', name })).name).toBe(name)
  }
  for (const [tags, name] of [[{ leisure: 'park' }, 'Park'], [{ leisure: 'nature_reserve' }, 'Nature Reserve'], [{ man_made: 'observatory' }, 'Observatory']]) {
    expect(osmPlace(feature({ ...tags, name }, square(1000)))).toBeNull()
  }
  expect(osmPlace(feature({ tourism: 'viewpoint', name: 'Inspiration Point' })).name).toBe('Inspiration Point')
})

test('a campground or viewpoint with a bare generic name takes the name of the park it sits in, or is left out', () => {
  const park = { id: 'kielder', name: 'Kielder Forest Park', kind: 'forest', latitude: 55.2, longitude: -2.5, area: 5000 }
  const wide = { id: 'northumberland', name: 'Northumberland National Park', kind: 'national-park', latitude: 55.2, longitude: -2.5, area: 100000 }
  const point = (id, name, kind, latitude, longitude) => ({ id, name, kind, latitude, longitude, area: 0 })
  const camp = point('camp', 'Campground', 'campground', 55.201, -2.5)
  const view = point('view', 'Lookout', 'viewpoint', 55.2, -2.501)
  const lost = point('lost', 'Viewpoint', 'viewpoint', 50, -4)
  const yank = point('yank', 'Campground', 'campground', 44.42, -110.59)
  const yellowstone = { id: 'yellowstone', name: 'Yellowstone National Park', kind: 'national-park', latitude: 44.42, longitude: -110.59, area: 900000 }
  const named = point('named', 'Kielder Campsite', 'campground', 55.2, -2.5)

  expect(withParkNames([wide, park, camp, view, lost, yellowstone, yank, named])).toEqual([
    wide,
    park,
    { ...camp, name: 'Kielder Forest Park campsite' },
    { ...view, name: 'Kielder Forest Park viewpoint' },
    yellowstone,
    { ...yank, name: 'Yellowstone National Park campground' },
    named,
  ])
})

test('names with no letters at all, like a dot, a number sign or a position, are left out', () => {
  for (const name of ['.', '#30', '(#12)', '10-09', '-23.823511,146.548059']) {
    expect(osmPlace(feature({ tourism: 'camp_site', name }))).toBeNull()
  }
  expect(osmPlace(feature({ tourism: 'viewpoint', name: 'Ōtepoti Lookout' }))).not.toBeNull()
})

test('private land and conservation easements are left out', () => {
  const big = square(1000)

  expect(osmPlace(feature({ boundary: 'protected_area', name: 'Grassland Reserve Program Easement #101' }, big, 'way'))).toBeNull()
  expect(osmPlace(feature({ boundary: 'protected_area', protection_title: 'Conservation Easement', name: 'Circle Pine Farm' }, big, 'way'))).toBeNull()
  expect(osmPlace(feature({ boundary: 'protected_area', ownership: 'private', name: 'Miller Woods' }, big, 'way'))).toBeNull()
  expect(osmPlace(feature({ boundary: 'protected_area', name: 'Miller Woods' }, big, 'way'))).not.toBeNull()
})

test('covenants, heritage agreements and private nature reserves on private land are left out', () => {
  const big = square(1000)

  expect(osmPlace(feature({ leisure: 'nature_reserve', name: 'Open Space Convenant' }, big, 'way'))).toBeNull()
  expect(osmPlace(feature({ leisure: 'nature_reserve', name: 'Smith Open Space Covenant' }, big, 'way'))).toBeNull()
  expect(osmPlace(feature({ leisure: 'nature_reserve', name: 'Scrub Hill Heritage Agreement' }, big, 'way'))).toBeNull()
  expect(osmPlace(feature({ leisure: 'nature_reserve', name: 'Bushy Private Nature Reserve' }, big, 'way'))).toBeNull()
})

test('protected areas out at sea are left out, but a park named for the sea stays', () => {
  expect(osmPlace(feature({ name: 'Loch Sween Marine Protected Area', boundary: 'protected_area', protection_title: 'Marine Protected Area', leisure: 'nature_reserve' }, square(5000)))).toBeNull()
  expect(osmPlace(feature({ name: 'Poole Rocks Marine Conservation Zone', boundary: 'protected_area', designation: 'Marine Conservation Zone' }, square(5000)))).toBeNull()
  expect(osmPlace(feature({ name: 'Point Lobos State Marine Reserve', boundary: 'protected_area', protection_title: 'State Marine Reserve' }, square(5000)))).toBeNull()
  expect(osmPlace(feature({ name: 'Smuggler Cove Marine Provincial Park', boundary: 'protected_area', protection_title: 'Provincial Park' }, square(5000)))?.kind).toBe('provincial-park')
  expect(osmPlace(feature({ name: 'Sucia Island Marine State Park', boundary: 'protected_area', protection_title: 'Marine State Park' }, square(5000)))?.kind).toBe('state-park')
  expect(osmPlace(feature({ name: 'Sawmill Bay State Marine Park', boundary: 'protected_area', protection_title: 'State Marine Park' }, square(5000)))?.kind).toBe('reserve-area')
  expect(osmPlace(feature({ name: 'Wilsons Promontory Marine National Park', boundary: 'protected_area', designation: 'Marine National Park' }, square(5000)))).toBeNull()
  expect(osmPlace(feature({ name: 'Ningaloo National Park Zone', boundary: 'protected_area', protection_title: 'National Park Zone' }, square(5000)))).toBeNull()
  expect(osmPlace(feature({ name: 'Horton Falls National Park', boundary: 'protected_area', protection_title: 'CCA Zone 1 National Park' }, square(5000)))?.kind).toBe('national-park')
})

test('campgrounds, viewpoints and astronomical observatories count at any size', () => {
  expect(osmPlace(feature({ name: 'Pine Loop', tourism: 'camp_site' }, square(100))).kind).toBe('campground')
  expect(osmPlace(feature({ name: 'Bluff View', tourism: 'viewpoint' })).kind).toBe('viewpoint')
  expect(osmPlace(feature({ name: 'Hill Observatory', man_made: 'observatory', 'observatory:type': 'astronomical' })).kind).toBe('observatory')
})

test('a park mapped as a single point is kept, since it can’t be measured', () => {
  expect(osmPlace(feature({ name: 'Lone Pine Park', leisure: 'park' })).kind).toBe('local-park')
})

test('a place keeps its own website, and nothing that isn’t a web address', () => {
  expect(osmPlace(feature({ name: 'Bluff View', tourism: 'viewpoint', website: 'https://example.org/bluff' })).website).toBe('https://example.org/bluff')
  expect(osmPlace(feature({ name: 'Bluff View', tourism: 'viewpoint', 'contact:website': 'https://example.org' })).website).toBe('https://example.org')
  expect(osmPlace(feature({ name: 'Bluff View', tourism: 'viewpoint', website: 'call ahead' })).website).toBeUndefined()
})



// SHAPES

test('an area is measured in hectares on the ground', () => {
  expect(areaHectares(square(1000))).toBeCloseTo(100, 0)
  expect(areaHectares(POINT)).toBe(0)
})

test('a C-shaped place gets a point inside it, not in the gap', () => {
  const [lon, lat] = labelPoint(cShape)

  expect(inside(cShape, lon, lat)).toBe(true)
})

test('a place in pieces gets its point in the biggest piece', () => {
  expect(inside(bigPiece, ...labelPoint(twoPieces))).toBe(true)
})

test('a plain square’s point is its middle', () => {
  const [lon, lat] = labelPoint(square(1000))

  expect(lon).toBeCloseTo(-90, 6)
  expect(lat).toBeCloseTo(38, 6)
})



// IDS

test('squares are named by their south-west corner', () => {
  expect(cellId(37.8, -90.2)).toBe('35n95w')
  expect(cellId(-12, 3)).toBe('15s0e')
  expect(cellId(45, -75)).toBe('45n75w')
})

test('ids carry the name, the square and the OSM object', () => {
  expect(osmPlace(feature({ name: 'Hawn State Park', boundary: 'protected_area', protection_title: 'State Park' }, square(2000, 37.83, -90.24), 'way', 33166421)).id).toBe('hawn-state-park-35n95w-w33166421')
})



// DOUBLES

test('a park drawn twice is one place, and certified places aren’t repeated', () => {
  const kept = withoutDoubles([hawnArea, hawnPoint, otherHawnFarAway, bigBendOsm], [bigBendCertified])

  expect(kept.map(place => place.id)).toEqual([hawnArea.id, otherHawnFarAway.id])
})

test('a park in many pieces is one place, even when its pieces chain far apart', () => {
  const pieces = [0, 0.4, 0.8, 1.2].map((step, i) => ({ id: `piece-${i}`, name: 'Algonquin Provincial Park', kind: 'provincial-park', latitude: 45.5 + step, longitude: -78.4, area: 1000 - i }))
  const elsewhere = { ...pieces[0], id: 'elsewhere', latitude: 49.5, area: 10 }

  expect(withoutDoubles([...pieces, elsewhere], []).map(place => place.id)).toEqual(['piece-0', 'elsewhere'])
})

test('single campsites inside a bigger campground are left out', () => {
  const campground = { id: 'hawn-campground', name: 'Hawn Campground', kind: 'campground', latitude: 37.83, longitude: -90.24, area: 6 }
  const site = { id: 'quail-nest', name: 'Quail Nest', kind: 'campground', latitude: 37.8305, longitude: -90.2405, area: 0 }
  const farSite = { ...site, id: 'far-camp', name: 'River Camp', latitude: 37.9 }

  expect(withoutDoubles([campground, site, farSite], []).map(place => place.id)).toEqual(['hawn-campground', 'far-camp'])
})

test('single campsites mapped as their own campgrounds collapse into one, keeping the one named for its park', () => {
  const park = { id: 'beaver-dam-park', name: 'Beaver Dam State Park', kind: 'state-park', latitude: 39.2116, longitude: -89.9779, area: 300 }
  const site = (id, name, north) => ({ id, name, kind: 'campground', latitude: 39.2116 + north, longitude: -89.9779, area: 0 })
  const sites = [site('quail', 'Quail Nest', 0.004), site('den', 'Beaver den', 0.0037), site('main', 'Beaver Dam', 0.002), site('tent', 'Tent Camping', 0.005)]
  const farCamp = site('far', 'Lakeside Campground', 0.05)

  expect(withoutDoubles([park, ...sites, farCamp], []).map(place => place.id)).toEqual(['beaver-dam-park', 'main', 'far'])
})

test('among campsites with no park name, one with a website or called a campground stays', () => {
  const site = (id, name, east, extra = {}) => ({ id, name, kind: 'campground', latitude: 40, longitude: -100 + east, area: 0, ...extra })

  expect(withoutDoubles([site('a', 'Loop Sites', 0), site('b', 'Pine Campground', 0.003)], []).map(place => place.id)).toEqual(['b'])
  expect(withoutDoubles([site('a', 'Pine Campground', 0), site('b', 'Loop Sites', 0.003, { website: 'https://x.org' })], []).map(place => place.id)).toEqual(['b'])
})

test('different kinds with one name, like a park and its campground, both stay', () => {
  const camp = { ...hawnPoint, id: 'camp', kind: 'campground' }

  expect(withoutDoubles([hawnArea, camp], []).map(place => place.id)).toEqual([hawnArea.id, 'camp'])
})



// DARK ENOUGH

test('dark parks count, bright ones only with star nights, observatories always', () => {
  expect(keepPlace({ id: 'a', kind: 'state-park', step: 3 }, new Set())).toBe(true)
  expect(keepPlace({ id: 'b', kind: 'local-park', step: 6 }, new Set())).toBe(false)
  expect(keepPlace({ id: 'b', kind: 'local-park', step: 6 }, new Set(['b']))).toBe(true)
  expect(keepPlace({ id: 'c', kind: 'campground', step: null }, new Set())).toBe(false)
  expect(keepPlace({ id: 'd', kind: 'planetarium', step: 9 }, new Set())).toBe(true)
})



// HAND FIXES

const VIEWING = { id: 'dark-sky-viewing-area-40n80w-n6210489917', name: 'Dark Sky Viewing Area', kind: 'observatory', latitude: 44.5593, longitude: -77.1169, source: 'osm', area: 0 }

test('an edit fix renames a place and can change its kind, keeping its id and position', () => {
  const [fixed] = applyFixes([VIEWING], { edit: { [VIEWING.id]: { name: 'Lennox and Addington Dark Sky Viewing Area', kind: 'viewpoint' } } })

  expect(fixed).toEqual({ ...VIEWING, name: 'Lennox and Addington Dark Sky Viewing Area', kind: 'viewpoint' })
})

test('drop, move and add fixes still work beside edits', () => {
  const other = { ...VIEWING, id: 'other-40n80w-n1', name: 'Other' }
  const fixed = applyFixes([VIEWING, other], {
    drop: [other.id],
    move: { [VIEWING.id]: [45.2, -77.4] },
    add: [{ name: 'Hand Place', kind: 'viewpoint', latitude: 44, longitude: -78 }],
  })

  expect(fixed.map(place => place.id)).toEqual([`dark-sky-viewing-area-${cellId(45.2, -77.4)}-n6210489917`, `hand-place-${cellId(44, -78)}-hand`])
  expect(fixed[1]).toMatchObject({ source: 'osm', area: 0, added: true })
})

test('the Mayo Dark Sky Park fixes are kept for future builds and already applied to the built places', () => {
  const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
  const fixes = read('./osm-fixes.json')
  const cell = read('../../public/places/osm/50n10w.json').places
  const parks = read('../../public/places/osm/parks.json')
  const gone = ['healy-s-bar-50n10w-w1206613662', 'wild-nephin-wilderness-50n10w-n8035495186']
  const bothy = 'north-of-bothy-50n10w-n13522509630'

  expect(fixes.drop).toEqual(expect.arrayContaining(gone))
  expect(fixes.edit[bothy]).toEqual({ name: 'Campsite north of the bothy' })
  expect(cell.filter(place => gone.includes(place.id))).toEqual([])
  expect(JSON.stringify(parks)).not.toMatch(/healy-s-bar|wild-nephin-wilderness/)
  expect(cell.find(place => place.id === bothy)).toMatchObject({ name: 'Campsite north of the bothy', kind: 'campground' })
})
