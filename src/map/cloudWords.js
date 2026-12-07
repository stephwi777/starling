import { allNight, bestWindow, clearWindows, nightSpan, windowEdges } from '../sky/best.js'
import { clock, hourLabel } from '../sky/words.js'
import { milesBetween, REACH_MILES } from './cloudMath.js'
import { shortAway } from './placeWords.js'
import { awayFrom } from './spotWords.js'
import { KM_PER_MILE, usesMiles } from '../place/units.js'



// SETTINGS

export const CLOUD_HEADING = 'Clouds tonight'
export const FAILED = 'Couldn’t get the cloud forecast right now.'

const CERTIFIED = ['reserve', 'park', 'sanctuary', 'community', 'urban']
const PARKS = ['national-park', 'state-park', 'provincial-park', 'forest']
const SKIPPED = ['observatory', 'planetarium']
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE



// CLOUD WORDS

export function cloudWord(percent) {
  if (percent < 20) return 'Clear'
  if (percent < 40) return 'Mostly clear'
  if (percent < 70) return 'Partly cloudy'
  if (percent < 90) return 'Mostly cloudy'

  return 'Cloudy'
}

export function hourRows(night, clouds, timeZone) {
  if (!clouds) return []

  return clouds.flatMap((value, h) => {
    const dark = night.sun.slice(h * 6, h * 6 + 6).some(sun => sun < -18)

    if (!dark || value === null || !night.times[h * 6]) return []

    return [{ key: night.times[h * 6].getTime(), hour: hourLabel(night.times[h * 6], timeZone), word: cloudWord(value), percent: Math.round(value) }]
  })
}



// HOME ANSWER

export function homeAnswer({ night, clouds, timeZone, now }) {
  if (!night.astroDusk) return { kind: 'never-dark', text: 'It doesn’t get fully dark tonight.' }
  if (!clouds) return { kind: 'failed', text: FAILED }

  const best = bestWindow(night, clouds, now)

  if (!best) return { kind: 'cloudy', text: null }

  const { from, to, atDusk, atDawn } = windowEdges(night, best)

  if (atDusk && atDawn) return { kind: 'all-night', text: `Clear skies here ${allNight(night, now)}!` }
  if (atDawn) return { kind: 'clears', text: `Clouds should clear here around ${clock(from, timeZone)}.` }
  if (atDusk) return { kind: 'until', text: `Clear here until about ${clock(to, timeZone)}, then clouds move in.` }

  return { kind: 'between', text: `Clear here from about ${clock(from, timeZone)} to ${clock(to, timeZone)}.` }
}

export function clearRun(night, clouds, now) {
  const past = night.times.findLastIndex(time => time <= now)
  const run = clearWindows(night, clouds).find(({ from, to }) => to - Math.max(from, past) >= 12)

  if (!run) return null

  const { from, to } = windowEdges(night, run)
  const started = from <= now

  return { from: started ? now : from, to, started }
}



// PLACES

export function reachWords(home) {
  return usesMiles(home.country) ? `${REACH_MILES} mi` : `${Math.round((REACH_MILES * KM_PER_MILE) / 10) * 10} km`
}

function rank(place) {
  if (CERTIFIED.includes(place.kind)) return 0
  if (PARKS.includes(place.kind)) return 1

  return 2
}

export function candidatePlaces(places, home) {
  return places
    .filter(place => milesBetween(home, place) <= REACH_MILES && place.step <= 4 && !SKIPPED.includes(place.kind))
    .map(place => ({ place, miles: milesBetween(home, place) }))
    .sort((a, b) => rank(a.place) - rank(b.place) || a.miles - b.miles)
    .map(({ place }) => place)
}

export function placeAnswer({ place, home, from, started = false, begun = false, timeZone }) {
  const away = shortAway(awayFrom(home, place))
  const here = `Cloudy here ${nightSpan(begun)}.`

  return {
    text: started ? `${here} Clear and dark now at ${place.name}, ${away}.` : `${here} Clear and dark at ${place.name}, ${away}, from ${clock(from, timeZone)}.`,
    note: CERTIFIED.includes(place.kind) ? '' : 'Check it’s open at night before you go.',
    place,
  }
}

export function noPlaceAnswer(home, begun = false) {
  return { text: `Cloudy here and within ${reachWords(home)} ${nightSpan(begun)}.`, link: { to: '/tonight', text: 'Maybe tomorrow?' } }
}



// PHOTO WORDS

function ago(time, now) {
  const minutes = Math.floor((now - time) / MINUTE)

  if (minutes < 1) return 'just now'
  if (minutes === 1) return '1 minute ago'
  if (minutes < 60) return `${minutes} minutes ago`

  const hours = (Math.round(((now - time) / HOUR) * 10) / 10).toFixed(1).replace(/\.0$/, '')

  return `${hours} ${hours === '1' ? 'hour' : 'hours'} ago`
}

export function photoWords({ time, latest, now, timeZone }) {
  const when = clock(new Date(time), timeZone)
  const age = ago(time, now)

  return {
    title: latest ? 'Latest satellite photo of clouds' : 'Satellite photo of clouds',
    taken: `Taken at ${when} · ${age}`,
    spoken: `${when}, ${age}`,
    when,
    age,
  }
}
