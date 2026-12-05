import { SearchError, searchTowns } from '../place/placeApi.js'
import { DARK } from './darkScale.js'
import { isObservatory, shortAway } from './placeWords.js'
import { awayFrom } from './spotWords.js'



// SETTINGS

export const MAX_PLACES = 5

const KIND_WORDS = [
  [/^(dark( sky| skies)?|stargazing|star gazing|night sky|night skies|stars|astronomy|milky way)$/, place => !isObservatory(place) && place.step && place.step <= DARK],
  [/^(darkest( sky| skies)?|pure dark(ness)?)$/, place => !isObservatory(place) && place.step === 1],
  [/^camp(ing|grounds?|sites?)?$/, place => place.kind === 'campground'],
  [/^(observator(y|ies)|planetari(um|ums|a)|telescopes?)$/, isObservatory],
  [/^(viewpoints?|overlooks?|lookouts?|scenic views?)$/, place => place.kind === 'viewpoint'],
]



// HELPERS

function fold(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function matchRank(name, wanted) {
  if (name === wanted) return 0
  if (name.startsWith(wanted)) return 1
  if (name.includes(` ${wanted}`)) return 2

  return 3
}

function bestPlaces(places, wanted, home) {
  const found = places.flatMap(place => {
    const name = fold(place.name)

    return name.includes(wanted) ? [{ place, rank: matchRank(name, wanted), away: home ? awayFrom(home, place).distance : 0 }] : []
  })

  return found.sort((a, b) => a.rank - b.rank || a.away - b.away).slice(0, MAX_PLACES).map(each => each.place)
}

function nearestOfKind(places, fits, home) {
  return places.filter(fits).map(place => ({ place, away: awayFrom(home, place).distance })).sort((a, b) => a.away - b.away).slice(0, MAX_PLACES).map(each => each.place)
}

function asPlace(place, home) {
  const detail = home ? `${place.kindName} · ${shortAway(awayFrom(home, place))}` : place.kindName

  return { kind: 'place', id: place.id, name: place.name, detail, latitude: place.latitude, longitude: place.longitude }
}

function asTown(town) {
  const id = `${town.name} ${town.latitude} ${town.longitude}`
  const detail = [town.region, town.country].filter(Boolean).join(', ')

  return { kind: 'town', id, name: town.name, detail, country: town.country, feature: town.feature ?? '', latitude: town.latitude, longitude: town.longitude }
}



// SEARCH

export function isNewSearch(text, last) {
  return text.length >= 2 && text !== last
}

export async function searchMap(query, { signal, places = [], home = null, findTowns = searchTowns } = {}) {
  const text = query.trim()

  if (!isNewSearch(text, '')) return []

  const wanted = fold(text)
  const kindWord = home && KIND_WORDS.find(([pattern]) => pattern.test(wanted))

  if (kindWord) return nearestOfKind(places, kindWord[1], home).map(place => asPlace(place, home))

  const ours = bestPlaces(places, wanted, home).map(place => asPlace(place, home))

  try {
    const towns = await findTowns(text, signal)
    return [...ours, ...towns.map(asTown)]
  } catch (error) {
    if (error.name === 'AbortError') throw error
    if (ours.length) return ours
    throw new SearchError()
  }
}
