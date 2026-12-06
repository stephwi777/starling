import { allNight, nightBegun } from '../sky/best.js'
import { placeNight } from './spotClouds.js'
import { loadGrid, placeClouds } from './cloudGrid.js'
import { candidatePlaces, clearRun, FAILED, homeAnswer, hourRows, noPlaceAnswer, placeAnswer } from './cloudWords.js'



// SETTINGS

const DOUBLE_CHECKED = 3



// ANSWER

export async function cloudAnswer({ home, places, now, signal, fetcher = fetch, storage = sessionStorage }) {
  const found = await placeNight(home, now, { signal, fetcher })

  if (!found) return { text: FAILED, rows: [] }

  const { night, clouds, timeZone } = found
  const rows = hourRows(night, clouds, timeZone)
  const here = homeAnswer({ night, clouds, timeZone, now })

  if (here.kind !== 'cloudy') return { text: here.text, rows }

  const grid = await loadGrid(home, now, { signal, fetcher, storage })

  if (!grid) return { text: `Cloudy here ${allNight(night, now)}.`, rows }

  const likely = candidatePlaces(places, home)
    .filter(place => clearRun(night, placeClouds(grid, place, night), now))
    .slice(0, DOUBLE_CHECKED)

  for (const place of likely) {
    const own = await placeNight(place, now, { signal, fetcher })
    const run = own?.clouds ? clearRun(own.night, own.clouds, now) : null

    if (run) return { ...placeAnswer({ place, home, from: run.from, started: run.started, begun: nightBegun(night, now), timeZone }), rows }
  }

  return { ...noPlaceAnswer(home, nightBegun(night, now)), rows }
}
