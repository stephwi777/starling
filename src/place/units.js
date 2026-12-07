// SETTINGS

const MILES = ['US', 'GB']
const JOIN = '\u00a0'
export const KM_PER_MILE = 1.609344



// RULE

export function usesMiles(country) {
  return MILES.includes(country)
}

export function inUnits(km, country) {
  return usesMiles(country) ? { value: km / KM_PER_MILE, unit: 'mi' } : { value: km, unit: 'km' }
}



// WORDS

export function distance(km, country, step = 1) {
  const { value, unit } = inUnits(km, country)

  return `${(Math.round(value / step) * step).toLocaleString('en-US')}${JOIN}${unit}`
}

export function unitText(text, country) {
  return text.replace(/\{([\d.]+) km\}/g, (_, km) => {
    const { value, unit } = inUnits(Number(km), country)

    return `${(value >= 100 ? Math.round(value / 10) * 10 : Math.round(value)).toLocaleString('en-US')}${JOIN}${unit}`
  })
}
