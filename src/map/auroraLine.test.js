import { beforeEach, expect, test } from 'vitest'
import { auroraLine, loadAuroraLine } from './auroraLine.js'
import { forgetForecasts } from '../sky/forecastStore.js'
import { weatherUrl } from '../sky/weather.js'
import { buildData, SOURCES } from '../sky/useAuroraData.js'



// HELPERS

const DULUTH = { name: 'Duluth', latitude: 46.78, longitude: -92.1, timeZone: 'America/Chicago' }
const HOBART = { name: 'Hobart', latitude: -42.88, longitude: 147.33, timeZone: 'Australia/Hobart' }
const SINGAPORE = { name: 'Singapore', latitude: 1.35, longitude: 103.82, timeZone: 'Asia/Singapore' }
const TROMSO = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
const NIGHT = new Date('2026-12-06T04:00:00Z')
const DAY = new Date('2026-12-05T20:00:00Z')
const HOUR = 3600000
const LIKELY = 'Aurora likely right now. Look north. It could reach high into the sky!'

function ovation(edge, now, value = 20) {
  const coordinates = []
  for (let lon = 0; lon < 360; lon++) for (let lat = -90; lat <= 90; lat++) coordinates.push([lon, lat, Math.abs(lat) >= edge ? value : 0])
  return { 'Forecast Time': now.toISOString(), coordinates }
}

const kpRows = starts => starts.map(time => ({ time_tag: time.replace('Z', ''), kp: 0, noaa_scale: null }))
const weather = (percent, now) => ({ hourly: { time: Array.from({ length: 48 }, (_, i) => new Date(+now - 12 * HOUR + i * HOUR).toISOString().slice(0, 16)), cloud_cover: Array(48).fill(percent) } })
const line = (home, now, edge, extra = {}) => auroraLine(buildData({ ovation: ovation(edge, now), kp: kpRows([]), ...extra }, now), home)

function fakeFetch(bodies) {
  const asked = []
  const fetcher = async url => {
    asked.push(url)
    const body = bodies[url]
    if (body instanceof Error) throw body
    if (body === undefined) return { ok: false, json: async () => null }
    return { ok: true, json: async () => body }
  }
  return { asked, fetcher }
}

beforeEach(forgetForecasts)

const bodies = (extra = {}) => ({ [SOURCES.ovation]: ovation(50, NIGHT), [SOURCES.kp]: kpRows([]), [weatherUrl(DULUTH)]: weather(10, NIGHT), ...extra })



// WORDS

test('eyes likely right now', () => {
  expect(line(DULUTH, NIGHT, 50)).toEqual({ text: LIKELY })
})

test('eyes possible right now', () => {
  expect(line(DULUTH, NIGHT, 56).text).toBe('Aurora possible right now, low in the northern sky.')
})

test('camera only', () => {
  expect(line(DULUTH, NIGHT, 60).text).toBe('A phone camera may catch a faint aurora right now, facing north.')
})

test('too far north shows nothing', () => {
  expect(line(DULUTH, NIGHT, 66)).toBeNull()
})

test('a home near the equator shows nothing', () => {
  expect(line(SINGAPORE, new Date('2026-12-05T15:00:00Z'), 50)).toBeNull()
})

test('southern homes look south', () => {
  expect(line(HOBART, new Date('2026-12-05T14:00:00Z'), 35).text).toBe('Aurora likely right now. Look south. It could reach high into the sky!')
})

test('heavy clouds add a sentence but keep the line', () => {
  expect(line(DULUTH, NIGHT, 56, { weather: weather(90, NIGHT) }).text).toBe('Aurora possible right now, low in the northern sky. Clouds may be in the way here.')
})

test('patchy clouds turn likely into possible, through gaps, like the Aurora tool', () => {
  expect(line(DULUTH, NIGHT, 50, { weather: weather(60, NIGHT) }).text).toBe('Aurora possible right now. Look north through gaps in the clouds.')
})

test('patchy clouds leave a possible line as it is', () => {
  expect(line(DULUTH, NIGHT, 56, { weather: weather(60, NIGHT) }).text).toBe('Aurora possible right now, low in the northern sky.')
})

