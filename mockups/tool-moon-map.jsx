import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import '../src/components/moon/MoonPanel.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import Header from '../src/components/Header.jsx'
import Footer from '../src/components/Footer.jsx'
import MoonRuler from '../src/components/moon/MoonRuler.jsx'
import GearGlyph from '../src/components/sky-icons/GearGlyph.jsx'
import { rulerNights, tonightIndex, notchesFor, chosenIndex, sameTimeIndex } from '../src/sky/moonNights.js'
import { moonAt, phaseName, nightName } from '../src/sky/moonFacts.js'
import { observerFor } from '../src/sky/night.js'
import { clock } from '../src/sky/words.js'



// OPTIONS

const params = new URLSearchParams(location.search)
const variant = params.get('v')
const PLACE = { name: 'Kansas City', latitude: 39.0997, longitude: -94.5786, timeZone: 'America/Chicago', country: 'US' }
const RAD = Math.PI / 180
const RELIEF = 5
const GEAR_WORDS = { 1: 'Easy with just your eyes', 2: 'Binoculars', 3: 'Small telescope' }



// FEATURES

const SEA_NAMED = 'Named in 1651 by Giovanni Riccioli, who named the seas after weather and moods.'

const FEATURES = [
  { id: 'tranquility', name: 'Sea of Tranquility', latin: 'Mare Tranquillitatis', type: 'sea', lat: 8.5, lon: 31.4, km: 873, gear: 1, light: 'any', look: 'The dark patch where Apollo 11 landed. Easy to see with just your eyes.' },
  { id: 'serenity', name: 'Sea of Serenity', latin: 'Mare Serenitatis', type: 'sea', lat: 28, lon: 17.5, km: 707, gear: 1, light: 'any', look: 'A round, smooth sea. Look for the thin bright ray from Tycho running across it.' },
  { id: 'rains', name: 'Sea of Rains', latin: 'Mare Imbrium', type: 'sea', lat: 32.8, lon: -15.6, km: 1146, gear: 1, light: 'any', look: 'The biggest round sea, made by a giant impact. Mountains curve around its edge like a wall.' },
  { id: 'crises', name: 'Sea of Crises', latin: 'Mare Crisium', type: 'sea', lat: 17, lon: 59.1, km: 556, gear: 1, light: 'any', look: 'A dark oval all on its own near the edge. It looks squashed because we see it from the side.' },
  { id: 'fertility', name: 'Sea of Fertility', latin: 'Mare Fecunditatis', type: 'sea', lat: -7.8, lon: 51.3, km: 909, gear: 1, light: 'any' },
  { id: 'nectar', name: 'Sea of Nectar', latin: 'Mare Nectaris', type: 'sea', lat: -15.2, lon: 35.5, km: 333, gear: 1, light: 'any' },
  { id: 'clouds', name: 'Sea of Clouds', latin: 'Mare Nubium', type: 'sea', lat: -21.3, lon: -16.6, km: 715, gear: 1, light: 'any' },
  { id: 'moisture', name: 'Sea of Moisture', latin: 'Mare Humorum', type: 'sea', lat: -24.4, lon: -38.6, km: 389, gear: 1, light: 'any' },
  { id: 'cold', name: 'Sea of Cold', latin: 'Mare Frigoris', type: 'sea', lat: 56, lon: 1.4, km: 1446, gear: 1, light: 'any' },
  { id: 'vapors', name: 'Sea of Vapors', latin: 'Mare Vaporum', type: 'sea', lat: 13.3, lon: 3.6, km: 245, gear: 2, light: 'any' },
  { id: 'known', name: 'Sea That Has Become Known', latin: 'Mare Cognitum', type: 'sea', lat: -10, lon: -23, km: 376, gear: 2, light: 'any', look: 'Named in 1964, after the Ranger 7 probe sent back the first close-up photos of the Moon from here.' },
  { id: 'islands', name: 'Sea of Islands', latin: 'Mare Insularum', type: 'sea', lat: 7.5, lon: -30.9, km: 513, gear: 2, light: 'any' },
  { id: 'storms', name: 'Ocean of Storms', latin: 'Oceanus Procellarum', type: 'sea', kind: 'Ocean', lat: 18.4, lon: -57.4, km: 2592, gear: 1, light: 'any', look: 'The only “ocean”: a huge dark plain covering the Moon’s western side.' },
  { id: 'rainbows', name: 'Bay of Rainbows', latin: 'Sinus Iridum', type: 'sea', kind: 'Bay', lat: 44.1, lon: -31.5, km: 236, gear: 2, light: 'low', look: 'A half-circle bay on the edge of the Sea of Rains. A few days before full, sunrise lights its curved rim while the bay is still dark.' },
  { id: 'central', name: 'Central Bay', latin: 'Sinus Medii', type: 'sea', kind: 'Bay', lat: 2.4, lon: 1.7, km: 335, gear: 2, light: 'any' },
  { id: 'decay', name: 'Marsh of Decay', latin: 'Palus Putredinis', type: 'sea', kind: 'Marsh', lat: 26.5, lon: 0.4, km: 161, gear: 2, light: 'any' },
  { id: 'dreams', name: 'Lake of Dreams', latin: 'Lacus Somniorum', type: 'sea', kind: 'Lake', lat: 38, lon: 29.2, km: 384, gear: 2, light: 'any' },
  { id: 'smyth', name: 'Smyth’s Sea', latin: 'Mare Smythii', type: 'sea', lat: -1.3, lon: 87.1, km: 373, gear: 2, light: 'any', look: 'Right on the edge. On nights when the Moon tips toward us, it slides into view.' },
  { id: 'border', name: 'Border Sea', latin: 'Mare Marginis', type: 'sea', lat: 13.3, lon: 86.1, km: 358, gear: 2, light: 'any' },
  { id: 'eastern', name: 'Eastern Sea', latin: 'Mare Orientale', type: 'sea', lat: -19.9, lon: -94.7, km: 327, gear: 3, light: 'any', look: 'A giant bullseye hidden around the edge. Only a sliver peeks out on the best nights.' },

  { id: 'tycho', name: 'Tycho', type: 'crater', lat: -43.3, lon: -11.2, km: 85, gear: 1, light: 'high', look: 'Bright rays splash out across half the Moon. They shine brightest near full.', named: 'Tycho Brahe, a Danish astronomer of the 1500s.' },
  { id: 'copernicus', name: 'Copernicus', type: 'crater', lat: 9.6, lon: -20.1, km: 96, gear: 2, light: 'low', look: 'The “monarch of the Moon”. Near the shadow line, its terraced walls and central peaks stand out.', named: 'Nicolaus Copernicus, who put the Sun at the center of the solar system.' },
  { id: 'kepler', name: 'Kepler', type: 'crater', lat: 8.1, lon: -38, km: 31, gear: 2, light: 'high', named: 'Johannes Kepler, who worked out how planets move.' },
  { id: 'aristarchus', name: 'Aristarchus', type: 'crater', lat: 23.7, lon: -47.5, km: 40, gear: 2, light: 'high', look: 'The brightest spot on the Moon. It even glows faintly in earthshine.', named: 'Aristarchus of Samos, who said Earth goes around the Sun, about 2,300 years ago.' },
  { id: 'plato', name: 'Plato', type: 'crater', lat: 51.6, lon: -9.4, km: 101, gear: 2, light: 'low', look: 'A smooth, dark-floored crater, like a lake set in the mountains. Easy to find in binoculars.', named: 'Plato, the Greek philosopher.' },
  { id: 'clavius', name: 'Clavius', type: 'crater', lat: -58.6, lon: -14.7, km: 231, gear: 2, light: 'low', look: 'One of the biggest craters you can see, with a curving line of smaller craters across its floor.', named: 'Christopher Clavius, a mathematician of the 1500s.' },
  { id: 'ptolemaeus', name: 'Ptolemaeus', type: 'crater', lat: -9.2, lon: -1.8, km: 154, gear: 2, light: 'low' },
  { id: 'alphonsus', name: 'Alphonsus', type: 'crater', lat: -13.4, lon: -3.2, km: 111, gear: 3, light: 'low' },
  { id: 'arzachel', name: 'Arzachel', type: 'crater', lat: -18.3, lon: -1.9, km: 97, gear: 3, light: 'low' },
  { id: 'theophilus', name: 'Theophilus', type: 'crater', lat: -11.4, lon: 26.3, km: 99, gear: 2, light: 'low', look: 'The first of three big craters in a row, with Cyrillus and Catharina. Its tall central peaks catch the sunrise.', named: 'Theophilus of Alexandria, a bishop of the 300s.' },
  { id: 'cyrillus', name: 'Cyrillus', type: 'crater', lat: -13.2, lon: 24, km: 98, gear: 2, light: 'low' },
  { id: 'catharina', name: 'Catharina', type: 'crater', lat: -18, lon: 23.6, km: 99, gear: 2, light: 'low' },
  { id: 'posidonius', name: 'Posidonius', type: 'crater', lat: 31.9, lon: 29.9, km: 95, gear: 2, light: 'low', look: 'A crater flooded with lava long ago, so its floor is wrinkled with ridges and cracks.', named: 'Posidonius, a Greek scholar who measured the size of Earth.' },
  { id: 'langrenus', name: 'Langrenus', type: 'crater', lat: -8.9, lon: 61, km: 132, gear: 2, light: 'low', look: 'A big crater near the eastern edge with bright terraced walls. It stands out best a few days after full, as the shadow line arrives.', named: 'Michael van Langren, who drew one of the first Moon maps in 1645.' },
  { id: 'petavius', name: 'Petavius', type: 'crater', lat: -25.3, lon: 60.4, km: 184, gear: 2, light: 'low', look: 'A huge crater with a deep crack running from its center to its wall.', named: 'Denis Pétau, a French scholar of the 1600s.' },
  { id: 'gassendi', name: 'Gassendi', type: 'crater', lat: -17.5, lon: -40, km: 111, gear: 2, light: 'low' },
  { id: 'grimaldi', name: 'Grimaldi', type: 'crater', lat: -5.2, lon: -68.6, km: 173, gear: 2, light: 'any', look: 'The darkest floor on the Moon, near the western edge.' },
  { id: 'schickard', name: 'Schickard', type: 'crater', lat: -44.4, lon: -54.6, km: 206, gear: 2, light: 'low' },
  { id: 'archimedes', name: 'Archimedes', type: 'crater', lat: 29.7, lon: -4, km: 81, gear: 2, light: 'low' },
  { id: 'eratosthenes', name: 'Eratosthenes', type: 'crater', lat: 14.5, lon: -11.3, km: 58, gear: 2, light: 'low' },
  { id: 'aristoteles', name: 'Aristoteles', type: 'crater', lat: 50.2, lon: 17.4, km: 88, gear: 2, light: 'low' },
  { id: 'eudoxus', name: 'Eudoxus', type: 'crater', lat: 44.3, lon: 16.3, km: 67, gear: 2, light: 'low' },
  { id: 'maginus', name: 'Maginus', type: 'crater', lat: -50, lon: -6.2, km: 194, gear: 3, light: 'low' },
  { id: 'proclus', name: 'Proclus', type: 'crater', lat: 16.1, lon: 46.8, km: 27, gear: 2, light: 'high', look: 'A small, very bright crater with rays that fan out like a peacock’s tail.', named: 'Proclus, a Greek philosopher.' },
  { id: 'hipparchus', name: 'Hipparchus', type: 'crater', lat: -5.1, lon: 5.2, km: 138, gear: 2, light: 'low' },
  { id: 'albategnius', name: 'Albategnius', type: 'crater', lat: -11.2, lon: 4.1, km: 130, gear: 2, light: 'low' },
  { id: 'janssen', name: 'Janssen', type: 'crater', lat: -44.9, lon: 41.5, km: 199, gear: 3, light: 'low' },
  { id: 'endymion', name: 'Endymion', type: 'crater', lat: 53.6, lon: 56.5, km: 123, gear: 2, light: 'any', look: 'A dark-floored crater near the northeast edge, easiest when the Moon tips toward us.', named: 'Endymion, a shepherd in Greek myth loved by Selene, the Moon goddess.' },
  { id: 'atlas', name: 'Atlas', type: 'crater', lat: 46.7, lon: 44.4, km: 87, gear: 2, light: 'low', look: 'A matching pair with Hercules next door, named after two strong heroes of Greek myth.', named: 'Atlas, who held up the sky in Greek myth.' },
  { id: 'hercules', name: 'Hercules', type: 'crater', lat: 46.7, lon: 39.1, km: 69, gear: 2, light: 'low' },

  { id: 'apennines', name: 'Apennine Mountains', latin: 'Montes Apenninus', type: 'mountain', kind: 'Mountains', long: true, lat: 18.9, lon: -3.7, km: 600, gear: 2, light: 'low', look: 'The Moon’s grandest mountains, curving along the Sea of Rains. Peaks rise 3 miles high and glow at sunrise.', named: 'Named after the Apennines in Italy.' },
  { id: 'caucasus', name: 'Caucasus Mountains', latin: 'Montes Caucasus', type: 'mountain', kind: 'Mountains', long: true, lat: 38.4, lon: 10, km: 445, gear: 2, light: 'low' },
  { id: 'alps', name: 'Alps', latin: 'Montes Alpes', type: 'mountain', kind: 'Mountains', long: true, lat: 46.4, lon: -0.8, km: 281, gear: 2, light: 'low' },
  { id: 'alpinevalley', name: 'Alpine Valley', latin: 'Vallis Alpes', type: 'mountain', kind: 'Valley', long: true, lat: 48.5, lon: 3.2, km: 155, gear: 3, light: 'low' },
  { id: 'straightwall', name: 'Straight Wall', latin: 'Rupes Recta', type: 'mountain', kind: 'Cliff', long: true, lat: -22.1, lon: -7.8, km: 110, gear: 3, light: 'low', look: 'A long cliff that looks like a dark pencil line just after first quarter, and a bright one before last quarter.' },
  { id: 'jura', name: 'Jura Mountains', latin: 'Montes Jura', type: 'mountain', kind: 'Mountains', long: true, lat: 47.1, lon: -34, km: 422, gear: 2, light: 'low' },
  { id: 'pico', name: 'Mons Pico', type: 'mountain', kind: 'Mountain', lat: 45.8, lon: -8.9, km: 25, gear: 3, light: 'low' },
  { id: 'piton', name: 'Mons Piton', type: 'mountain', kind: 'Mountain', lat: 40.6, lon: -1.1, km: 25, gear: 3, light: 'low' },
  { id: 'hyginus', name: 'Hyginus Rille', latin: 'Rima Hyginus', type: 'mountain', kind: 'Valley', long: true, lat: 7.4, lon: 7.8, km: 220, gear: 3, light: 'low' },
  { id: 'schroter', name: 'Schröter’s Valley', latin: 'Vallis Schröteri', type: 'mountain', kind: 'Valley', long: true, lat: 26.2, lon: -50.8, km: 168, gear: 3, light: 'low' },
  { id: 'reinergamma', name: 'Reiner Gamma', type: 'mountain', kind: 'Swirl', long: true, lat: 7.5, lon: -59, km: 70, gear: 3, light: 'high', look: 'A bright swirl shaped like a tadpole. No one is quite sure how it formed.' },
  { id: 'lunarx', name: 'Lunar X', type: 'mountain', kind: 'Sunrise effect', lat: -25.2, lon: 1.1, km: 30, gear: 3, light: 'low', look: 'For a few hours near first quarter, sunlight catches crater rims and draws a glowing X right on the shadow line.' },

  { id: 'apollo11', name: 'Apollo 11', type: 'landing', kind: 'Landing site', lat: 0.67, lon: 23.47, gear: 1, light: 'any', look: 'The first people walked on the Moon here, on July 20, 1969. You can’t see the lander, but you can point to the spot.', named: 'Neil Armstrong and Buzz Aldrin’s landing, with Michael Collins in orbit.' },
  { id: 'apollo12', name: 'Apollo 12', type: 'landing', kind: 'Landing site', lat: -3.01, lon: -23.42, gear: 1, light: 'any' },
  { id: 'apollo14', name: 'Apollo 14', type: 'landing', kind: 'Landing site', lat: -3.65, lon: -17.47, gear: 1, light: 'any' },
  { id: 'apollo15', name: 'Apollo 15', type: 'landing', kind: 'Landing site', lat: 26.13, lon: 3.63, gear: 1, light: 'any', look: 'Tucked beside the Apennine Mountains. The first crew to drive a Moon buggy.' },
  { id: 'apollo16', name: 'Apollo 16', type: 'landing', kind: 'Landing site', lat: -8.97, lon: 15.5, gear: 1, light: 'any' },
  { id: 'apollo17', name: 'Apollo 17', type: 'landing', kind: 'Landing site', lat: 20.19, lon: 30.77, gear: 1, light: 'any', look: 'The last time people walked on the Moon, in December 1972.' },
]

