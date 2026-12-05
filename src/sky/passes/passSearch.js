import { Body, Equator, GeoVector, Horizon, Observer, RotateVector, Rotation_EQJ_EQD } from 'astronomy-engine'
import { ecfToEci, ecfToLookAngles, eciToEcf, geodeticToEcf, gstime, json2satrec, propagate } from 'satellite.js'
import { passMagnitude } from './brightness.js'
import { STATIONS } from './orbitStore.js'



// SETTINGS

const SECOND = 1000
const COARSE = 60 * SECOND
const FINE = 2 * SECOND
const DAY = 24 * 60 * 60 * SECOND
const EARTH = 6371
const LOWEST = 10
const DARK = -6
const FAINTEST = 3.5
const TRACK = 29
const RAD = Math.PI / 180



// VECTORS

function dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function minus(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

function length(a) {
  return Math.sqrt(dot(a, a))
}

function angle(a, b) {
  return Math.acos(Math.min(1, Math.max(-1, dot(a, b) / (length(a) * length(b))))) / RAD
}



// PLACE

function spotOf(place) {
  return {
    observer: new Observer(place.latitude, place.longitude, 0),
    geo: { latitude: place.latitude * RAD, longitude: place.longitude * RAD, height: 0 },
  }
}



// SUN

function sunAt(date, spot) {
  const equator = Equator(Body.Sun, date, spot.observer, true, true)
  const alt = Horizon(date, spot.observer, equator.ra, equator.dec, 'normal').altitude
  const vector = RotateVector(Rotation_EQJ_EQD(date), GeoVector(Body.Sun, date, true))
  const size = Math.hypot(vector.x, vector.y, vector.z)

  return { alt, toward: { x: vector.x / size, y: vector.y / size, z: vector.z / size } }
}

function sunlit(position, toward) {
  const along = dot(position, toward)

  if (along > 0) return true
  return length(minus(position, { x: toward.x * along, y: toward.y * along, z: toward.z * along })) > EARTH
}



// STATION

function lookAt(satrec, time, spot) {
  const date = new Date(time)
  const moved = propagate(satrec, date)

  if (!moved?.position) return null

  const gmst = gstime(date)
  const angles = ecfToLookAngles(spot.geo, eciToEcf(moved.position, gmst))

  return { time, az: angles.azimuth / RAD, alt: angles.elevation / RAD, range: angles.rangeSat, position: moved.position, gmst }
}

function stateAt(satrec, time, spot) {
  const look = lookAt(satrec, time, spot)

  if (!look || look.alt < LOWEST) return { look, visible: false, lit: true }

  const sun = sunAt(new Date(time), spot)
  const lit = sunlit(look.position, sun.toward)

  return { look, sun, lit, visible: sun.alt < DARK && lit }
}

function magnitudeAt(station, look, sun, spot) {
  const here = ecfToEci(geodeticToEcf(spot.geo), look.gmst)
  const phase = angle(sun.toward, minus(here, look.position))

  return passMagnitude(station.standard, look.range, phase)
}



// EDGES

function edge(satrec, spot, before, after, wantVisible) {
  let lo = before
  let hi = after

  while (hi - lo > SECOND / 2) {
    const middle = (lo + hi) / 2

    if (stateAt(satrec, middle, spot).visible === wantVisible) hi = middle
    else lo = middle
  }
  return Math.round(wantVisible ? hi : lo)
}



// WINDOWS

function windows(satrec, spot, from, until) {
  const found = []
  let open = null

  for (let time = from; time <= until; time += COARSE) {
    const look = lookAt(satrec, time, spot)
    const up = look && look.alt > 0

    if (up && open === null) open = time
    if (!up && open !== null) {
      found.push([open - COARSE, time])
      open = null
    }
  }
  if (open !== null) found.push([open - COARSE, until])
  return found
}

function stretches(satrec, spot, [start, stop]) {
  const runs = []
  let last = { time: start, visible: false }
  let opened = null

  for (let time = start; time <= stop; time += FINE) {
    const visible = stateAt(satrec, time, spot).visible

    if (visible && !last.visible) opened = edge(satrec, spot, last.time, time, true)
    if (!visible && last.visible) runs.push([opened, edge(satrec, spot, last.time, time, false)])
    last = { time, visible }
  }
  return runs.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, 1)
}



// PASS

function passOf(station, satrec, spot, [start, end]) {
  const point = look => ({ az: (look.az + 360) % 360, alt: look.alt })
  const track = []
  let peak = null
  let mag = Infinity

  for (let time = start; time <= end; time += SECOND) {
    const look = lookAt(satrec, time, spot)

    if (look && (!peak || look.alt > peak.alt)) peak = look
  }

  for (let i = 0; i < TRACK; i++) {
    const time = start + (end - start) * i / (TRACK - 1)
    const state = stateAt(satrec, time, spot)
    const look = state.look

    if (!look) return null
    track.push(point(look))
    if (state.sun) mag = Math.min(mag, magnitudeAt(station, look, state.sun, spot))
  }

  if (!peak) return null

  const after = stateAt(satrec, end + SECOND, spot)
  const ends = after.look && after.look.alt >= LOWEST && !after.lit ? 'fades' : 'sets'
  const tail = []

  for (let time = end + 10 * SECOND; ends === 'fades' && time <= end + 180 * SECOND; time += 10 * SECOND) {
    const look = lookAt(satrec, time, spot)

    if (!look || look.alt < 2) break
    tail.push(point(look))
  }

  return {
    id: `${station.id}-${start}`,
    station: station.id,
    start: new Date(start),
    peak: new Date(peak.time),
    end: new Date(end),
    a: track[0],
    p: { ...point(peak), range: peak.range },
    e: track.at(-1),
    ends,
    mag,
    track,
    tail,
  }
}



// SEARCH

export function findPasses(orbits, place, from, days = 7) {
  const spot = spotOf(place)
  const start = from.getTime()
  const until = start + days * DAY
  const passes = []

  for (const station of STATIONS) {
    if (!orbits?.[station.id]) continue

    const satrec = json2satrec(orbits[station.id])

    for (const window of windows(satrec, spot, start, until)) {
      for (const run of stretches(satrec, spot, window)) {
        const pass = passOf(station, satrec, spot, run)

        if (pass && pass.mag <= FAINTEST && pass.end.getTime() >= start) passes.push(pass)
      }
    }
  }
  return passes.sort((a, b) => a.start - b.start)
}
