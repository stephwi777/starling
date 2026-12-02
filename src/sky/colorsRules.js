import { valueAt } from './colorsSpots.js'
import { opposite } from './colorsSun.js'
import { compass } from './words.js'



// SETTINGS

const RING = [0, 45, 90, 135, 180, 225, 270, 315]
const HAZY = ' A bit hazy, so colors may be soft.'



// HELPERS

function nearestRing(az) {
  return `ring-${RING[Math.round(az / 45) % 8]}`
}

function gap(a, b) {
  const diff = Math.abs(a - b) % 360

  return diff > 180 ? 360 - diff : diff
}

function mean(values) {
  const known = values.filter(value => value !== null)

  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null
}

function round(value) {
  return Math.round(value)
}

function read(weather, date, spot = 'here') {
  const field = name => valueAt(weather, spot, name, date)

  return {
    total: field('cloud_cover'),
    low: field('cloud_cover_low'),
    mid: field('cloud_cover_mid'),
    high: field('cloud_cover_high'),
    showers: field('showers'),
    chance: field('precipitation_probability'),
    temp: field('temperature_2m'),
    humidity: field('relative_humidity_2m'),
  }
}

function showery(values) {
  return (values.showers ?? 0) > 0 || (values.chance ?? 0) >= 40
}

function missing(...values) {
  return values.some(value => value === null || value === undefined)
}



// SUNRISE AND SUNSET

export function sunColor(weather, event, kind, aod) {
  const here = read(weather, event.time)

  if (missing(here.low, here.mid, here.high)) return null

  const canvas = Math.max(here.mid, here.high)
  const toward = mean([nearestRing(event.az), `${kind}-120`, `${kind}-250`].map(spot => valueAt(weather, spot, 'cloud_cover_low', event.time))) ?? here.low
  const dir = compass(event.az)
  const pick = () => {
    if ((here.chance ?? 0) >= 50) return [1, 'Rain is likely around then.']
    if (canvas < 15) return [1, 'Clear skies: a soft glow, but few clouds to catch the color.']
    if (here.low > 70) return [1, 'Thick low clouds overhead will likely hide the color.']
    if (toward > 60) return [1, `A thick bank of low clouds to the ${dir} will likely block the light.`]
    if (canvas >= 25 && canvas <= 75 && here.low < 40 && toward < 30) return [3, `High wispy clouds and a clear gap to the ${dir}.`]
    if (toward >= 30) return [2, `Nice high clouds, but low clouds to the ${dir} may block the light.`]
    return [2, 'Some clouds to catch the light, but not a perfect setup.']
  }

  let [level, reason] = pick()

  if (level > 1 && ((here.humidity ?? 0) > 90 || (aod ?? 0) > 0.5)) {
    level -= 1
    reason += HAZY
  }

  const numbers = [`High ${round(here.high)}%`, `Mid ${round(here.mid)}%`, `Low overhead ${round(here.low)}%`, `Low toward the Sun ${round(toward)}%`]

  if (here.humidity !== null) numbers.push(`Humidity ${round(here.humidity)}%`)
  if (aod !== null && aod !== undefined) numbers.push(`Haze ${aod.toFixed(2)}`)

  return { level, reason, numbers: numbers.join(' · ') }
}



// RAINBOWS AND MOONBOWS

function bowChance(weather, date, lightAz) {
  const here = read(weather, date)
  const towardLight = valueAt(weather, nearestRing(lightAz), 'cloud_cover_low', date)

  if (missing(here.total, here.temp, towardLight)) return null
  if (here.total >= 80 || towardLight >= 80 || here.temp <= 0) return null

  const across = opposite(lightAz)
  const wet = RING.filter(bearing => gap(bearing, across) <= 45).map(bearing => ({ bearing, values: read(weather, date, `ring-${bearing}`) })).filter(spot => showery(spot.values))

  if (!wet.length) return null

  return { here, across, wet, strong: wet.length >= 2 || (showery(here) && here.total <= 70) }
}

export function rainbowAt(weather, date, sky) {
  if (sky.sunAlt <= 0 || sky.sunAlt >= 42) return null

  const chance = bowChance(weather, date, sky.sunAz)

  if (!chance) return null

  const first = chance.wet[0]

  return {
    level: chance.strong ? 3 : 2,
    reason: `Showers to the ${compass(chance.across)} while the Sun is low in the ${compass(sky.sunAz)}.`,
    numbers: `Showers ${compass(first.bearing)} ${(first.values.showers ?? 0).toFixed(1)} mm · Sun ${round(sky.sunAlt)}° high · Cloud here ${round(chance.here.total)}%`,
  }
}

export function moonbowAt(weather, date, sky) {
  if (sky.moonLit < 0.85 || sky.moonAlt <= 0 || sky.moonAlt >= 42 || sky.sunAlt >= -12) return null

  const chance = bowChance(weather, date, sky.moonAz)

  if (!chance) return null

  return {
    level: 2,
    reason: `Passing showers to the ${compass(chance.across)} while the bright Moon is low in the ${compass(sky.moonAz)}. Moonbows usually look white to the eye; photos show the colors.`,
    numbers: `Moon ${round(sky.moonLit * 100)}% lit, ${round(sky.moonAlt)}° high · Showers ${compass(chance.wet[0].bearing)} · Cloud here ${round(chance.here.total)}%`,
  }
}



// HALOS

function haloClouds(weather, date) {
  const here = read(weather, date)

  if (missing(here.low, here.mid, here.high)) return null
  if (here.high < 20 || here.high > 85 || here.low >= 50 || here.mid >= 50) return null

  return { here, thin: here.high >= 35 && here.high <= 75 && here.low + here.mid < 30 }
}

export function sunDogsAt(weather, date, sky) {
  if (sky.sunAlt <= 0 || sky.sunAlt >= 40) return null

  const clouds = haloClouds(weather, date)

  if (!clouds) return null

  const { here } = clouds

  return {
    level: clouds.thin && sky.sunAlt >= 5 && sky.sunAlt <= 30 ? 3 : 2,
    reason: 'Thin high clouds and a low Sun.',
    numbers: `High ${round(here.high)}% · Mid ${round(here.mid)}% · Low ${round(here.low)}% · Sun ${round(sky.sunAlt)}° high`,
  }
}

export function moonHaloAt(weather, date, sky) {
  if (sky.moonAlt <= 0 || sky.moonLit < 0.4 || sky.sunAlt >= -12) return null

  const clouds = haloClouds(weather, date)

  if (!clouds) return null

  const { here } = clouds

  return {
    level: clouds.thin && sky.moonLit >= 0.7 ? 3 : 2,
    reason: 'A veil of thin high clouds under a bright Moon.',
    numbers: `Moon ${round(sky.moonLit * 100)}% lit · High ${round(here.high)}% · Mid ${round(here.mid)}% · Low ${round(here.low)}%`,
  }
}
