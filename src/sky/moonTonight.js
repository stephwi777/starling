import * as Astronomy from 'astronomy-engine'
import { FEATURES } from './moonFeatures.js'
import { moonAt } from './moonFacts.js'
import { dot, spot, sunHeight, sunOnMoon } from './moonMap.js'
import { nearestNotch } from './moonNights.js'
import { observerFor } from './night.js'



// SETTINGS

const HOUR = 60 * 60 * 1000



// STATES

function bestNow(feature, height) {
  if (feature.light === 'low') return height > 1 && height < 18
  if (feature.light === 'high') return height > 40

  return height > 8
}

const BEST_WORDS = {
  low: { short: 'On the shadow line', tonight: 'On the shadow line tonight. Great time to look!', later: 'On the shadow line that night. A great night to look!', earlier: 'On the shadow line that night.' },
  high: { short: 'In bright sunlight', tonight: 'In bright sunlight tonight. Its rays are on show!', later: 'In bright sunlight that night. Its rays will be on show!', earlier: 'In bright sunlight that night.' },
}

function nightWord(when) {
  return when === 'tonight' ? 'tonight' : 'that night'
}

function stateWords(feature, best, when) {
  const night = nightWord(when)

  if (best && BEST_WORDS[feature.light]) return { short: BEST_WORDS[feature.light].short, words: BEST_WORDS[feature.light][when] }
  if (best) return { short: 'Lit', words: `Lit ${night}.` }
  if (feature.light === 'low') return { short: 'Flat in high sunlight', words: `Lit, but flat in high sunlight ${night}.` }

  return { short: 'Dim and low', words: `Lit, but dim and low ${night}.` }
}

export function featureState(feature, view, when = 'tonight') {
  const facing = -dot(spot(feature), view.forward)
  const height = sunHeight(feature, view.sun)

  if (facing < 0.12) return { key: 'edge', short: 'Around the edge', words: `Just around the edge ${nightWord(when)}.`, score: 0, height }
  if (height < 0) return { key: 'shadow', short: 'In shadow', words: `In shadow ${nightWord(when)}.`, score: 0, height }

  const best = bestNow(feature, height)
  const gear = feature.gear === 1 ? 0.15 : feature.gear === 2 ? 0.08 : -0.12
  let score = 0.15

  if (feature.light === 'low' && best) score = 1 - Math.abs(height - 7) / 18
  if (feature.light === 'high' && best) score = 0.55 + height / 200
  if (feature.light === 'any' && best) score = feature.type === 'landing' ? 0.2 : 0.35
  if (best) score += gear

  return { key: best ? 'best' : 'lit', ...stateWords(feature, best, when), score: Math.min(score, 1.2), height }
}

export function tonightPicks(states, lit) {
  if (lit < 3) return []

  return FEATURES
    .filter(feature => states[feature.id].key === 'best')
    .sort((a, b) => states[b.id].score - states[a.id].score)
    .slice(0, 5)
    .map(feature => feature.id)
}

export function nextBest(feature, nights, fromNight, timeZone) {
  for (let i = fromNight + 1; i < nights.length; i++) {
    const time = new Date(nights[i].noon.getTime() + 10 * HOUR)

    if (bestNow(feature, sunHeight(feature, sunOnMoon(time)))) {
      return new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', month: 'short', day: 'numeric' }).format(time)
    }
  }

  return null
}



// MOMENTS

function altitudeOf(body, date, place) {
  const observer = observerFor(place)
  const sky = Astronomy.Equator(body, date, observer, true, true)

  return Astronomy.Horizon(date, observer, sky.ra, sky.dec).altitude
}

export function openingIndex(notches, night, place, now) {
  const current = nearestNotch(notches, now)

  if (notches[current].night === night && altitudeOf('Sun', now, place) < -12 && altitudeOf('Moon', now, place) > 0) return current

  let best = -1
  let height = 0

  notches.forEach((notch, i) => {
    if (notch.night !== night || altitudeOf('Sun', notch.time, place) > -12) return

    const moon = altitudeOf('Moon', notch.time, place)

    if (moon > height) {
      height = moon
      best = i
    }
  })

  if (best !== -1) return best

  const midnight = notches.findIndex(notch => notch.night === night && notch.kind === 'midnight')
  const first = notches.find(notch => notch.night === night)

  return midnight !== -1 ? midnight : nearestNotch(notches, new Date(first.time.getTime() + 12 * HOUR))
}