const GROUPS = [
  { type: 'sea', title: 'Seas and plains' },
  { type: 'crater', title: 'Craters' },
  { type: 'mountain', title: 'Mountains, valleys and oddities' },
  { type: 'landing', title: 'Landing sites' },
]



// VECTORS

const vec = a => [a.x, a.y, a.z]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = a => scale(a, 1 / Math.hypot(...a))



// MOON GEOMETRY

function moonAxes(date) {
  const axis = Astronomy.RotationAxis('Moon', date)
  const z = vec(axis.north)
  const node = unit(cross([0, 0, 1], z))
  const spin = axis.spin * RAD
  const x = add(scale(node, Math.cos(spin)), scale(cross(z, node), Math.sin(spin)))

  return { x, y: cross(z, x), z }
}

function toMoon(v, axes) {
  return [dot(v, axes.x), dot(v, axes.y), dot(v, axes.z)]
}

function sunOnMoon(date) {
  const moon = vec(Astronomy.GeoVector('Moon', date, true))
  const sun = vec(Astronomy.GeoVector('Sun', date, true))

  return toMoon(unit(sub(sun, moon)), moonAxes(date))
}

function moonView(date, tiltDate, place) {
  const observer = observerFor(place)
  const axes = moonAxes(date)
  const moon = vec(Astronomy.GeoVector('Moon', date, true))
  const sun = vec(Astronomy.GeoVector('Sun', date, true))
  const forward = unit(sub(moon, vec(Astronomy.ObserverVector(date, observer, false))))
  const zenith = unit(vec(Astronomy.ObserverVector(tiltDate, observer, false)))
  const up = unit(sub(zenith, scale(forward, dot(zenith, forward))))
  const right = cross(forward, up)

  return { right: toMoon(right, axes), up: toMoon(up, axes), forward: toMoon(forward, axes), sun: toMoon(unit(sub(sun, moon)), axes) }
}

