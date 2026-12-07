// STATIONS

export const STATIONS = [
  { id: 'iss', name: 'ISS', long: 'the ISS', catalog: 25544, standard: -2.3 },
  { id: 'tiangong', name: 'Tiangong', long: 'Tiangong', catalog: 48274, standard: -0.5 },
  { id: 'hubble', name: 'Hubble', long: 'Hubble', catalog: 20580, standard: 2.0 },
]



// SETTINGS

const KEY = 'starling.orbits'
const HOUR = 60 * 60 * 1000
export const FRESH = 12 * HOUR
const GAP = 2 * HOUR
export const STALE = 72 * HOUR
const EMPTY = { iss: null, tiangong: null, hubble: null }

function source(station) {
  return `https://celestrak.org/NORAD/elements/gp.php?CATNR=${station.catalog}&FORMAT=JSON`
}



// CACHE

function readCache(storage) {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(KEY))

    return saved && Number.isFinite(saved.triedAt) ? { ...saved, orbits: { ...EMPTY, ...saved.orbits } } : null
  } catch {
    return null
  }
}

function writeCache(storage, saved) {
  try {
    (storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify(saved))
  } catch {
    return
  }
}



// RESULT

function result(saved, now) {
  if (!saved || !Object.values(saved.orbits).some(Boolean)) return { orbits: { ...EMPTY }, status: 'failed', fetchedAt: null }

  return { orbits: saved.orbits, status: now.getTime() - saved.fetchedAt > STALE ? 'stale' : 'ready', fetchedAt: saved.fetchedAt }
}

async function fetchOne(fetcher, station) {
  const response = await fetcher(source(station))

  if (!response.ok) throw new Error(`Orbit request failed with ${response.status}`)

  const [orbit] = await response.json()

  if (!orbit?.MEAN_MOTION) throw new Error('Orbit came back empty')
  return orbit
}



// LOADING

export async function loadOrbits({ fetcher = globalThis.fetch, storage, now = new Date(), force = false } = {}) {
  const cached = readCache(storage)
  const time = now.getTime()

  if (cached?.fetchedAt && time - cached.fetchedAt < FRESH) return result(cached, now)
  if (cached && !force && time - cached.triedAt < GAP) return result(cached, now)

  const answers = await Promise.allSettled(STATIONS.map(station => fetchOne(fetcher, station)))
  const worked = answers.some(answer => answer.status === 'fulfilled')
  const old = cached?.orbits ?? EMPTY
  const orbits = Object.fromEntries(STATIONS.map((station, i) => [station.id, answers[i].status === 'fulfilled' ? answers[i].value : old[station.id]]))
  const saved = worked ? { orbits, fetchedAt: time, triedAt: time } : { orbits: old, fetchedAt: cached?.fetchedAt ?? null, triedAt: time }

  writeCache(storage, saved)
  return result(saved, now)
}



// STORE

let state = { orbits: { ...EMPTY }, status: 'loading', fetchedAt: null, version: 0 }
const listeners = new Set()

export function orbitState() {
  return state
}

export function setOrbitState(next) {
  state = { ...state, ...next, version: state.version + 1 }
  listeners.forEach(listener => listener())
}

export function subscribeOrbits(listener) {
  listeners.add(listener)

  return () => listeners.delete(listener)
}
