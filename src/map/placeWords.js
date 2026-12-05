import { DARK, homeSkyLine, skyFacts } from './darkScale.js'
import { awayFrom } from './spotWords.js'



// SETTINGS

export const NEAR = { mi: 300, km: 500 }

const KINDS = {
  reserve: 'Dark sky reserve',
  park: 'Dark sky park',
  sanctuary: 'Dark sky sanctuary',
  community: 'Dark sky community',
  urban: 'Urban night sky place',
}

const UNIT_WORDS = { mi: ['mile', 'miles'], km: ['kilometer', 'kilometers'] }



// WORDS

export function kindWord(kind) {
  return KINDS[kind] ?? 'Stargazing place'
}

function shortAway({ distance, unit, direction }) {
  return distance < 1 ? `under 1 ${unit} away` : `${distance.toLocaleString('en-US')} ${unit} ${direction}`
}

function longAway({ distance, unit, direction }) {
  const [one, many] = UNIT_WORDS[unit]

  if (distance < 1) return `under 1 ${one} away`

  return `${distance.toLocaleString('en-US')} ${distance === 1 ? one : many} ${direction}`
}

export function placeLine(place, home) {
  const kind = kindWord(place.kind)

  return home ? `${kind} · ${shortAway(place.away ?? awayFrom(home, place))}` : kind
}

export function markerName(place, home) {
  const facts = skyFacts(place.step)
  const parts = [place.name, kindWord(place.kind).toLowerCase()]

  if (facts) parts.push(facts.word.toLowerCase())
  if (home) parts.push(shortAway(awayFrom(home, place)))

  return parts.join(', ')
}



// NEAR YOU

function byDistance(home, places) {
  return places.map(place => ({ ...place, away: awayFrom(home, place) })).sort((a, b) => a.away.distance - b.away.distance)
}

export function noneNear(home) {
  const unit = awayFrom(home, home).unit

  return `No certified dark sky places within ${NEAR[unit]} ${UNIT_WORDS[unit][1]} yet.`
}

export function nearPlaces(home, places) {
  return byDistance(home, places).filter(place => place.away.distance <= NEAR[place.away.unit])
}



// ANSWER

export function answerLines({ home, homeStep, places }) {
  if (!home) return null
  if (homeStep && homeStep <= DARK) return { first: homeSkyLine(home.name, homeStep), second: null }

  const dark = byDistance(home, places.filter(place => place.step && place.step <= DARK))[0]

  if (!dark) return null

  const near = dark.away.distance <= NEAR[dark.away.unit]
  const first = near ? `The nearest dark sky is ${dark.name}, ${longAway(dark.away)}.` : `The nearest dark sky is far away: ${dark.name}, ${longAway(dark.away)}.`
  const homeLine = homeSkyLine(home.name, homeStep)

  if (!homeLine) return { first, second: null }

  return { first, second: near ? `${homeLine} At ${dark.name} you’d see it easily.` : homeLine }
}



// LINKS

export function findPlace(places, id) {
  return places.find(place => place.id === id) ?? null
}

export function directionsUrl(place) {
  return `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`
}
