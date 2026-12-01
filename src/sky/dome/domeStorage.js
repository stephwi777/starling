import { GEAR_PRESETS } from './gear.js'



// DEFAULTS

const STORAGE_KEY = 'starling.dome'
const VERSION = 1
const MAX_RECENTS = 8
const KINDS = ['binoculars', 'telescope']



// HELPERS

function emptyDome() {
  return { favorites: [], recents: [], setups: [], gearId: null }
}

function isStrings(list) {
  return Array.isArray(list) && list.every(item => typeof item === 'string')
}

function isSetup(setup) {
  return (
    typeof setup?.id === 'string' &&
    typeof setup.name === 'string' &&
    KINDS.includes(setup.kind) &&
    Number.isFinite(setup.power) &&
    setup.power > 0 &&
    Number.isFinite(setup.field) &&
    setup.field > 0
  )
}

function cleanDome(saved) {
  const dome = emptyDome()

  if (isStrings(saved.favorites)) {
    dome.favorites = saved.favorites
  }

  if (isStrings(saved.recents)) {
    dome.recents = saved.recents.slice(0, MAX_RECENTS)
  }

  if (Array.isArray(saved.setups) && saved.setups.every(isSetup)) {
    dome.setups = saved.setups
  }

  if (typeof saved.gearId === 'string') {
    dome.gearId = saved.gearId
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
  const { favorites, recents, setups, gearId } = state
  const saved = JSON.stringify({ version: VERSION, favorites, recents, setups, gearId })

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

export function chosenSetup(state) {
  if (!state.gearId) {
    return null
  }

  return (
    GEAR_PRESETS.find(setup => setup.id === state.gearId) ??
    state.setups.find(setup => setup.id === state.gearId) ??
    null
  )
}
