import { fetchWithin } from '../fetchWithin.js'
import { SHARP_AREA } from './cloudMath.js'
import { capabilitiesUrl, SHARP_LAYER, WORLD_LAYER } from './cloudUrls.js'



// SETTINGS

const MINUTE = 60000
const HOUR = 60 * MINUTE
const STEP = 15 * MINUTE
const FRAMES = 13



// TIMES

export function readTimes(xml) {
  const match = xml.match(/<Dimension[^>]*name="time"[^>]*>([^<]*)<\/Dimension>/)

  if (!match) return []

  return match[1].trim().split(',').map(text => Date.parse(text.trim())).filter(Number.isFinite).sort((a, b) => a - b)
}

async function listTimes(layer, signal, fetcher) {
  try {
    return await fetchWithin(capabilitiesUrl(layer), async response => (response.ok ? readTimes(await response.text()) : []), { signal, fetcher })
  } catch (error) {
    if (error.name === 'AbortError') throw error

    return []
  }
}



// FRAMES

const inside = (home, area) => home.latitude >= area.south && home.latitude <= area.north && home.longitude >= area.west && home.longitude <= area.east

export function photoFrames({ sharp, world, home }) {
  const useSharp = sharp.length > 0 && (!home || inside(home, SHARP_AREA))

  if (!useSharp) {
    return world.filter(time => time >= world.at(-1) - 3 * HOUR).map(time => ({ time, world: time, worldNext: null, blend: 0, sharp: false }))
  }

  const nearest = target => sharp.reduce((best, time) => (Math.abs(time - target) < Math.abs(best - target) ? time : best))

  return Array.from({ length: FRAMES }, (_, i) => nearest(sharp.at(-1) - (FRAMES - 1 - i) * STEP)).map(time => {
    if (world.length === 0) return { time, world: time, worldNext: null, blend: 0, sharp: true }

    const before = world.findLast(t => t <= time) ?? world[0]
    const found = world.find(t => t > time)
    const after = found !== undefined && found > before ? found : null
    const blend = after ? Math.min(Math.max((time - before) / (after - before), 0), 1) : 0

    return { time, world: before, worldNext: after, blend, sharp: true }
  })
}

export async function loadFrames(home, { signal, fetcher } = {}) {
  const [sharp, world] = await Promise.all([listTimes(SHARP_LAYER, signal, fetcher), listTimes(WORLD_LAYER, signal, fetcher)])

  return photoFrames({ sharp, world, home })
}

export function nextFrame(index, count) {
  return index + 1 < count ? index + 1 : null
}