function altitudeOf(body, date, place) {
  const observer = observerFor(place)
  const sky = Astronomy.Equator(body, date, observer, true, true)

  return Astronomy.Horizon(date, observer, sky.ra, sky.dec).altitude
}

function spot(feature) {
  const lat = feature.lat * RAD
  const lon = feature.lon * RAD

  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
}

function sunHeight(feature, sun) {
  return Math.asin(dot(spot(feature), sun)) / RAD
}



// TONIGHT

function bestNow(feature, height) {
  if (feature.light === 'low') return height > 1 && height < 18
  if (feature.light === 'high') return height > 40

  return height > 8
}

function featureState(feature, view) {
  const point = spot(feature)
  const facing = -dot(point, view.forward)
  const height = sunHeight(feature, view.sun)

  if (facing < 0.12) return { key: 'edge', words: 'Just around the edge tonight.', score: 0, height }
  if (height < 0) return { key: 'shadow', words: 'In shadow tonight.', score: 0, height }

  const best = bestNow(feature, height)
  const gear = feature.gear === 1 ? 0.15 : feature.gear === 2 ? 0.08 : -0.12
  let score = 0.15

  if (feature.light === 'low' && best) score = 1 - Math.abs(height - 7) / 18
  if (feature.light === 'high' && best) score = 0.55 + height / 200
  if (feature.light === 'any' && best) score = feature.type === 'landing' ? 0.2 : 0.35
  if (best) score += gear

  const words = !best ? (feature.light === 'low' ? 'Lit, but flat in high sunlight tonight.' : 'Lit, but dim and low tonight.')
    : feature.light === 'low' ? 'On the shadow line tonight. Great time to look!'
    : feature.light === 'high' ? 'In bright sunlight tonight. Its rays are on show!'
    : 'Lit tonight.'

  return { key: best ? 'best' : 'lit', words, score: Math.min(score, 1.2), height }
}

