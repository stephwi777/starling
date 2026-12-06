import { clock } from './words.js'



// BEST WINDOW

function isGood(night, clouds, i) {
  if (night.sun[i] >= -18) return false
  if (!clouds) return true

  const hour = Math.min(Math.floor(i / 6), clouds.length - 1)

  return clouds[hour] !== null && clouds[hour] < 40
}

function firstAhead(night, now) {
  const last = night.times.length - 1

  if (!now || now < night.times[0] || now > night.times[last]) return 0

  return night.times.findIndex(time => time >= now)
}

export function clearWindows(night, clouds, now) {
  const ahead = firstAhead(night, now)
  const runs = []
  let run = null

  night.times.forEach((_, i) => {
    const good = isGood(night, clouds, i)

    if (good && !run) run = { from: i, to: i }
    if (good) run.to = i

    if ((!good || i === night.times.length - 1) && run) {
      runs.push(run)
      run = null
    }
  })

  return runs
    .filter(({ to }) => to >= ahead)
    .map(run => (run.from < ahead ? { from: ahead, to: run.to, started: true } : run))
    .filter(({ from, to }) => to - from >= 3)
}

export function bestWindow(night, clouds, now) {
  return clearWindows(night, clouds, now).reduce((best, run) => (!best || run.to - run.from > best.to - best.from ? run : best), null)
}



// VERDICT

export function nightBegun(night, now) {
  return Boolean(now && night.astroDusk && now > night.astroDusk)
}

export function nightSpan(begun) {
  return begun ? 'for the rest of the night' : 'all night'
}

export function allNight(night, now) {
  return nightSpan(nightBegun(night, now))
}

export function windowEdges(night, best) {
  const last = night.times.length - 1
  const started = Boolean(best.started)
  const atDusk = started || best.from === 0 || night.sun[best.from - 1] >= -18
  const atDawn = best.to === last || night.sun[best.to + 1] >= -18
  const from = atDusk && !started ? night.astroDusk ?? night.times[best.from] : night.times[best.from]
  const to = atDawn ? night.astroDawn ?? night.times[best.to] : night.times[best.to + 1]

  return { from, to, atDusk, atDawn, started }
}

function windowTimes(night, best, timeZone) {
  const { from, to, atDusk, atDawn, started } = windowEdges(night, best)

  return { from: clock(from, timeZone), to: clock(to, timeZone), atDusk, atDawn, started }
}

function brightestPlanet(planets, best) {
  const middle = Math.round((best.from + best.to) / 2)

  return planets
    .filter(planet => planet.gear === 1 && planet.track[middle].alt > 15)
    .sort((a, b) => a.mag - b.mag)[0]
}

export function cloudAverage(night, clouds, now) {
  const ahead = Math.floor(firstAhead(night, now) / 6)
  const left = clouds.slice(ahead).filter(value => value !== null)
  const known = left.length ? left : clouds.filter(value => value !== null)

  return known.reduce((sum, value) => sum + value, 0) / (known.length || 1)
}

export function verdict({ night, clouds, best, planets, timeZone, now }) {
  if (!night.astroDusk) return 'It doesn’t get fully dark tonight.'

  if (!best && !clouds) return 'Not dark for long tonight. Check the sky for clouds.'

  if (!best) {
    const average = cloudAverage(night, clouds, now)

    if (average > 70) return `Cloudy ${allNight(night, now)}. A good night to plan instead.`

    return `Clouds come and go ${allNight(night, now)}. Watch for clear breaks.`
  }

  const { from, to, started } = windowTimes(night, best, timeZone)

  if (!clouds) return started ? `Dark now until ${to}. Check the sky for clouds.` : `Dark from ${from} to ${to}. Check the sky for clouds.`

  const moon = night.moonLit > 0.6 ? ', but the Moon is bright' : ''
  const planet = brightestPlanet(planets, best)
  const extra = planet ? ` ${planet.name} is the brightest planet up.` : ''

  return `Clear and dark ${started ? 'now until' : `from ${from} to`} ${to}${moon}.${extra}`
}



// SHORT VERDICT

export function shortVerdict({ night, clouds, best, timeZone, now }) {
  if (!night.astroDusk) return 'No full darkness tonight.'

  if (!best) {
    if (!clouds) return 'Not dark for long tonight.'

    return `${cloudAverage(night, clouds, now) > 70 ? 'Cloudy' : 'Patchy clouds'} ${allNight(night, now)}.`
  }

  const { from, to, atDusk, atDawn, started } = windowTimes(night, best, timeZone)

  if (!clouds) return started ? `Dark now until ${to}.` : `Dark from ${from} to ${to}.`
  if (started) return atDawn ? `Clear and dark now until ${to}.` : `Clear and dark now until clouds return at ${to}.`
  if (!atDusk && !atDawn) return `Clear and dark between clouds, ${from} to ${to}.`
  if (!atDusk) return `Clouds clear by ${from}, then dark until ${to}.`
  if (!atDawn) return `Clear and dark from ${from} until clouds return at ${to}.`

  return `Clear and dark from ${from} to ${to}.`
}
