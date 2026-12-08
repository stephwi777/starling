import { useEffect, useState } from 'react'
import { fetchJson } from '../../fetchWithin.js'
import { archiveUrl, firstLoaded, parseChances, parseFlares, parseRegions, parseStorm, slotsBefore } from '../../sky/sunData.js'



// SETTINGS

const NOAA = 'https://services.swpc.noaa.gov'
const TRIES = 24
const WAIT = 8000
const EVERY = 15 * 60 * 1000



// LOADING

function loads(src) {
  return new Promise(resolve => {
    const image = new Image()

    const done = result => {
      clearTimeout(timer)
      image.onload = image.onerror = null
      if (!result) image.src = ''
      resolve(result)
    }

    const timer = setTimeout(() => done(false), WAIT)

    image.onload = () => done(true)
    image.onerror = () => done(false)
    image.src = src
  })
}

function newestPicture(now) {
  return firstLoaded(slotsBefore(now, TRIES), slot => loads(archiveUrl('HMIIC', slot, 256)))
}

async function noaa(path, parse) {
  try {
    return { ok: true, value: parse(await fetchJson(`${NOAA}${path}`)) }
  } catch {
    return { ok: false, value: null }
  }
}



// HOOK

export function refreshSlot(now) {
  return Math.floor(now.getTime() / EVERY)
}

function useSunData(now, timeZone) {
  const [data, setData] = useState(null)
  const slot = refreshSlot(now)

  useEffect(() => {
    let live = true
    const moment = new Date()

    Promise.all([
      newestPicture(moment),
      noaa('/json/solar_regions.json', parseRegions),
      noaa('/json/goes/primary/xray-flares-7-day.json', parseFlares),
      noaa('/json/solar_probabilities.json', parseChances),
      noaa('/products/noaa-scales.json', scales => parseStorm(scales, moment, timeZone)),
    ]).then(([newest, days, flares, chances, storm]) => {
      if (!live) return

      setData({
        newest: newest ?? slotsBefore(moment, 1)[0],
        pictureFound: newest !== null,
        days: days.value ?? {},
        flares: flares.value ?? [],
        chances: chances.value,
        storm: storm.value,
        failed: { regions: !days.ok, flares: !flares.ok, chances: !chances.ok, storm: !storm.ok },
      })
    })

    return () => {
      live = false
    }
  }, [slot, timeZone])

  return data
}

export default useSunData
