import { DARK, skyFacts } from './darkScale.js'
import { awayFrom } from './spotWords.js'



// SETTINGS

export const NEAR = { mi: 300, km: 500 }

const KINDS = {
  reserve: 'Dark sky reserve',
  park: 'Dark sky park',
  sanctuary: 'Dark sky sanctuary',
  community: 'Dark sky community',
  urban: 'Urban night sky place',
  'national-park': 'National park',
  'state-park': 'State park',
  'provincial-park': 'Provincial park',
  'local-park': 'Park',
  'reserve-area': 'Nature reserve',
  forest: 'Forest',
  landscape: 'Protected landscape',
  campground: 'Campground',
  viewpoint: 'Viewpoint',
  observatory: 'Observatory',
  planetarium: 'Planetarium',
}

const UNIT_WORDS = { mi: ['mile', 'miles'], km: ['kilometer', 'kilometers'] }
const CAMPGROUND_COUNTRIES = ['US', 'CA']



// WORDS

function saysCampground(place) {
  if (place.country) return CAMPGROUND_COUNTRIES.includes(place.country)
  if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return true

  return place.latitude > 0 && (place.longitude < -50 || place.longitude > 170)
}

export function kindWord(kind, place = null) {
  if (kind === 'campground' && place && !saysCampground(place)) return 'Campsite'

  return KINDS[kind] ?? 'Stargazing place'
}

export function shortAway({ distance, unit, direction }) {
  return distance < 1 ? `under 1 ${unit} away` : `${distance.toLocaleString('en-US')} ${unit} ${direction}`
}

export function placeLine(place, home) {
  const kind = kindWord(place.kind, place)

  return home ? `${kind} · ${shortAway(place.away ?? awayFrom(home, place))}` : kind
}

export function markerName(place, home, cloudy = null) {
  const facts = skyFacts(place.step)
  const parts = [place.name, kindWord(place.kind, place).toLowerCase()]

  if (facts) parts.push(facts.word.toLowerCase())
  if (home) parts.push(shortAway(awayFrom(home, place)))
  if (cloudy !== null) parts.push(cloudy ? 'cloudy in this photo' : 'clear in this photo')

  return parts.join(', ')
}



// NEAR YOU

const OBSERVATORY_KINDS = new Set(['observatory', 'planetarium'])

export function isObservatory(place) {
  return OBSERVATORY_KINDS.has(place.kind)
}

export function markerRank(place) {
  return (place.step ?? 9) * 2 + (isObservatory(place) ? 0 : 1)
}

function isOsm(place) {
  return place.source === 'osm'
}

function byDistance(home, places) {
  return places.map(place => ({ ...place, away: awayFrom(home, place) })).sort((a, b) => a.away.distance - b.away.distance || isOsm(a) - isOsm(b))
}

function within(place) {
  return place.away.distance <= NEAR[place.away.unit]
}

export function isNearHome(home, place) {
  return Boolean(home) && within({ away: awayFrom(home, place) })
}

export function nearRule(home) {
  if (!home) return 'Set your location to see parks, campgrounds, viewpoints and observatories near you.'

  const unit = awayFrom(home, home).unit
  const camps = `${kindWord('campground', home).toLowerCase()}s`

  return `Parks, ${camps}, viewpoints and observatories show within ${NEAR[unit]} ${UNIT_WORDS[unit][1]} of your location.`
}

export function noneNear(home) {
  const unit = awayFrom(home, home).unit

  return `No stargazing places within ${NEAR[unit]} ${UNIT_WORDS[unit][1]} yet.`
}

export function nearPlaces(home, places) {
  return byDistance(home, places.filter(place => !isObservatory(place))).filter(within)
}

export function nearObservatories(home, places) {
  return byDistance(home, places.filter(isObservatory)).filter(within)
}

export function checkLine(place) {
  if (!isOsm(place)) return null

  return isObservatory(place) ? 'Check visiting hours.' : 'Check it’s open at night before you go.'
}



// PICKS

const DARKEST = 1
const DESTINATIONS = new Set(['national-park', 'state-park', 'provincial-park', 'forest'])

function isDestination(place) {
  return !isOsm(place) || DESTINATIONS.has(place.kind)
}

function nearestAt(home, places, darkest) {
  const dark = places.filter(place => !isObservatory(place) && place.step && place.step <= darkest)

  return byDistance(home, dark.filter(isDestination))[0] ?? byDistance(home, dark)[0] ?? null
}

export function skyPicks({ home, homeStep, places }) {
  if (!home) return []

  const dark = homeStep && homeStep <= DARK ? null : nearestAt(home, places, DARK)
  const darkest = homeStep === DARKEST ? null : nearestAt(home, places, DARKEST)

  if (dark && darkest && dark.id === darkest.id) return [{ label: 'Nearest dark sky, and the darkest', place: dark }]

  return [
    ...(dark ? [{ label: 'Nearest dark sky', place: dark }] : []),
    ...(darkest ? [{ label: 'Nearest darkest sky', place: darkest }] : []),
  ]
}



// LINKS

export function findPlace(places, id) {
  return places.find(place => place.id === id) ?? null
}

const OSM_TYPES = { n: 'node', w: 'way', r: 'relation' }

export function osmUrl(place) {
  const [, type, number] = place.id.match(/-([nwr])(\d+)$/) ?? []

  return type ? `https://www.openstreetmap.org/${OSM_TYPES[type]}/${number}` : null
}

export function websiteLink(place) {
  if (place.website) return { href: place.website, text: 'Website' }
  if (isOsm(place)) return osmUrl(place) && { href: osmUrl(place), text: 'On OpenStreetMap' }

  return place.darkSky ? { href: place.darkSky, text: 'Website' } : null
}

export function directionsUrl(place) {
  return `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`
}
