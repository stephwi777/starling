import { wideCompass } from '../sky/words.js'



// SETTINGS

const MILES = ['US', 'GB', 'LR', 'MM']
const EARTH_KM = 6371
const KM_PER_MILE = 1.609344



// UNITS

export function usesMiles(country) {
  return MILES.includes(country)
}



// WORDS

function radians(degrees) {
  return (degrees * Math.PI) / 180
}

export function coordinates(lat, lon) {
  return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`
}

export function fromHome(home, spot) {
  const [a, b] = [radians(home.latitude), radians(spot.latitude)]
  const across = radians(spot.longitude - home.longitude)
  const arc = 2 * Math.asin(Math.sqrt(Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(across / 2) ** 2))
  const miles = usesMiles(home.country)
  const distance = Math.round((arc * EARTH_KM) / (miles ? KM_PER_MILE : 1))

  if (distance < 1) return 'At home'

  const bearing = (Math.atan2(Math.sin(across) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(across)) * 180) / Math.PI

  return `${distance} ${miles ? 'mi' : 'km'} ${wideCompass((bearing + 360) % 360)} of home`
}