function nextBest(feature, nights, from, timeZone) {
  for (let i = from + 1; i < nights.length; i++) {
    const time = new Date(nights[i].noon.getTime() + 10 * 60 * 60 * 1000)

    if (bestNow(feature, sunHeight(feature, sunOnMoon(time)))) {
      return new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', month: 'short', day: 'numeric' }).format(time)
    }
  }

  return null
}

function openingIndex(notches, night, place) {
  let best = -1
  let height = 0

  notches.forEach((notch, i) => {
    if (notch.night !== night) return
    if (altitudeOf('Sun', notch.time, place) > -12) return

    const moon = altitudeOf('Moon', notch.time, place)

    if (moon > height) {
      height = moon
      best = i
    }
  })

  return best !== -1 ? best : notches.findIndex(notch => notch.night === night && notch.kind === 'midnight')
}

function tiltMoment(notches, index, place) {
  const notch = notches[index]

  if (altitudeOf('Moon', notch.time, place) > 0) return notch.time

  let best = notch.time
  let height = -90

  notches.forEach(other => {
    if (other.night !== notch.night) return

    const moon = altitudeOf('Moon', other.time, place)

    if (moon > height) {
      height = moon
      best = other.time
    }
  })

  return best
}



// WORDS

function sizeWords(feature, country) {
  if (!feature.km) return null

  const value = country === 'US' ? Math.round(feature.km / 1.609344) : feature.km
  const unitName = country === 'US' ? 'miles' : 'km'

  return `${value.toLocaleString('en-US')} ${unitName} ${feature.long ? 'long' : 'across'}`
}

function kindWords(feature) {
  return feature.kind ?? (feature.type === 'sea' ? 'Sea' : feature.type === 'crater' ? 'Crater' : 'Feature')
}

