// SETTINGS

export const CHART_IDS = ['wheel', 'finder', 'sky']
export const DISKS = ['constellations', 'treasures', 'blank']
export const GEARS = ['eyes', 'binoculars', 'finder', 'telrad']
export const SKY_HOURS = [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5]

const DEFAULTS = { chart: 'wheel', disk: 'constellations', gear: 'binoculars', skyHour: 21 }



// READING

function oneOf(list, value, fallback) {
  return list.includes(value) ? value : fallback
}

function dayFrom(text) {
  return /^\d{4}-\d{2}-\d{2}$/.test(text ?? '') && !Number.isNaN(Date.parse(text)) ? text : null
}

export function readChoices(search) {
  const params = new URLSearchParams(search)

  return {
    chart: oneOf(CHART_IDS, params.get('chart'), DEFAULTS.chart),
    disk: oneOf(DISKS, params.get('disk'), DEFAULTS.disk),
    gear: oneOf(GEARS, params.get('gear'), DEFAULTS.gear),
    mirror: params.get('mirror') === '1',
    large: params.get('large') === '1',
    object: params.get('object'),
    skyDate: dayFrom(params.get('date')),
    skyHour: oneOf(SKY_HOURS, Number(params.get('hour') ?? NaN), DEFAULTS.skyHour),
  }
}



// WRITING

export function writeChoices({ chart, disk, gear, mirror, large, object, skyDate, skyHour }, tonight = null) {
  const params = new URLSearchParams()

  if (chart !== DEFAULTS.chart) params.set('chart', chart)
  if (typeof object === 'string') params.set('object', object)
  if (disk !== DEFAULTS.disk) params.set('disk', disk)
  if (gear !== DEFAULTS.gear) params.set('gear', gear)
  if (mirror) params.set('mirror', '1')
  if (skyDate && skyDate !== tonight) params.set('date', skyDate)
  if (skyHour !== DEFAULTS.skyHour) params.set('hour', String(skyHour))
  if (large) params.set('large', '1')

  return `?${params}`
}
