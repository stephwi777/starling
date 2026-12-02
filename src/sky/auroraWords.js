import { STEPS } from './auroraGrid.js'



// NAMES

export const LEVELS = ['Unlikely', 'Possible', 'Likely']
export const STEP_NAMES = ['Faint', 'Fair', 'Bright', 'Strong', 'Very strong']



// ANSWER

export function judge(placeLat, lineLat, sunAlt, cloud) {
  const km = (Math.abs(placeLat) - lineLat) * 111
  const level = km > 300 ? 2 : km >= -300 ? 1 : 0

  if (level === 0) return { level, reason: 'far', km: Math.round(-km / 50) * 50 }
  if (sunAlt > -12) return { level: 0, reason: 'light' }
  if (cloud !== null && cloud > 75) return { level: 0, reason: 'clouds' }
  if (cloud !== null && cloud >= 40 && level === 2) return { level: 1, reason: 'gaps' }
  return { level, reason: null }
}

export function answerDetail(kind, result, hemisphere, cloud) {
  const facing = hemisphere > 0 ? 'north' : 'south'
  const toward = hemisphere > 0 ? 'south' : 'north'

  if (result.reason === 'far') return `The aurora would need to reach about ${result.km.toLocaleString('en-US')} km farther ${toward}.`
  if (result.reason === 'light') return 'It isn’t dark enough here yet.'
  if (result.reason === 'clouds') return `Clouds are likely in the way (${cloud}% cover).`
  if (result.reason === 'gaps') return `Look ${facing} through gaps in the clouds.`
  if (kind === 'eyes') return result.level === 2 ? `Look ${facing}. It could reach high into the sky!` : `Low in the ${facing}ern sky, away from city lights.`
  return result.level === 2 ? `Your phone should catch it easily, facing ${facing}.` : `Try a 3–5 second photo facing ${facing}, held very still.`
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