function moonLine(phase, lit, states, moonDown) {
  const start = `${phase}, ${lit}% lit.`

  if (lit < 3) return `${start} The Moon is too close to the Sun to see tonight. Light the whole Moon to explore!`
  if (lit > 97) return `${start} Almost no shadows tonight, so the bright rays shine.`

  const crossing = FEATURES
    .filter(feature => (feature.type === 'sea' || feature.km > 90) && states[feature.id].key !== 'edge')
    .map(feature => ({ feature, gap: Math.abs(states[feature.id].height) }))
    .sort((a, b) => a.gap - b.gap)[0]

  const shadow = crossing && crossing.gap < 6 ? ` The shadow line is crossing ${crossing.feature.name} tonight.` : ''

  return `${start}${shadow}${moonDown ? ` ${moonDown}` : ''}`
}



// MAPS

function readImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => {
      const canvas = document.createElement('canvas')

      canvas.width = image.width
      canvas.height = image.height

      const context = canvas.getContext('2d', { willReadFrequently: true })

      context.drawImage(image, 0, 0)
      resolve({ width: image.width, height: image.height, data: context.getImageData(0, 0, image.width, image.height).data })
    }

    image.onerror = reject
    image.src = src
  })
}

function useMaps() {
  const [maps, setMaps] = useState(null)

  useEffect(() => {
    Promise.all([readImage('./moon-map/lroc_color_2k.jpg'), readImage('./moon-map/ldem_3_8bit.jpg')])
      .then(([color, height]) => setMaps({ color, height }))
      .catch(() => setMaps('missing'))
  }, [])

  return maps
}



// COLORS

function hexColor(text) {
  const hex = text.trim().replace('#', '')

  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))
}

function readColors() {
  const style = getComputedStyle(document.documentElement)
  const token = name => hexColor(style.getPropertyValue(name))

  return { night: token('--moon-dark'), low: token('--moon-shadow'), mid: token('--crater'), high: token('--moon') }
}

function useColors() {
  const [colors, setColors] = useState(readColors)

  useEffect(() => {
    const watcher = new MutationObserver(() => setColors(readColors()))

    watcher.observe(document.documentElement, { attributes: true })

    return () => watcher.disconnect()
  }, [])

  return colors
}

function ramp(colors, value) {
  const stops = [[0, colors.night], [0.32, colors.low], [0.78, colors.mid], [1, colors.high]]
  const v = Math.max(0, Math.min(1, value))
  let i = 1

  while (i < stops.length - 1 && v > stops[i][0]) i++

  const [p0, c0] = stops[i - 1]
  const [p1, c1] = stops[i]
  const t = (v - p0) / (p1 - p0)

  return [c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t]
}



// DRAWING

function smooth(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))

  return t * t * (3 - 2 * t)
}

function drawMoon(canvas, maps, view, options) {
  const size = canvas.width
  const context = canvas.getContext('2d')
  const picture = context.createImageData(size, size)
  const out = picture.data
  const { color, height } = maps
  const { right, up, forward, sun } = view
  const { zoom, pan, tone, lightAll, colors } = options
  const half = size / 2

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const sx = ((px + 0.5) / half - 1) / zoom + pan.x
      const sy = -((py + 0.5) / half - 1) / zoom + pan.y
      const r2 = sx * sx + sy * sy
      const rim = (1 - Math.sqrt(r2)) * half * zoom + 0.5

      if (rim <= 0) continue

      const sz = Math.sqrt(Math.max(0, 1 - r2))
      const nx = sx * right[0] + sy * up[0] - sz * forward[0]
      const ny = sx * right[1] + sy * up[1] - sz * forward[1]
      const nz = sx * right[2] + sy * up[2] - sz * forward[2]
      const lat = Math.asin(Math.max(-1, Math.min(1, nz)))
      const lon = Math.atan2(ny, nx)

      const u = (lon / (2 * Math.PI) + 0.5) * color.width
      const v = (0.5 - lat / Math.PI) * color.height
      const cx = Math.min(color.width - 1, Math.max(0, Math.floor(u)))
      const cy = Math.min(color.height - 1, Math.max(0, Math.floor(v)))
      const ci = (cy * color.width + cx) * 4
      const r = color.data[ci] / 255
      const g = color.data[ci + 1] / 255
      const b = color.data[ci + 2] / 255

      let light = 1

      if (!lightAll) {
        const mu0 = nx * sun[0] + ny * sun[1] + nz * sun[2]
        const hx = Math.floor(u * height.width / color.width)
        const hy = Math.min(height.height - 2, Math.max(1, Math.floor(v * height.height / color.height)))
        const at = (x, y) => height.data[(y * height.width + ((x + height.width) % height.width)) * 4]
        const coslat = Math.max(0.2, Math.cos(lat))
        const slopeEast = (at(hx + 1, hy) - at(hx - 1, hy)) * 0.0036 * RELIEF / coslat
        const slopeNorth = (at(hx, hy - 1) - at(hx, hy + 1)) * 0.0036 * RELIEF
        const sinLat = Math.sin(lat)
        const sinLon = Math.sin(lon)
        const cosLon = Math.cos(lon)
        const tx = nx + slopeEast * sinLon + slopeNorth * sinLat * cosLon
        const ty = ny - slopeEast * cosLon + slopeNorth * sinLat * sinLon
        const tz = nz - slopeNorth * Math.cos(lat)
        const mu = (tx * sun[0] + ty * sun[1] + tz * sun[2]) / Math.hypot(tx, ty, tz)
        const edge = smooth(-0.03, 0.05, mu0)

        light = Math.min(1.4, Math.max(0, mu) / Math.max(mu0, 0.14)) * edge
      }

      const lum = 0.3 * r + 0.59 * g + 0.11 * b
      const bright = Math.max(0, Math.min(1, (lum - 0.44) / 0.46))
      const o = (py * size + px) * 4
      let rgb

      if (tone === 'toned') {
        rgb = ramp(colors, (0.3 + 0.7 * bright) * light)
      } else {
        const night = colors.night
        const k = Math.min(1.25, light * 1.15)

        rgb = [night[0] * (1 - Math.min(1, light)) + r * 255 * k, night[1] * (1 - Math.min(1, light)) + g * 255 * k, night[2] * (1 - Math.min(1, light)) + b * 255 * k]
      }

      out[o] = rgb[0]
      out[o + 1] = rgb[1]
      out[o + 2] = rgb[2]
      out[o + 3] = Math.min(1, rim) * 255
    }
  }

  context.putImageData(picture, 0, 0)
}

