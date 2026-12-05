import { readFileSync, writeFileSync } from 'node:fs'
import { geoContains, geoNaturalEarth1, geoConicEqualArea, geoPath, geoArea } from 'd3-geo'
import { feature } from 'topojson-client'

const root = '/Users/stephaniewilson/astronomy-project/'
const topo = JSON.parse(readFileSync(root + 'node_modules/world-atlas/land-110m.json', 'utf8'))
const land = feature(topo, topo.objects.land)
const polys = land.features[0].geometry.coordinates
const noIce = { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: polys.filter(p => Math.max(...p[0].map(c => c[1])) > -60 && geoArea({ type: 'Polygon', coordinates: p }) > 0.00015) } }

const round = d => d.replace(/\d+\.\d+/g, n => (+n).toFixed(1))

const world = geoNaturalEarth1().fitExtent([[14, 30], [306, 176]], noIce)
const worldPath = round(geoPath(world)(noIce))

const grid = []
for (let y = 32; y <= 176; y += 6.5) {
  for (let x = 14; x <= 306; x += 6.5) {
    const ll = world.invert([x, y])
    if (ll && geoContains(noIce, ll)) grid.push([+x.toFixed(1), +y.toFixed(1)])
  }
}

const DARK = { 'Big Bend': [-103.2, 29.3], Jasper: [-117.9, 52.9], 'Natural Bridges': [-110, 37.6], 'Cherry Springs': [-77.8, 41.7], Elqui: [-70.6, -30.1], NamibRand: [16, -25], Aoraki: [170.1, -44], Kerry: [-10, 51.9], Westhavelland: [12.3, 52.7], Warrumbungle: [149, -31.3], 'Pic du Midi': [0.1, 42.9], Alqueva: [-7.5, 38.3], 'Mont-Megantic': [-71.1, 45.5], Rhön: [10, 50.4], Iriomote: [123.8, 24.3], 'Gobi': [106, 43], Atacama: [-68, -23] }
const CITIES = { 'New York': [-74, 40.7], 'Los Angeles': [-118.2, 34], London: [-0.1, 51.5], Paris: [2.3, 48.9], Tokyo: [139.7, 35.7], Delhi: [77.2, 28.6], Cairo: [31.2, 30], 'São Paulo': [-46.6, -23.5], Lagos: [3.4, 6.5], Shanghai: [121.5, 31.2], Mexico: [-99.1, 19.4], Chicago: [-87.6, 41.9], Sydney: [151.2, -33.9], Moscow: [37.6, 55.8] }
const at = (proj, set) => Object.fromEntries(Object.entries(set).map(([k, ll]) => [k, proj(ll).map(v => +v.toFixed(1))]))

const na = geoConicEqualArea().parallels([29.5, 45.5]).rotate([100, 0]).center([0, 45])
const naClip = { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: polys.filter(p => { const lons = p[0].map(c => c[0]); const lats = p[0].map(c => c[1]); return Math.min(...lons) < -50 && Math.max(...lons) < -20 && Math.max(...lats) > 5 && Math.min(...lats) < 75 }) } }
na.fitExtent([[40, 14], [290, 186]], { type: 'MultiPoint', coordinates: [[-166, 66], [-56, 52], [-112, 22], [-80, 8], [-95, 72], [-140, 70]] })
na.clipExtent([[-4, -4], [324, 204]])
const naPath = round(geoPath(na)(naClip))

writeFileSync(root + 'mockups/tool-map-tile-shapes.js', `// SHAPES\n\nexport const WORLD = '${worldPath}'\n\nexport const GRID = ${JSON.stringify(grid)}\n\nexport const WORLD_DARK = ${JSON.stringify(at(world, DARK))}\n\nexport const WORLD_CITIES = ${JSON.stringify(at(world, CITIES))}\n\nexport const NORTH_AMERICA = '${naPath}'\n\nexport const NA_DARK = ${JSON.stringify(at(na, { 'Big Bend': [-103.2, 29.3], Jasper: [-117.9, 52.9], 'Natural Bridges': [-110, 37.6], 'Cherry Springs': [-77.8, 41.7], 'Mont-Megantic': [-71.1, 45.5], Headlands: [-84.8, 45.8], 'Death Valley': [-117, 36.5] }))}\n\nexport const NA_CITIES = ${JSON.stringify(at(na, { 'New York': [-74, 40.7], 'Los Angeles': [-118.2, 34], Chicago: [-87.6, 41.9], Toronto: [-79.4, 43.7], Houston: [-95.4, 29.8], Atlanta: [-84.4, 33.7], Seattle: [-122.3, 47.6], Denver: [-105, 39.7] }))}\n`)
console.log(worldPath.length, grid.length, naPath.length)

const ZOOMS = [
  { letter: 'N1', box: [[-128, 62], [150, -42]] },
  { letter: 'N2', box: [[-122, 58], [62, -38]] },
  { letter: 'N3', box: [[-105, 56], [35, -30]] },
]

const zooms = ZOOMS.map(({ letter, box }) => {
  const proj = geoNaturalEarth1().fitExtent([[0, 0], [320, 200]], { type: 'MultiPoint', coordinates: [box[0], box[1], [box[0][0], box[1][1]], [box[1][0], box[0][1]]] }).clipExtent([[-4, -4], [324, 204]])
  const inside = set => Object.fromEntries(Object.entries(at(proj, set)).filter(([, [x, y]]) => x > 10 && x < 310 && y > 10 && y < 190))

  return { letter, land: round(geoPath(proj)(noIce)), dark: inside(DARK), cities: inside(CITIES) }
})

writeFileSync(root + 'mockups/tool-map-tile-shapes.js', readFileSync(root + 'mockups/tool-map-tile-shapes.js', 'utf8') + `\nexport const ZOOMED = ${JSON.stringify(zooms)}\n`)
console.log(zooms.map(z => [z.letter, z.land.length, Object.keys(z.dark).length, Object.keys(z.cities).length]))