test('light clouds add nothing', () => {
  expect(line(DULUTH, NIGHT, 56, { weather: weather(40, NIGHT) }).text).toBe('Aurora possible right now, low in the northern sky.')
})



// DARKNESS

test('in the afternoon the line is about tonight’s first dark block, named by the time the Aurora tool shows for it', () => {
  const data = buildData({ ovation: ovation(30, DAY, 50), kp: kpRows(['2026-12-06T00:00:00Z', '2026-12-06T03:00:00Z']) }, DAY)
  expect(auroraLine(data, DULUTH).text).toBe('Aurora likely around 6pm. Look north. It could reach high into the sky!')
})

test('a first dark block tomorrow night shows nothing', () => {
  const data = buildData({ ovation: ovation(30, DAY, 50), kp: kpRows(['2026-12-07T00:00:00Z']) }, DAY)
  expect(auroraLine(data, DULUTH)).toBeNull()
})

test('midnight sun shows nothing', () => {
  const june = new Date('2026-06-21T22:00:00Z')
  expect(auroraLine(buildData({ ovation: ovation(50, june), kp: kpRows(['2026-06-22T00:00:00Z', '2026-06-22T03:00:00Z']) }, june), TROMSO)).toBeNull()
})

test('no data shows nothing', () => {
  expect(auroraLine(null, DULUTH)).toBeNull()
})



// LOADING

test('home clouds come from the same forecast Tonight uses, downloaded once', async () => {
  const { asked, fetcher } = fakeFetch(bodies())

  await loadAuroraLine(DULUTH, NIGHT, { fetcher })
  await loadAuroraLine(DULUTH, NIGHT, { fetcher })

  expect(asked.filter(url => url === weatherUrl(DULUTH))).toHaveLength(1)
})

test('loads OVATION, Kp and home clouds and returns the line', async () => {
  const { asked, fetcher } = fakeFetch(bodies())
  expect(await loadAuroraLine(DULUTH, NIGHT, { fetcher })).toEqual({ text: LIKELY })
  expect(asked.toSorted()).toEqual([SOURCES.ovation, SOURCES.kp, weatherUrl(DULUTH)].toSorted())
})

test('a failed OVATION fetch gives null', async () => {
  const { fetcher } = fakeFetch(bodies({ [SOURCES.ovation]: undefined }))
  expect(await loadAuroraLine(DULUTH, NIGHT, { fetcher })).toBeNull()
})

test('a failed Kp fetch gives null', async () => {
  const { fetcher } = fakeFetch(bodies({ [SOURCES.kp]: new TypeError('Failed to fetch') }))
  expect(await loadAuroraLine(DULUTH, NIGHT, { fetcher })).toBeNull()
})

test('a failed weather fetch still gives the line without clouds', async () => {
  const { fetcher } = fakeFetch(bodies({ [weatherUrl(DULUTH)]: new TypeError('Failed to fetch') }))
  expect(await loadAuroraLine(DULUTH, NIGHT, { fetcher })).toEqual({ text: LIKELY })
})

test('an odd weather reply only drops the clouds part, keeping the line', async () => {
  for (const odd of [{ hourly: { time: 'soon', cloud_cover: [90] } }, { hourly: { time: ['2026-12-06T04:00'], cloud_cover: 'lots' } }, { hourly: null }]) {
    const { fetcher } = fakeFetch(bodies({ [weatherUrl(DULUTH)]: odd }))
    expect(await loadAuroraLine(DULUTH, NIGHT, { fetcher })).toEqual({ text: LIKELY })
  }
})

test('heavy home clouds from the loader add the clouds sentence', async () => {
  const { fetcher } = fakeFetch(bodies({ [weatherUrl(DULUTH)]: weather(95, NIGHT) }))
  expect((await loadAuroraLine(DULUTH, NIGHT, { fetcher })).text).toBe(`${LIKELY} Clouds may be in the way here.`)
})

test('an abort rejects with AbortError', async () => {
  const { fetcher } = fakeFetch(bodies({ [SOURCES.ovation]: new DOMException('', 'AbortError') }))
  await expect(loadAuroraLine(DULUTH, NIGHT, { fetcher })).rejects.toMatchObject({ name: 'AbortError' })
})
