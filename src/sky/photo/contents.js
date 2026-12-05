import * as Astronomy from 'astronomy-engine'
import { SKY_DEEP, SKY_SHAPES, SKY_STARS } from '../catalog/sky.js'
import { properName } from './answer.js'
import { fieldOf, skyToPixel } from './wcs.js'



// SETTINGS

const CLOSE_WIDTH = 10
const STAR_MAG = 3.5
const DEEP_MAG = 6
const LINE_GAP = 14
const LABEL_LIFT = 30
const CLOSE_STAR_HINT = 'A star with its own name, in your photo.'
const CLOSE_DEEP_HINT = 'A faint cloud or galaxy that telescopes show.'

const BODIES = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Moon']

const PLANET_LINES = {
  Mercury: 'The smallest planet, always near the Sun.',
  Venus: 'The brightest planet, wrapped in clouds.',
  Mars: 'The red planet. Notice its rusty color in your photo!',
  Jupiter: 'The biggest planet. Binoculars show its moons.',
  Saturn: 'The ringed planet. A small telescope shows the rings.',
  Moon: 'Our Moon. Its bright glow hides faint stars nearby.',
}



// HELPERS

function isInside(wcs, point) {
  return point !== null && point.x >= 0 && point.x < wcs.width && point.y >= 0 && point.y < wcs.height
}

function place(wcs, raHours, dec) {
  return skyToPixel(wcs, raHours * 15, dec)
}

function trimmed(a, b, gap) {
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const cut = Math.min(gap, length / 3)
  const ux = (b.x - a.x) / length
  const uy = (b.y - a.y) / length

  return `M${(a.x + ux * cut).toFixed(1)} ${(a.y + uy * cut).toFixed(1)}L${(b.x - ux * cut).toFixed(1)} ${(b.y - uy * cut).toFixed(1)}`
}

function byMag(a, b) {
  return (a.mag ?? Infinity) - (b.mag ?? Infinity)
}



// CONSTELLATIONS

function shapeIn(wcs, constellation) {
  const gap = LINE_GAP * wcs.width / 1600
  const paths = []
  const seen = []
  let length = 0

  for (const line of constellation.lines) {
    const points = line.map(([ra, dec]) => place(wcs, ra, dec))
    let path = ''

    for (let index = 1; index < points.length; index += 1) {
      const a = points[index - 1]
      const b = points[index]
      if (!isInside(wcs, a) || !isInside(wcs, b)) continue

      path += trimmed(a, b, gap)
      length += Math.hypot(b.x - a.x, b.y - a.y)
    }

    if (path) paths.push(path)
    seen.push(...points.filter((point) => isInside(wcs, point)))
  }

  if (!paths.length) return null

  let point = place(wcs, constellation.ra, constellation.dec)
  if (!isInside(wcs, point)) {
    const x = seen.reduce((sum, item) => sum + item.x, 0) / seen.length
    const y = seen.reduce((sum, item) => sum + item.y, 0) / seen.length
    point = { x, y: y - LABEL_LIFT }
  }

  return { id: constellation.id, name: constellation.name, hint: constellation.hint, paths, point, length, rank: constellation.rank }
}

function constellationsIn(wcs) {
  return SKY_SHAPES
    .filter((shape) => shape.group === 'constellation')
    .map((shape) => shapeIn(wcs, shape))
    .filter((shape) => shape !== null)
    .sort((a, b) => b.length - a.length)
}



// STARS

function starsIn(wcs, annotations, close, isBright) {
  const stars = []

  for (const star of SKY_STARS) {
    if (!close && star.mag > STAR_MAG) continue

    const point = place(wcs, star.ra, star.dec)
    if (!isInside(wcs, point) || !isBright(point.x, point.y)) continue

    stars.push({ id: star.id, name: star.name, hint: star.hint, point, mag: star.mag })
  }

  if (close) {
    const known = new Set(stars.map((star) => star.name))

    for (const item of annotations) {
      const name = item.type === 'bright' ? properName(item.names) : null
      if (!name || known.has(name) || !isBright(item.x, item.y)) continue

      known.add(name)
      stars.push({ id: name, name, hint: CLOSE_STAR_HINT, point: { x: item.x, y: item.y }, mag: item.vmag })
    }
  }

  return stars.sort(byMag)
}



// SKY TREASURES

function deepIn(wcs, annotations, close) {
  const deep = []
  const designations = new Set(SKY_DEEP.map((object) => object.desig).filter((desig) => desig))

  for (const object of SKY_DEEP) {
    if (!close && object.mag > DEEP_MAG) continue

    const point = place(wcs, object.ra, object.dec)
    if (!isInside(wcs, point)) continue

    deep.push({ id: object.id, name: object.name, hint: object.hint, point, mag: object.mag })
  }

  if (close) {
    for (const item of annotations) {
      if (item.type !== 'ngc' && item.type !== 'ic') continue
      if (item.names.some((name) => designations.has(name))) continue

      deep.push({ id: item.names[0], name: item.names[0], hint: CLOSE_DEEP_HINT, point: { x: item.x, y: item.y }, mag: null })
    }
  }

  return deep.sort(byMag)
}



// PLANETS

function planetsIn(wcs, taken, observer, isBright) {
  if (!taken) return []

  const where = new Astronomy.Observer(observer.latitude, observer.longitude, 0)
  const planets = []

  for (const body of BODIES) {
    const sky = Astronomy.Equator(body, taken, where, false, true)
    const point = place(wcs, sky.ra, sky.dec)
    if (!isInside(wcs, point) || !isBright(point.x, point.y)) continue

    planets.push({ id: body, name: body, hint: PLANET_LINES[body], point, mag: Astronomy.Illumination(body, taken).mag, angle: body === 'Moon' ? Astronomy.MoonPhase(taken) : null })
  }

  return planets.sort(byMag)
}



// MAIN CONTENT

export function photoContents({ wcs, annotations, taken, observer, isBright }) {
  const field = fieldOf(wcs)
  const close = field.width <= CLOSE_WIDTH
  const found = constellationsIn(wcs)
  const stars = starsIn(wcs, annotations, close, isBright)
  const deep = deepIn(wcs, annotations, close)
  const planets = planetsIn(wcs, taken, observer, isBright)
  const main = found[0]?.id ?? null

  const shapes = found.map(({ id, name, hint, paths, point, length }) => ({ id, name, hint, paths, point, length }))

  const labels = [
    ...found.map((shape) => ({ id: shape.id, kind: 'con', text: shape.name, point: shape.point, rank: 1 + shape.rank / 10 })),
    ...stars.map((star) => ({ id: star.id, kind: 'named', text: star.name, point: star.point, rank: (star.mag < 1 ? 0 : 2) + star.mag / 10 })),
    ...planets.map((planet) => ({ id: planet.id, kind: 'planet', text: planet.name, point: planet.point, rank: planet.mag / 10 - 1 })),
    ...deep.map((object) => ({ id: object.id, kind: 'deep', text: object.name, point: object.point, rank: close ? 0.5 : 3 })),
  ]

  return {
    close,
    shapes,
    main,
    host: Astronomy.Constellation(field.center.ra / 15, field.center.dec).name,
    stars,
    deep: deep.map(({ id, name, hint, point }) => ({ id, name, hint, point })),
    planets,
    featured: planets[0]?.id ?? main ?? deep[0]?.id ?? null,
    labels,
  }
}