function MoonCanvas({ maps, view, tone, lightAll, zoom = 1, pan = { x: 0, y: 0 }, size, label }) {
  const canvas = useRef(null)
  const colors = useColors()

  useEffect(() => {
    if (!maps || maps === 'missing' || !size) return

    const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, 1.5))

    canvas.current.width = pixels
    canvas.current.height = pixels
    drawMoon(canvas.current, maps, view, { zoom, pan, tone, lightAll, colors })
  }, [maps, view, tone, lightAll, zoom, pan, size, colors])

  return <canvas ref={canvas} className="mm-canvas" role="img" aria-label={label} />
}



// LABELS

function placeLabel(feature, view, zoom, pan) {
  const point = spot(feature)
  const x = dot(point, view.right)
  const y = dot(point, view.up)
  const left = ((x - pan.x) * zoom + 1) / 2
  const top = (1 - (y - pan.y) * zoom) / 2

  return { left, top, inside: left > 0.02 && left < 0.98 && top > 0.02 && top < 0.98 }
}

function Labels({ view, states, picks, selected, showAll, lightAll, zoom, pan, size, onPick }) {
  const placed = []
  const shown = FEATURES
    .filter(feature => states[feature.id].key !== 'edge')
    .filter(feature => lightAll || states[feature.id].key !== 'shadow' || feature.id === selected)
    .map(feature => ({ feature, where: placeLabel(feature, view, zoom, pan) }))
    .filter(item => item.where.inside)
    .sort((a, b) => rank(b.feature) - rank(a.feature))

  function rank(feature) {
    if (feature.id === selected) return 1000
    if (picks.includes(feature.id)) return 500 - picks.indexOf(feature.id)

    return feature.km ?? 50
  }

  return shown.map(({ feature, where }) => {
    const named = feature.id === selected || picks.includes(feature.id) || showAll
    const width = feature.name.length * 7.4 + 24
    const box = { x: where.left * size, y: where.top * size - 11, w: width, h: 24 }
    const clash = placed.some(other => box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h)
    const withName = named && (!clash || feature.id === selected || picks.includes(feature.id))

    if (withName) placed.push(box)

    const state = states[feature.id]

    return (
      <button
        key={feature.id}
        type="button"
        className={`mm-label${withName ? ' named' : ''}${feature.id === selected ? ' chosen' : ''}${state.key === 'shadow' ? ' dark' : ''}`}
        style={{ left: `${where.left * 100}%`, top: `${where.top * 100}%` }}
        aria-label={`${feature.name}. ${state.words}`}
        onClick={() => onPick(feature.id)}
      >
        <span className="mm-dot" aria-hidden="true" />
        {withName && <span className="mm-name" aria-hidden="true">{feature.name}</span>}
      </button>
    )
  })
}



// CARD

function Card({ feature, state, next, onBack }) {
  const size = sizeWords(feature, PLACE.country)

  return (
    <div className="mm-card" role="region" aria-labelledby="mm-card-title">
      <button type="button" className="mm-back" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 6 L8.5 12 L14.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Easiest tonight
      </button>

      <h2 id="mm-card-title">{feature.name}</h2>
      <p className="mm-kind">{kindWords(feature)}{feature.latin ? ` · ${feature.latin}` : ''}{size ? ` · ${size}` : ''}</p>

      <p className={`mm-tonight ${state.key}`}><span aria-hidden="true" />{state.words}</p>

      <dl className="mm-rows">
        <div><dt>Look for</dt><dd>{feature.look ?? <span className="mm-todo">Card note coming soon (mockup).</span>}</dd></div>
        <div><dt>Gear</dt><dd className="mm-gear"><GearGlyph gear={feature.gear} />{GEAR_WORDS[feature.gear]}</dd></div>
        <div><dt>Best nights</dt><dd>{next ? `Next best: ${next}` : 'Not again this month'}</dd></div>
        <div><dt>Named after</dt><dd>{feature.named ?? (feature.type === 'sea' ? SEA_NAMED : <span className="mm-todo">Coming soon (mockup).</span>)}</dd></div>
      </dl>
    </div>
  )
}



// ARROWS

const BACK = 'M20 15 H10 M14.5 10.5 L10 15 L14.5 19.5'
const AHEAD = 'M10 15 H20 M15.5 10.5 L20 15 L15.5 19.5'

function HomeArrow({ path, shown, onClick }) {
  return (
    <button type="button" className={`moon-home${shown ? '' : ' away'}`} aria-label="Back to tonight" tabIndex={shown ? 0 : -1} onClick={onClick}>
      <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">
        <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}



// MOON MAP

const ZOOMS = [1, 1.5, 2]

function useWidth(ref) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))

    watcher.observe(ref.current)

    return () => watcher.disconnect()
  }, [ref])

  return width
}

function clampPan(pan, zoom) {
  const room = 1 - 1 / zoom

  return { x: Math.max(-room, Math.min(room, pan.x)), y: Math.max(-room, Math.min(room, pan.y)) }
}

