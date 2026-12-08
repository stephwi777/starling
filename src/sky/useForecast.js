import { useEffect, useState } from 'react'
import { forecastFor, keptForecast } from './forecastStore.js'
import { weatherUrl } from './weather.js'



// FAILURE

export function afterFailure(previous, key) {
  return previous.key === key && previous.raw ? previous : { key, raw: null, status: 'failed' }
}



// SHOWN

export function shownForecast(forecast, saved, key) {
  if (saved) return { key, raw: saved, status: 'ready' }

  return forecast.key === key ? forecast : { raw: null, status: 'loading' }
}



// HOOK

export function useForecast(place, refresh = 0) {
  const key = weatherUrl(place)
  const [forecast, setForecast] = useState({ key: '', raw: null, status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    forecastFor(place, { signal: controller.signal })
      .then(raw => setForecast({ key, raw, status: 'ready' }))
      .catch(() => {
        if (!controller.signal.aborted) setForecast(previous => afterFailure(previous, key))
      })

    return () => controller.abort()
  }, [place, key, refresh])

  return shownForecast(forecast, keptForecast(place), key)
}
