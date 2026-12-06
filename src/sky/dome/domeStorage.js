// DEFAULTS

const STORAGE_KEY = 'starling.dome'
const VERSION = 1
const MAX_RECENTS = 8



// HELPERS

function emptyDome() {
  return { favorites: [], recents: [] }
}

function isStrings(list) {
  return Array.isArray(list) && list.every(item => typeof item === 'string')
}

function cleanDome(saved) {
  const dome = emptyDome()

  if (isStrings(saved.favorites)) {
    dome.favorites = saved.favorites
  }

  if (isStrings(saved.recents)) {
    dome.recents = saved.recents.slice(0, MAX_RECENTS)
  }

  return dome
}



// STORAGE

export function loadDome(storage) {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(STORAGE_KEY))

    if (saved?.version === VERSION) {
      return cleanDome(saved)
    }
  } catch {
    return emptyDome()
  }

  return emptyDome()
}

export function saveDome(state, storage) {
  const { favorites, recents } = state
  const saved = JSON.stringify({ version: VERSION, favorites, recents })

  try {
    const place = storage ?? globalThis.localStorage

    place.setItem(STORAGE_KEY, saved)
  } catch {
    return false
  }

  return true
}



// CHANGES

export function addRecent(state, id) {
  const recents = [id, ...state.recents.filter(recent => recent !== id)].slice(0, MAX_RECENTS)

  return { ...state, recents }
}

export function toggleFavorite(state, id) {
  const favorites = state.favorites.includes(id)
    ? state.favorites.filter(favorite => favorite !== id)
    : [...state.favorites, id]

  return { ...state, favorites }
}
