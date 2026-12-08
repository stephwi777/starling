import { beforeEach, expect, test } from 'vitest'
import { forecastFor, forgetForecasts, keptForecast } from './forecastStore.js'
import { weatherUrl } from './weather.js'



// HELPERS

const HOME = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const TEN = Date.UTC(2026, 11, 7, 22, 5)
const HOUR = 60 * 60 * 1000

function fakeOpenMeteo(answers) {
  const asked = []
  const fetcher = async url => {
    asked.push(url)
    const answer = answers[Math.min(asked.length, answers.length) - 1]

    if (answer === 'fail') return { ok: false, status: 500 }

    return { ok: true, json: async () => answer }
  }

  return { asked, fetcher }
}

beforeEach(forgetForecasts)



// SHARING

test('pages asking for the same place at the same time share one download, so they agree', async () => {
  const { asked, fetcher } = fakeOpenMeteo([{ copy: 1 }, { copy: 2 }])
  const [tonight, skyMap] = await Promise.all([forecastFor(HOME, { fetcher, now: TEN }), forecastFor(HOME, { fetcher, now: TEN })])

  expect(asked).toEqual([weatherUrl(HOME)])
  expect(tonight).toBe(skyMap)
})

test('a page opened later in the same hour gets the copy already downloaded', async () => {
  const { asked, fetcher } = fakeOpenMeteo([{ copy: 1 }, { copy: 2 }])

  await forecastFor(HOME, { fetcher, now: TEN })

  expect(await forecastFor(HOME, { fetcher, now: TEN + 40 * 60 * 1000 })).toEqual({ copy: 1 })
  expect(keptForecast(HOME)).toEqual({ copy: 1 })
  expect(asked).toHaveLength(1)
})

test('a new hour brings a fresh forecast for every page', async () => {
  const { asked, fetcher } = fakeOpenMeteo([{ copy: 1 }, { copy: 2 }])

  await forecastFor(HOME, { fetcher, now: TEN })

  expect(await forecastFor(HOME, { fetcher, now: TEN + HOUR })).toEqual({ copy: 2 })
  expect(asked).toHaveLength(2)
})

test('if a fresh forecast won’t load, pages keep the last good one', async () => {
  const { fetcher } = fakeOpenMeteo([{ copy: 1 }, 'fail'])

  await forecastFor(HOME, { fetcher, now: TEN })

  expect(await forecastFor(HOME, { fetcher, now: TEN + HOUR })).toEqual({ copy: 1 })
})

test('with no forecast yet, a failed download is reported as a failure', async () => {
  const { fetcher } = fakeOpenMeteo(['fail'])

  await expect(forecastFor(HOME, { fetcher, now: TEN })).rejects.toThrow('500')
})

test('a page that is closed stops waiting without stopping the download for the others', async () => {
  const { fetcher } = fakeOpenMeteo([{ copy: 1 }])
  const leaving = new AbortController()
  const closed = forecastFor(HOME, { fetcher, signal: leaving.signal, now: TEN })
  const staying = forecastFor(HOME, { fetcher, now: TEN })

  leaving.abort()

  await expect(closed).rejects.toMatchObject({ name: 'AbortError' })
  expect(await staying).toEqual({ copy: 1 })
})
