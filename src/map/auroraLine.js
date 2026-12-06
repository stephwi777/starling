import { estimateGrid } from '../sky/auroraGrid.js'
import { viewLines } from '../sky/auroraLines.js'
import { cloudAt } from '../sky/auroraPlaces.js'
import { firstBlock, hourWord, makeBlocks, sunAltitude } from '../sky/auroraTimes.js'
import { judge } from '../sky/auroraWords.js'
import { buildData, SOURCES } from '../sky/useAuroraData.js'



// SETTINGS

export const AURORA_HEADING = 'Aurora tonight'
export const AURORA_NOTE = 'Starling’s estimate from NOAA’s forecast.'
export const AURORA_TOOL = '/tools/aurora'

const HOUR = 60 * 60 * 1000
const CLOUDY = 75
const CLOUDS = 'Clouds may be in the way here.'



// WORDS

function words(eyes, camera, gaps, when, hemisphere) {
  const facing = hemisphere > 0 ? 'north' : 'south'

  if (eyes.level === 2 && gaps) return `Aurora possible ${when}. Look ${facing} through gaps in the clouds.`
  if (eyes.level === 2) return `Aurora likely ${when}. Look ${facing}. It could reach high into the sky!`
  if (eyes.level === 1) return `Aurora possible ${when}, low in the ${facing}ern sky.`
  if (camera.level > 0) return `A phone camera may catch a faint aurora ${when}, facing ${facing}.`

  return null
}



// LINE

export function auroraLine(data, home) {
  if (!data) return null

  const blocks = makeBlocks(data.kpRows, data.now, data.kpNow, home)
  const opening = firstBlock(blocks, data.now, home)
  const block = blocks.find(each => each.id === opening)

  if (block.night !== 'Tonight') return null

  const hemisphere = home.latitude >= 0 ? 1 : -1
  const grid = block.isNow ? data.grid : estimateGrid(data.grid, block.kp - data.kpNow, (block.mid - data.forecastTime) / HOUR)
  const lines = viewLines(grid, hemisphere)
  const alt = sunAltitude(block.mid, home.latitude, home.longitude)
  const eyes = judge(home.latitude, lines.eyesAt(home.longitude), alt, null)
  const camera = judge(home.latitude, lines.cameraAt(home.longitude), alt, null)
  const cloud = cloudAt(data.weather?.[0] ?? null, block.mid)
  const gaps = judge(home.latitude, lines.eyesAt(home.longitude), alt, cloud).reason === 'gaps'
  const when = block.isNow ? 'right now' : `around ${hourWord(block.mid, home.timeZone)}`
  const text = words(eyes, camera, gaps, when, hemisphere)

  if (!text) return null

  return { text: cloud !== null && cloud > CLOUDY ? `${text} ${CLOUDS}` : text }
}



// LOADING

export function homeWeatherUrl(home) {
  return `https://api.open-meteo.com/v1/forecast?latitude=${home.latitude.toFixed(2)}&longitude=${home.longitude.toFixed(2)}&hourly=cloud_cover&forecast_days=2&timezone=GMT`
}

async function grab(url, signal, fetcher) {
  try {
    const response = await fetcher(url, { signal })

    return response.ok ? await response.json() : null
  } catch (error) {
    if (error.name === 'AbortError') throw error

    return null
  }
}

export async function loadAuroraLine(home, now, { signal, fetcher = fetch } = {}) {
  const [ovation, kp, weather] = await Promise.all([SOURCES.ovation, SOURCES.kp, homeWeatherUrl(home)].map(url => grab(url, signal, fetcher)))

  if (!ovation || !kp) return null

  return auroraLine(buildData({ ovation, kp, weather: weather ?? undefined }, now), home)
}
