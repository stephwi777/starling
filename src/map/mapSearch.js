import { SearchError, searchTowns } from '../place/placeApi.js'



// HELPERS

function fold(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function asPlace(place) {
  return { kind: 'place', id: place.id, name: place.name, detail: place.kindName, latitude: place.latitude, longitude: place.longitude }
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

export async function searchMap(query, { signal, places = [], findTowns = searchTowns } = {}) {
  const text = query.trim()

  if (!isNewSearch(text, '')) return []

  const wanted = fold(text)
  const ours = places.filter(place => fold(place.name).includes(wanted)).map(asPlace)

  try {
    const towns = await findTowns(text, signal)
    return [...ours, ...towns.map(asTown)]
  } catch (error) {
    if (error.name === 'AbortError') throw error
    if (ours.length) return ours
    throw new SearchError()
  }
}