function MoonMap({ tone }) {
  const maps = useMaps()
  const stage = useRef(null)
  const ruler = useRef(null)
  const drag = useRef(null)
  const size = useWidth(stage)

  const sky = useMemo(() => {
    const now = new Date()
    const nights = rulerNights(PLACE, now)
    const tonight = tonightIndex(nights, PLACE, now)
    const notches = notchesFor(nights, PLACE.timeZone)

    return { nights, tonight, notches, home: openingIndex(notches, tonight, PLACE) }
  }, [])

  const [move, setMove] = useState({ time: null, glide: false })
  const [lightAll, setLightAll] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [selected, setSelected] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })

  const index = chosenIndex(sky.notches, sky.home, move.time)
  const notch = sky.notches[index]
  const night = sky.nights[notch.night]
  const tilt = useMemo(() => tiltMoment(sky.notches, index, PLACE), [sky, index])
  const view = useMemo(() => moonView(notch.time, tilt, PLACE), [notch, tilt])
  const moon = moonAt(notch.time)
  const lit = Math.round(moon.lit * 100)
  const phase = phaseName(moon.angle)
  const title = nightName(night.noon, PLACE.timeZone)
  const states = useMemo(() => Object.fromEntries(FEATURES.map(feature => [feature.id, featureState(feature, view)])), [view])
  const picks = FEATURES.filter(feature => states[feature.id].key === 'best').sort((a, b) => states[b.id].score - states[a.id].score).slice(0, 5).map(feature => feature.id)
  const moonDown = tilt !== notch.time ? `The Moon is down at ${clock(notch.time, PLACE.timeZone)}, so it’s shown as it looks at ${clock(tilt, PLACE.timeZone)}.` : ''
  const line = moonLine(phase, lit, states, moonDown)
  const chosen = FEATURES.find(feature => feature.id === selected)
  const sideLit = dot(view.sun, view.right) > 0 ? 'right' : 'left'

  const moveTo = (choose, glide) => setMove(current => {
    const target = choose(chosenIndex(sky.notches, sky.home, current.time))

    return { ...current, time: sky.notches[target].time, glide }
  })

  const step = direction => moveTo(from => Math.max(0, Math.min(sky.notches.length - 1, from + direction)), true)

  const stepNight = direction => moveTo(from => {
    const target = Math.max(0, Math.min(sky.nights.length - 1, sky.notches[from].night + direction))

    return sameTimeIndex(sky.notches, sky.nights, from, target)
  }, true)

  const home = () => setMove({ time: null, glide: false })

  function homeFromArrow() {
    home()
    ruler.current.focus()
  }

  function zoomTo(next) {
    setZoom(next)
    setPan(current => clampPan(current, next))
  }

  function pick(id) {
    setSelected(id)

    if (zoom > 1) {
      const where = FEATURES.find(feature => feature.id === id)
      const point = spot(where)

      setPan(clampPan({ x: dot(point, view.right), y: dot(point, view.up) }, zoom))
    }
  }

  useEffect(() => {
    const element = stage.current

    function wheel(event) {
      if (!event.ctrlKey) return

      event.preventDefault()
      setZoom(current => {
        const next = Math.max(1, Math.min(2, current - event.deltaY * 0.01))

        setPan(p => clampPan(p, next))

        return next
      })
    }

    element.addEventListener('wheel', wheel, { passive: false })

    return () => element.removeEventListener('wheel', wheel)
  }, [])

  function pointerDown(event) {
    if (zoom === 1 || event.target.closest('button')) return

    drag.current = { x: event.clientX, y: event.clientY, pan }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function pointerMove(event) {
    if (!drag.current) return

    const units = size / 2 / zoom

    setPan(clampPan({ x: drag.current.pan.x - (event.clientX - drag.current.x) / units, y: drag.current.pan.y + (event.clientY - drag.current.y) / units }, zoom))
  }

  function keyDown(event) {
    const moves = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }

    if (event.target !== event.currentTarget) return
    if (event.key === '+' || event.key === '=') zoomTo(ZOOMS.find(z => z > zoom) ?? 2)
    else if (event.key === '-') zoomTo([...ZOOMS].reverse().find(z => z < zoom) ?? 1)
    else if (moves[event.key] && zoom > 1) setPan(current => clampPan({ x: current.x + moves[event.key][0], y: current.y + moves[event.key][1] }, zoom))
    else return

    event.preventDefault()
  }

  return (
    <main className="mm-page">
      <div className="inner">
        <h1>Moon map</h1>
        <p className="mm-line" aria-live="polite">{line}</p>



        {/* MOON */}

        <div className="mm-main">
          <div className="mm-stage-box">
            <div
              ref={stage}
              className={`mm-stage${zoom > 1 ? ' zoomed' : ''}`}
              tabIndex={0}
              aria-label="Moon map. Use plus and minus to zoom, arrow keys to move around when zoomed."
              onPointerDown={pointerDown}
              onPointerMove={pointerMove}
              onPointerUp={() => { drag.current = null }}
              onKeyDown={keyDown}
            >
              {maps === 'missing' && <p className="mm-missing">Add NASA’s two Moon files to <code>mockups/moon-map/</code> to see the Moon.</p>}
              {maps && maps !== 'missing' && (
                <>
                  <MoonCanvas maps={maps} view={view} tone={tone} lightAll={lightAll} zoom={zoom} pan={pan} size={size} label={`Moon, ${phase.toLowerCase()}, ${lit}% lit, lit on the ${sideLit}.`} />
                  <Labels view={view} states={states} picks={picks} selected={selected} showAll={showAll} lightAll={lightAll} zoom={zoom} pan={pan} size={size} onPick={pick} />
                </>
              )}
            </div>

            <div className="mm-zoom">
              <button type="button" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => zoomTo(ZOOMS.find(z => z > zoom) ?? 2)}>+</button>
              <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => zoomTo([...ZOOMS].reverse().find(z => z < zoom) ?? 1)}>−</button>
            </div>
          </div>



          {/* SIDE */}

          <div className="mm-side">
            {chosen ? (
              <Card feature={chosen} state={states[chosen.id]} next={nextBest(chosen, sky.nights, notch.night, PLACE.timeZone)} onBack={() => setSelected(null)} />
            ) : (
              <>
                <h2>Easiest to see tonight</h2>
                {picks.length > 0 ? (
                  <ul className="mm-picks">
                    {picks.map(id => {
                      const feature = FEATURES.find(item => item.id === id)

                      return (
                        <li key={id}>
                          <button type="button" onClick={() => pick(id)}>
                            <span className="mm-well" aria-hidden="true"><GearGlyph gear={feature.gear} /></span>
                            <span>
                              <strong>{feature.name}</strong>
                              <small>{kindWords(feature)} · {states[id].words.replace(' tonight', '').replace('. Great time to look!', '')}</small>
                            </span>
                            <svg className="mm-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9.5 6 L15.5 12 L9.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="mm-empty">Nothing stands out tonight. Light the whole Moon to explore every feature.</p>
                )}
              </>
            )}

            <div className="mm-switches">
              <button type="button" aria-pressed={lightAll} onClick={() => setLightAll(on => !on)}><span className="mm-knob" aria-hidden="true" />Light the whole Moon</button>
              <button type="button" aria-pressed={showAll} onClick={() => setShowAll(on => !on)}><span className="mm-knob" aria-hidden="true" />Show all names</button>
            </div>
          </div>



          {/* RULER */}

          <div className="mm-ruler-box">
            <div className="moon-title">
              <HomeArrow path={BACK} shown={index > sky.home} onClick={homeFromArrow} />
              <div>
                <p className="moon-phase">{phase}</p>
                <p className={`moon-night${notch.night === sky.tonight ? ' tonight' : ''}`}>{title} at {clock(notch.time, PLACE.timeZone)}</p>
              </div>
              <HomeArrow path={AHEAD} shown={index < sky.home} onClick={homeFromArrow} />
            </div>

            <MoonRuler
              ref={ruler}
              notches={sky.notches}
              nights={sky.nights}
              tonightNight={sky.tonight}
              index={index}
              glide={move.glide}
              timeZone={PLACE.timeZone}
              valueText={`${title}, ${clock(notch.time, PLACE.timeZone)}, ${phase}, ${lit}% lit`}
              onMove={(target, glide) => moveTo(() => target, glide)}
              onStep={step}
              onNight={stepNight}
              onHome={home}
            />
          </div>
        </div>



        {/* EVERY FEATURE */}

        <div className="mm-all">
          <h2>Every feature on the map</h2>
          {GROUPS.map(group => (
            <div key={group.type} className="mm-group">
              <h3>{group.title}</h3>
              <ul>
                {FEATURES.filter(feature => feature.type === group.type).map(feature => (
                  <li key={feature.id}>
                    <button type="button" aria-pressed={selected === feature.id} className={states[feature.id].key} onClick={() => { pick(feature.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                      {feature.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="mm-credit">Moon map: NASA’s Scientific Visualization Studio (CGI Moon Kit, from Lunar Reconnaissance Orbiter photos). Names: IAU Gazetteer of Planetary Nomenclature. Positions in this mockup are approximate.</p>
        </div>
      </div>
    </main>
  )
}



// PAGE

function Page() {
  return (
    <MemoryRouter initialEntries={['/tools/moon-map']}>
      <PlaceProvider>
        <SettingsProvider>
          <Header />
          <MoonMap tone={variant === 'toned' ? 'toned' : 'natural'} />
          <Footer />
        </SettingsProvider>
      </PlaceProvider>
    </MemoryRouter>
  )
}



// SHEET

const SAMPLES = [
  { title: 'Tonight', date: null },
  { title: 'Wed, Dec 16, 8pm · near first quarter', date: new Date('2026-12-17T02:00:00Z') },
]

function Sample({ maps, date, tone }) {
  const view = useMemo(() => {
    const now = date ?? new Date()

    return moonView(now, now, PLACE)
  }, [date])

  return <MoonCanvas maps={maps} view={view} tone={tone} lightAll={false} size={260} label="Moon sample" />
}

function Sheet() {
  const maps = useMaps()

  return (
    <main className="sheet">
      <h1>Moon map</h1>
      <p>Mockup for the Moon map tool (<code>/tools/moon-map</code>). The Moon is drawn live from NASA’s flat Moon map and height map, lit for the chosen moment in Kansas City. Feature positions are approximate.</p>

      <p><strong>Picked 2026-11-30: B, natural gray</strong> (“Natural looks a lot friendlier”).</p>

      <h2>A. Toned to Starling’s Moon colors</h2>
      <small>The photo’s light and dark are mapped onto Starling’s Moon colors (moon-dark → moon-shadow → crater → moon). Red light follows automatically.</small>
      <p><a href="?v=toned">Open the full page, toned</a></p>

      <h2>B. Natural gray photo</h2>
      <small>NASA’s colors as they are, with the night side in moon-dark. Red light would tint it with a filter.</small>
      <p><a href="?v=natural">Open the full page, natural</a></p>

      <h2>Side by side</h2>
      {maps === 'missing' && <p>Add NASA’s two Moon files to <code>mockups/moon-map/</code> to see the Moon.</p>}
      {maps && maps !== 'missing' && (
        <div className="sheet-grid">
          {SAMPLES.map(sample => (
            <div key={sample.title} className="sheet-row">
              <h3>{sample.title}</h3>
              <figure><Sample maps={maps} date={sample.date} tone="toned" /><figcaption>A. Toned</figcaption></figure>
              <figure><Sample maps={maps} date={sample.date} tone="natural" /><figcaption>B. Natural</figcaption></figure>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')).render(variant ? <Page /> : <Sheet />)
