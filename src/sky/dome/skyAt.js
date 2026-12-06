import * as Astronomy from 'astronomy-engine'
import domeSky from './domeSky.json'
import printSky from '../print/printSky.json'
import { ofDate } from '../fastSky.js'
import { observerFor } from '../night.js'
import { altAzOf } from './view.js'
import { CONSTELLATIONS } from '../catalog/constellations.js'
import { STARS } from '../catalog/stars.js'
import { DEEP_SKY } from '../catalog/deepSky.js'
import { MOON, PLANETS } from '../catalog/planets.js'



// SETTINGS

const RAD = Math.PI / 180
const KM_PER_AU = 149597870.7
const DARKEST = 6.2
const MOON_HIDES = 1.6
const MOON_RISE = 6
const MOON_DIM = 0.15
const MOON_FULL = 0.6
const DAYTIME_LIMIT = 1.5
const STARS_GONE = 3
const STARS_START = -1
const STARS_ALL = -16

const SUN = { name: 'Sun', kind: 'sun', body: 'Sun' }

const BODIES = [SUN, MOON, ...PLANETS.filter(planet => planet.body !== 'Pluto')]

const RADIUS_KM = {
  Sun: 695700,
  Moon: 1737.4,
  Mercury: 2439.7,
  Venus: 6051.8,
  Mars: 3389.5,
  Jupiter: 69911,
  Saturn: 58232,
  Uranus: 25362,
  Neptune: 24622,
}

const NAMED = new Map(STARS.map(star => [star.hip, star]))

function alreadyDrawn(double) {
  const home = domeSky.stars.find(row => row[4] === double.hip)

  if (!home) return true

  const reach = Math.cos((double.apart * 1.5) / 3600 * RAD)
  const along = ([ra, dec]) => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)]
  const [x, y, z] = along(home)

  return domeSky.stars.some(row => {
    if (row === home) return false

    const [a, b, c] = along(row)

    return x * a + y * b + z * c > reach
  })
}

const COMPANIONS = new Set(STARS.filter(star => star.kind === 'double' && star.apart && !alreadyDrawn(star)).map(star => star.hip))



// MATH

function smooth(t) {
  const x = Math.max(0, Math.min(1, t))

  return x * x * (3 - 2 * x)
}

export function horizonVector(raHours, dec, lstHours, latitude) {
  const hourAngle = (lstHours - raHours) * 15 * RAD
  const lat = latitude * RAD
  const d = dec * RAD
  const x = Math.cos(d) * Math.cos(hourAngle)
  const y = Math.cos(d) * Math.sin(hourAngle)
  const z = Math.sin(d)

  return [Math.cos(lat) * z - Math.sin(lat) * x, -y, Math.sin(lat) * z + Math.cos(lat) * x]
}

export function starLimit({ sunAlt, moonAlt, moonLit }) {
  const moon = smooth(moonAlt / MOON_RISE) * Math.max(0, Math.min(1, (moonLit - MOON_DIM) / MOON_FULL))
  const dark = DARKEST - MOON_HIDES * moon

  return DAYTIME_LIMIT + (dark - DAYTIME_LIMIT) * smooth((STARS_START - sunAlt) / (STARS_START - STARS_ALL))
}

export function starGlow(sunAlt) {
  return smooth((STARS_GONE - sunAlt) / (STARS_GONE - STARS_START))
}



// PREPARE

export function prepareSky(date) {
  const rotation = Astronomy.Rotation_EQJ_EQD(date)
  const count = domeSky.stars.length
  const stars = { ra: new Float64Array(count), dec: new Float64Array(count), mag: new Float64Array(count), bv: new Float64Array(count), hip: new Int32Array(count), named: NAMED, companions: COMPANIONS }

  domeSky.stars.forEach(([raDeg, dec, mag, bv, hip], i) => {
    const place = ofDate((raDeg % 360) / 15, dec, rotation)

    stars.ra[i] = place.ra
    stars.dec[i] = place.dec
    stars.mag[i] = mag
    stars.bv[i] = bv
    stars.hip[i] = hip
  })

  const ring = points => points.map(([raDeg, dec]) => {
    const place = ofDate((raDeg % 360) / 15, dec, rotation)

    return [place.ra, place.dec]
  })

  const shapes = CONSTELLATIONS.map(constellation => {
    const place = ofDate(constellation.ra, constellation.dec, rotation)

    return {
      item: { kind: 'shape', id: constellation.id, name: constellation.id, ra: place.ra, dec: place.dec, object: constellation },
      ra: place.ra,
      dec: place.dec,
      lines: constellation.lines.map(line => line.map(([ra, dec]) => {
        const turned = ofDate(ra, dec, rotation)

        return [turned.ra, turned.dec]
      })),
    }
  })

  const deep = DEEP_SKY.map(object => {
    const place = ofDate(object.ra, object.dec, rotation)

    return { item: { kind: 'deep', id: object.id, name: object.name || object.id, ra: place.ra, dec: place.dec, mag: object.mag, object }, ra: place.ra, dec: place.dec }
  })

  return {
    stars,
    shapes,
    deep,
    milkyWay: domeSky.milkyWay.map(layer => ({ level: layer.level, rings: layer.rings.map(ring) })),
    borders: printSky.borders.map(ring),
  }
}