function crescentEvening(night, place) {
  const sunset = Astronomy.SearchRiseSet('Sun', observerFor(place), -1, night.noon, 0.75)

  if (!sunset) return false

  const time = new Date(sunset.date.getTime() + HOUR / 2)
  const moon = moonAt(time)

  return Math.round(moon.lit * 100) >= 3 && moon.angle < 180 && altitudeOf('Moon', time, place) > 0
}

export function tiltMoment(notches, index, place) {
  const night = notches[index].night
  const start = notches.find(notch => notch.night === night).time

  return Astronomy.SearchHourAngle('Moon', observerFor(place), 0, start).time.date
}



// WORDS

export function sizeWords(feature, country) {
  if (!feature.km) return null

  const value = country === 'US' ? Math.round(feature.km / 1.609344) : feature.km
  const unit = country === 'US' ? 'miles' : 'km'

  return `${value.toLocaleString('en-US')} ${unit} ${feature.long ? 'long' : 'across'}`
}

export function kindWords(feature) {
  return feature.kind ?? (feature.type === 'sea' ? 'Sea' : feature.type === 'crater' ? 'Crater' : 'Feature')
}

const LINES = {
  tonight: { close: 'The Moon is too close to the Sun to see tonight.', full: 'Almost no shadows tonight, so the bright rays shine.', crossing: name => `The shadow line is crossing ${name} tonight.` },
  later: { close: 'The Moon will be too close to the Sun to see.', full: 'Almost no shadows that night, so the bright rays will shine.', crossing: name => `The shadow line will be crossing ${name}.` },
  earlier: { close: 'The Moon was too close to the Sun to see.', full: 'Almost no shadows that night, so the bright rays shone.', crossing: name => `The shadow line was crossing ${name}.` },
}

export function crescentBack(nights, fromNight, tonight, place) {
  const found = nights.findIndex((night, i) => i > fromNight && i <= fromNight + 7 && crescentEvening(night, place))

  if (found === -1) return null
  if (found === tonight) return 'Look for a thin crescent low in the west after sunset tonight.'

  const far = Math.abs(found - tonight) > 6
  const day = new Intl.DateTimeFormat('en-US', { timeZone: place.timeZone, weekday: 'long', ...(far && { month: 'long', day: 'numeric' }) }).format(nights[found].noon)

  if (found < tonight) return `It came back as a thin crescent low in the west after sunset on ${day}.`
  return `Look for a thin crescent low in the west after sunset on ${day}.`
}

export function moonLine(lit, states, when, back = null) {
  const lines = LINES[when]

  if (lit < 3) return `${lines.close}${back ? ` ${back}` : ''} Light the whole Moon to explore!`
  if (lit > 97) return lines.full

  const crossing = FEATURES
    .filter(feature => (feature.type === 'sea' || feature.km > 90) && states[feature.id].key !== 'edge')
    .map(feature => ({ feature, gap: Math.abs(states[feature.id].height) }))
    .sort((a, b) => a.gap - b.gap)[0]

  const name = crossing && (crossing.feature.type === 'sea' || crossing.feature.the ? `the ${crossing.feature.name}` : crossing.feature.name)
  return crossing && crossing.gap < 6 ? lines.crossing(name) : ''
}



// FACTS

export const MOON_FACTS = [
  'The Moon always shows us the same face, because it turns exactly once each time it circles Earth.',
  'The dark “seas” are old lava that flooded giant craters more than 3 billion years ago.',
  'The Moon drifts about 4 centimeters (1.5 inches) farther from Earth every year.',
  'A slow wobble lets us see about 59% of the Moon over a month, not just half.',
  'Footprints left by the Apollo astronauts could last millions of years, with no wind to blow them away.',
  'Moonlight is sunlight bouncing off the Moon, which is actually about as dark as worn pavement.',
  'The Moon is a little more than a quarter as wide as Earth.',
  'On a thin crescent, look for earthshine: the dark part glows faintly with sunlight bounced off Earth.',
]

export function moonFact(date) {
  const day = Math.floor(date.getTime() / (24 * HOUR))

  return MOON_FACTS[day % MOON_FACTS.length]
}
