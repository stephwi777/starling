import { kindWord } from './placeWords.js'



// SETTINGS

const SIZE = 5
const KM_PER_DEGREE = 111.32



// SQUARES

export function cellId(lat, lon) {
  const south = Math.floor(lat / SIZE) * SIZE
  const west = Math.floor(lon / SIZE) * SIZE

  return `${Math.abs(south)}${south < 0 ? 's' : 'n'}${Math.abs(west)}${west < 0 ? 'w' : 'e'}`
}

function wrapped(lon) {
  return ((((lon + 180) % 360) + 360) % 360) - 180
}

export function cellsInView({ west, south, east, north }) {
  const ids = new Set()
  const top = Math.min(north, 85)

  for (let lat = Math.floor(Math.max(south, -85) / SIZE) * SIZE; lat <= top; lat += SIZE) {
    for (let lon = Math.floor(west / SIZE) * SIZE; lon <= east; lon += SIZE) ids.add(cellId(lat + SIZE / 2, wrapped(lon + SIZE / 2)))
  }

  return [...ids]
}

export function cellsNear(home, km) {
  const lat = km / KM_PER_DEGREE
  const lon = Math.min(180, km / (KM_PER_DEGREE * Math.max(Math.cos((home.latitude * Math.PI) / 180), 0.01)))

  return cellsInView({ west: home.longitude - lon, south: home.latitude - lat, east: home.longitude + lon, north: home.latitude + lat })
}

export function cellOfId(id) {
  return id?.match(/-(\d+[ns]\d+[ew])-(?:[nwr]\d+|hand)$/)?.[1] ?? null
}



// LOADING

export function makeCellLoader({ fetcher = fetch, base }) {
  const squares = new Map()
  let list = null

  async function getJson(url) {
    try {
      const response = await fetcher(url)
      return response.ok ? await response.json() : null
    } catch {
      return null
    }
  }

  function known() {
    list ??= getJson(`${base}cells.json`).then(ids => {
      if (!Array.isArray(ids)) list = null
      return new Set(Array.isArray(ids) ? ids : [])
    })

    return list
  }

  function square(id) {
    if (!squares.has(id)) {
      squares.set(id, getJson(`${base}${id}.json`).then(found => {
        if (!found?.places) {
          squares.delete(id)
          return []
        }

        return found.places.map(place => ({ ...place, kindName: kindWord(place.kind, place), source: 'osm' }))
      }))
    }

    return squares.get(id)
  }

  async function load(ids) {
    const have = await known()
    const lists = await Promise.all(ids.filter(id => have.has(id)).map(square))

    return lists.flat()
  }

  return { known, load }
}
