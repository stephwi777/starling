import { expect, test } from 'vitest'
import { moonbowAt, moonHaloAt, rainbowAt, sunColor, sunDogsAt } from './colorsRules.js'



// HELPERS

const TIME = new Date(1800000000000)
const IDS = ['here', 'ring-0', 'ring-45', 'ring-90', 'ring-135', 'ring-180', 'ring-225', 'ring-270', 'ring-315', 'sunset-120', 'sunset-250', 'sunrise-120', 'sunrise-250']
const CALM = { cloud_cover: 30, cloud_cover_low: 10, cloud_cover_mid: 20, cloud_cover_high: 45, showers: 0, precipitation_probability: 0, temperature_2m: 8, relative_humidity_2m: 60 }

function weather(here = {}, others = {}) {
  const spots = Object.fromEntries(IDS.map(id => {
    const values = { ...CALM, ...(id === 'here' ? here : {}), ...(others[id] ?? {}) }

    return [id, Object.fromEntries(Object.entries(values).map(([field, value]) => [field, [value]]))]
  }))

  return { times: [TIME.getTime()], spots }
}

const SUNSET = { time: TIME, az: 225 }



// SUNRISE AND SUNSET

test('high wispy clouds and a clear gap make a lovely sunset', () => {
  const result = sunColor(weather({}, { 'ring-225': { cloud_cover_low: 15 }, 'sunset-120': { cloud_cover_low: 15 }, 'sunset-250': { cloud_cover_low: 15 } }), SUNSET, 'sunset', null)

  expect(result.level).toBe(3)
  expect(result.reason).toBe('High wispy clouds and a clear gap to the southwest.')
  expect(result.numbers).toBe('High 45% · Mid 20% · Low overhead 10% · Low toward the Sun 15% · Humidity 60%')
})

test('a bank of low clouds toward the Sun blocks the light', () => {
  const low = { cloud_cover_low: 80 }
  const result = sunColor(weather({}, { 'ring-225': low, 'sunset-120': low, 'sunset-250': low }), SUNSET, 'sunset', null)

  expect(result.level).toBe(1)
  expect(result.reason).toBe('A thick bank of low clouds to the southwest will likely block the light.')
})

test('clear skies give only a soft glow', () => {
  const result = sunColor(weather({ cloud_cover_mid: 5, cloud_cover_high: 5 }), SUNSET, 'sunset', null)

  expect(result.level).toBe(1)
  expect(result.reason).toBe('Clear skies: a soft glow, but few clouds to catch the color.')
})

test('damp air mutes a lovely sunset by one step and says so', () => {
  const result = sunColor(weather({ relative_humidity_2m: 95 }), SUNSET, 'sunset', null)

  expect(result.level).toBe(2)
  expect(result.reason).toMatch(/ A bit hazy, so colors may be soft\.$/)
})

test('a missing cloud value gives no guess', () => {
  expect(sunColor(weather({ cloud_cover_low: null }), SUNSET, 'sunset', null)).toBe(null)
})



// RAINBOWS

const LOW_SUN = { sunAlt: 26, sunAz: 225, moonAlt: -30, moonAz: 0, moonLit: 0.2 }
const SHOWER_NE = { 'ring-45': { showers: 0.4 } }

test('showers opposite a low Sun may make a rainbow', () => {
  const result = rainbowAt(weather({ cloud_cover: 40 }, SHOWER_NE), TIME, LOW_SUN)

  expect(result.level).toBe(2)
  expect(result.reason).toBe('Showers to the northeast while the Sun is low in the southwest.')
})

test('no rainbow with a high Sun, below freezing, or a missing value', () => {
  expect(rainbowAt(weather({ cloud_cover: 40 }, SHOWER_NE), TIME, { ...LOW_SUN, sunAlt: 50 })).toBe(null)
  expect(rainbowAt(weather({ cloud_cover: 40, temperature_2m: -2 }, SHOWER_NE), TIME, LOW_SUN)).toBe(null)
  expect(rainbowAt(weather({ cloud_cover: null }, SHOWER_NE), TIME, LOW_SUN)).toBe(null)
})



// MOONBOWS

const LOW_MOON = { sunAlt: -20, sunAz: 300, moonAlt: 15, moonAz: 225, moonLit: 0.89 }

test('a bright low Moon with showers opposite may make a moonbow, never more than maybe', () => {
  const result = moonbowAt(weather({}, { 'ring-45': { showers: 0.6 }, 'ring-90': { showers: 0.6 } }), TIME, LOW_MOON)

  expect(result.level).toBe(2)
  expect(result.reason).toContain('Moonbows usually look white to the eye')
})

test('a Moon that is not bright enough makes no moonbow', () => {
  expect(moonbowAt(weather({}, SHOWER_NE), TIME, { ...LOW_MOON, moonLit: 0.6 })).toBe(null)
})



// HALOS

test('thin high clouds and a low Sun give a good chance of sun dogs', () => {
  const result = sunDogsAt(weather({ cloud_cover_high: 60, cloud_cover_mid: 10, cloud_cover_low: 5 }), TIME, { ...LOW_SUN, sunAlt: 15 })

  expect(result.level).toBe(3)
  expect(result.reason).toBe('Thin high clouds and a low Sun.')
})

test('low clouds hide the high clouds, so no sun dogs', () => {
  expect(sunDogsAt(weather({ cloud_cover_high: 60, cloud_cover_low: 70 }), TIME, { ...LOW_SUN, sunAlt: 15 })).toBe(null)
})

test('a bright Moon behind thin high clouds gives a good chance of a moon halo', () => {
  const sky = { sunAlt: -20, sunAz: 0, moonAlt: 40, moonAz: 120, moonLit: 0.8 }

  expect(moonHaloAt(weather({ cloud_cover_high: 55, cloud_cover_mid: 15, cloud_cover_low: 10 }), TIME, sky).level).toBe(3)
  expect(moonHaloAt(weather({ cloud_cover_high: 55, cloud_cover_mid: 15, cloud_cover_low: 10 }), TIME, { ...sky, moonLit: 0.3 })).toBe(null)
})