// ITEMS

export function starItem(prepared, index) {
  const { stars } = prepared
  const hip = stars.hip[index]
  const named = stars.named.get(hip)
  const base = { id: `HIP ${hip}`, ra: stars.ra[index], dec: stars.dec[index], mag: stars.mag[index] }

  if (named) return { kind: 'star', ...base, name: named.id, object: named }

  return { kind: 'faint', ...base, name: `HIP ${hip}`, object: { hip, bv: stars.bv[index] } }
}



// SKY AT A TIME

export function skyAt(time, place, prepared) {
  const observer = observerFor(place)
  const lst = (Astronomy.SiderealTime(time) + place.longitude / 15 + 24) % 24
  const rotation = Astronomy.Rotation_EQJ_EQD(time)
  const toVector = (ra, dec) => horizonVector(ra, dec, lst, place.latitude)

  const { stars } = prepared
  const vectors = new Float32Array(stars.ra.length * 3)

  for (let i = 0; i < stars.ra.length; i++) {
    const v = toVector(stars.ra[i], stars.dec[i])

    vectors[i * 3] = v[0]
    vectors[i * 3 + 1] = v[1]
    vectors[i * 3 + 2] = v[2]
  }

  const bodies = BODIES.map(body => {
    const equator = Astronomy.Equator(body.body, time, observer, true, true)
    const mag = body.body === 'Sun' ? -26.7 : Astronomy.Illumination(body.body, time).mag
    const radius = RADIUS_KM[body.body] / KM_PER_AU

    return {
      item: { kind: 'body', id: body.name, name: body.name, ra: equator.ra, dec: equator.dec, mag, object: body },
      v: toVector(equator.ra, equator.dec),
      mag,
      ra: equator.ra,
      dec: equator.dec,
      dist: equator.dist,
      sizeDeg: 2 * Math.asin(Math.min(1, radius / equator.dist)) / RAD,
    }
  })

  const sun = bodies[0]
  const moon = bodies[1]
  const moonLit = Astronomy.Illumination('Moon', time).phase_fraction
  const sunAlt = altAzOf(sun.v).alt
  const moonAlt = altAzOf(moon.v).alt

  const jupiter = Astronomy.Equator('Jupiter', time, observer, true, true)
  const seen = Astronomy.MakeTime(time).AddDays(-jupiter.dist / Astronomy.C_AUDAY)
  const offsets = Astronomy.JupiterMoons(seen)

  const jupiterMoons = ['io', 'europa', 'ganymede', 'callisto'].map(key => {
    const state = Astronomy.RotateVector(rotation, offsets[key])
    const vector = new Astronomy.Vector(jupiter.vec.x + state.x, jupiter.vec.y + state.y, jupiter.vec.z + state.z, jupiter.vec.t)
    const equator = Astronomy.EquatorFromVector(vector)

    return { name: key[0].toUpperCase() + key.slice(1), v: toVector(equator.ra, equator.dec) }
  })

  return {
    time,
    lst,
    sun: altAzOf(sun.v),
    moon: { ...altAzOf(moon.v), lit: moonLit, angle: Astronomy.MoonPhase(time) },
    limit: starLimit({ sunAlt, moonAlt, moonLit }),
    glow: starGlow(sunAlt),
    stars: vectors,
    bodies,
    shapes: prepared.shapes.map(shape => ({
      item: shape.item,
      label: toVector(shape.ra, shape.dec),
      lines: shape.lines.map(line => line.map(([ra, dec]) => toVector(ra, dec))),
    })),
    deep: prepared.deep.map(object => ({ item: object.item, v: toVector(object.ra, object.dec) })),
    jupiterMoons,
    borders: prepared.borders.map(ring => ring.map(([ra, dec]) => toVector(ra, dec))),
  }
}
