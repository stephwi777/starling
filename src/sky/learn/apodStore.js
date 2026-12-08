import { fetchApod } from './apod.js'



// SETTINGS

const KEY = 'starling.apod.v2'



// CACHE

function readCache(storage) {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(KEY))

    return saved && saved.apod && typeof saved.apod.date === 'string' ? saved : null
  } catch {
    return null
  }
}

function writeCache(storage, apod) {
  try {
    (storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify({ apod }))
  } catch {
    return
  }
}



// LOADING

const APOD_ZONE = 'America/New_York'
const apodDay = new Intl.DateTimeFormat('en-CA', { timeZone: APOD_ZONE })

export function apodDayOf(now) {
  return apodDay.format(now)
}

export async function loadApod({ fetcher = globalThis.fetch, storage, now = new Date() } = {}) {
  const cached = readCache(storage)
  const today = apodDayOf(now)

  if (cached && cached.apod.date === today) return { apod: cached.apod, status: 'ready' }

  try {
    const apod = await fetchApod(fetcher)

    writeCache(storage, apod)

    return { apod, status: 'ready' }
  } catch {
    return cached ? { apod: cached.apod, status: 'ready' } : { apod: null, status: 'failed' }
  }
}
