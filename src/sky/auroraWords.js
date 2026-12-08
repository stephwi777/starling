import { STEPS } from './auroraGrid.js'
import { distance } from '../place/units.js'



// NAMES

export const LEVELS = ['Unlikely', 'Possible', 'Likely']
export const STEP_NAMES = ['Faint', 'Fair', 'Bright', 'Strong', 'Very strong']



// ANSWER

export function judge(placeLat, lineLat, sunAlt, cloud, darkComing = true) {
  const km = (Math.abs(placeLat) - lineLat) * 111
  const level = km > 300 ? 2 : km >= -300 ? 1 : 0

  if (level === 0) return { level, reason: 'far', km: Math.round(-km / 50) * 50 }
  if (sunAlt > -12) return { level: 0, reason: darkComing ? 'light' : 'never-dark' }
  if (cloud !== null && cloud > 75) return { level: 0, reason: 'clouds' }
  if (cloud !== null && cloud >= 40 && level === 2) return { level: 1, reason: 'gaps' }
  return { level, reason: null }
}

export function lookWay(placeLat, ring, hemisphere) {
  const lat = Math.abs(placeLat)

  if (!ring || lat < ring.from) return hemisphere > 0 ? 'north' : 'south'
  if (lat > ring.to) return hemisphere > 0 ? 'south' : 'north'
  return 'overhead'
}

export function answerDetail(kind, result, hemisphere, cloud, way = hemisphere > 0 ? 'north' : 'south', country) {
  const toward = hemisphere > 0 ? 'south' : 'north'
  const up = way === 'overhead'
  const facing = up ? 'pointed straight up' : `facing ${way}`

  if (result.reason === 'far') return `The aurora would need to reach about ${distance(result.km, country, 50)} farther ${toward}.`
  if (result.reason === 'light') return 'It isn’t dark enough here yet.'
  if (result.reason === 'never-dark') return 'The sky doesn’t get dark enough here this time of year.'
  if (result.reason === 'clouds') return `Clouds are likely in the way (${cloud}% cover).`
  if (result.reason === 'gaps') return `Look ${up ? 'up' : way} through gaps in the clouds.`
  if (kind === 'eyes' && result.level === 2) return up ? 'Look straight up. It could be right overhead!' : `Look ${way}. It could reach high into the sky!`
  if (kind === 'eyes') return up ? 'Look up, away from city lights.' : `Low in the ${way}ern sky, away from city lights.`
  return result.level === 2 ? `Your phone should catch it easily, ${facing}.` : `Try a 3–5 second photo ${facing}, held very still.`
}



// WORDS

export function kpWord(kp) {
  if (kp < 3) return 'Quiet'
  if (kp < 5) return 'Active'
  if (kp < 6) return 'Minor storm'
  if (kp < 7) return 'Moderate storm'
  if (kp < 8) return 'Strong storm'
  if (kp < 9) return 'Severe storm'
  return 'Extreme storm'
}

export function stepIndex(value) {
  return STEPS.findLastIndex(step => value >= step)
}

export function strengthWord(value) {
  const index = stepIndex(value)
  return index < 0 ? 'None' : STEP_NAMES[index]
}

export function cloudWord(cloud) {
  if (cloud === null) return 'Clouds unknown'
  if (cloud < 25) return 'Clear'
  if (cloud < 60) return 'Partly cloudy'
  if (cloud < 85) return 'Mostly cloudy'
  return 'Cloudy'
}
