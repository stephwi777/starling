import { useEffect, useMemo, useState } from 'react'
import { fetchJson } from '../fetchWithin.js'
import { forecastFor } from './forecastStore.js'
import { toGrid } from './auroraGrid.js'
import { TOWNS } from './auroraPlaces.js'
import { kpNow, parseKp } from './auroraTimes.js'



// SOURCES

const NOAA = 'https://services.swpc.noaa.gov'
const MINUTE = 60 * 1000

export const SOURCES = {
  ovation: `${NOAA}/json/ovation_aurora_latest.json`,
  minutes: `${NOAA}/json/planetary_k_index_1m.json`,
  speed: `${NOAA}/products/summary/solar-wind-speed.json`,
  field: `${NOAA}/products/summary/solar-wind-mag-field.json`,
  kp: `${NOAA}/products/noaa-planetary-k-index-forecast.json`,
}

const FEEDS = [...Object.keys(SOURCES), 'weather']

const EVERY = [
  [5 * MINUTE, ['ovation', 'minutes', 'speed', 'field']],
  [30 * MINUTE, ['kp']],
  [60 * MINUTE, ['weather']],
]

export function dueFeeds(askedAt, now) {
  return EVERY.flatMap(([every, keys]) => keys.filter(key => now - (askedAt[key] ?? 0) >= every))
}

export function townsUrl() {
  const lats = TOWNS.map(spot => spot.lat.toFixed(2)).join(',')
  const lons = TOWNS.map(spot => spot.lon.toFixed(2)).join(',')
  return `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&hourly=cloud_cover&forecast_days=4&timezone=GMT`
}

export async function loadWeather(place, { signal, fetcher } = {}) {
  const [home, towns] = await Promise.all([
    forecastFor(place, { signal, fetcher }).catch(() => null),
    fetchJson(townsUrl(), { signal, fetcher }).catch(() => []),
  ])

  if (signal?.aborted) throw signal.reason

  return [home, ...[towns].flat()]
}



// DATA

export function buildData({ ovation, kp, minutes, speed, field, weather }, now) {
  if (!ovation) return null

  const kpRows = kp ? parseKp(kp) : []
  const minuteKp = minutes?.at(-1)?.estimated_kp ?? null

  return {
    now,
    grid: toGrid(ovation),
    forecastTime: new Date(ovation['Forecast Time']),
    kpRows,
    kpNow: kpNow(kpRows, now, minuteKp ?? 0),
    minuteKp,
    speed: speed?.[0]?.proton_speed ?? null,
    bz: field?.[0]?.bz_gsm ?? null,
    weather: weather ? [weather].flat() : null,
  }
}



// HOOK

export function useAuroraData(place) {
  const [parts, setParts] = useState({})
  const [failed, setFailed] = useState(false)
  const placeKey = `${place.latitude},${place.longitude}`

  useEffect(() => {
    const controller = new AbortController()
    const askedAt = {}

    function load(key) {
      const asking = key === 'weather' ? loadWeather(place, { signal: controller.signal }) : fetchJson(SOURCES[key], { signal: controller.signal })

      askedAt[key] = Date.now()
      asking
        .then(json => setParts(current => ({ ...current, [key]: json, now: new Date(), ...(key === 'weather' && { weatherFor: `${place.latitude},${place.longitude}` }) })))
        .catch(() => {
          if (!controller.signal.aborted && key === 'ovation') setFailed(true)
        })
    }

    FEEDS.forEach(load)

    const check = () => {
      if (!document.hidden) dueFeeds(askedAt, Date.now()).forEach(load)
    }

    const timer = setInterval(check, MINUTE)

    document.addEventListener('visibilitychange', check)

    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [place])

  const data = useMemo(() => buildData({ ...parts, weather: parts.weatherFor === placeKey ? parts.weather : undefined }, parts.now), [parts, placeKey])

  return { data, error: data ? null : failed }
}
