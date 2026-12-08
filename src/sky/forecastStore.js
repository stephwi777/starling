import { fetchWeather, weatherUrl } from './weather.js'



// SETTINGS

const HOUR = 60 * 60 * 1000



// ONE COPY PER PLACE

const kept = new Map()

export function forgetForecasts() {
  kept.clear()
}

export function keptForecast(place) {
  return kept.get(weatherUrl(place))?.raw ?? null
}

function freshEnough(entry, now) {
  return entry?.raw && Math.floor(entry.at / HOUR) === Math.floor(now / HOUR)
}

function untilStopped(asking, signal) {
  if (!signal) return asking

  return new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason)

    signal.addEventListener('abort', stop, { once: true })
    asking.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop))
  })
}

export function forecastFor(place, { signal, fetcher, now = Date.now() } = {}) {
  const key = weatherUrl(place)
  const entry = kept.get(key) ?? {}

  if (signal?.aborted) return Promise.reject(signal.reason)
  if (freshEnough(entry, now)) return Promise.resolve(entry.raw)

  entry.asking ??= fetchWeather(place, undefined, fetcher)
    .then(raw => {
      kept.set(key, { raw, at: now })

      return raw
    })
    .catch(error => {
      entry.asking = null
      if (entry.raw) return entry.raw

      throw error
    })

  entry.asking.catch(() => {})
  kept.set(key, entry)

  return untilStopped(entry.asking, signal)
}
