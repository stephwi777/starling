import { readFileSync, writeFileSync } from 'node:fs'
import { geoArea, geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'



// SETTINGS

const root = new URL('../', import.meta.url).pathname
const BOX = [[-105, 56], [35, -30]]
const MIN_STEP = 1.4
const MIN_AREA = 30

const DARK = { 'Natural Bridges': [-110, 37.6], 'Big Bend': [-103.2, 29.3], Amazon: [-63, -6], Alqueva: [-7.5, 38.3], Sahara: [10, 24], Namib: [13, -15] }
const CITIES = { 'New York': [-74, 40.7], Mexico: [-99.1, 19.4], Bogota: [-74.1, 4.7], Salvador: [-38.5, -13], Lagos: [3.4, 6.5], Cairo: [31.2, 30] }



// LAND

const topo = JSON.parse(readFileSync(`${root}node_modules/world-atlas/land-110m.json`, 'utf8'))
const polys = feature(topo, topo.objects.land).features[0].geometry.coordinates
const land = { type: 'MultiPolygon', coordinates: polys.filter(p => Math.max(...p[0].map(c => c[1])) > -60 && geoArea({ type: 'Polygon', coordinates: p }) > 0.00015) }
const corners = [BOX[0], BOX[1], [BOX[0][0], BOX[1][1]], [BOX[1][0], BOX[0][1]]]
const projection = geoNaturalEarth1().fitExtent([[0, 0], [320, 200]], { type: 'MultiPoint', coordinates: corners }).clipExtent([[-4, -4], [324, 204]])

function ringArea(points) {
  return Math.abs(points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length]

    return sum + x * ny - nx * y
  }, 0)) / 2
}

function thin(ring) {
  const kept = [ring[0]]

  for (const point of ring.slice(1)) {
    const last = kept.at(-1)

    if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= MIN_STEP) kept.push(point)
  }

  return kept
}

const rings = geoPath(projection)(land).split('M').filter(Boolean).map(part => part.replace(/Z$/, '').split('L').map(pair => pair.split(',').map(Number)))
const path = rings.map(thin).filter(ring => ring.length > 2 && ringArea(ring) >= MIN_AREA).map(ring => `M${ring.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L')}Z`).join('')

const at = set => Object.values(set).map(ll => projection(ll).map(v => Math.round(v)))



// WRITE

writeFileSync(`${root}src/components/tools/mapTile.js`, `// SHAPES\n\nexport const LAND = '${path}'\n\nexport const DARK_PLACES = ${JSON.stringify(at(DARK))}\n\nexport const CITY_GLOWS = ${JSON.stringify(at(CITIES))}\n`)
console.log(path.length)
