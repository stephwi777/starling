// SETTINGS

export const TZ = 'America/Chicago'
export const ST_LOUIS = { latitude: 38.63, longitude: -90.2, country: 'US', timeZone: TZ }
export const HAWN = { id: 'hawn', name: 'Hawn State Park', kind: 'state-park', latitude: 37.83, longitude: -90.23, step: 3 }

const EARTH_MILES = 3958.8
const BEARINGS = { north: 0, east: 90, south: 180, west: 270 }



// PLACES

function placed(id, kind, miles, direction, step) {
  const arc = miles / EARTH_MILES
  const bearing = (BEARINGS[direction] * Math.PI) / 180
  const lat = (ST_LOUIS.latitude * Math.PI) / 180
  const lon = (ST_LOUIS.longitude * Math.PI) / 180
  const latitude = Math.asin(Math.sin(lat) * Math.cos(arc) + Math.cos(lat) * Math.sin(arc) * Math.cos(bearing))
  const longitude = lon + Math.atan2(Math.sin(bearing) * Math.sin(arc) * Math.cos(lat), Math.cos(arc) - Math.sin(lat) * Math.sin(latitude))

  return { id, name: id, kind, latitude: (latitude * 180) / Math.PI, longitude: (longitude * 180) / Math.PI, step }
}

export const PLACES = [
  placed('certified-far', 'park', 120, 'north', 2),
  placed('state-park-near', 'state-park', 30, 'south', 3),
  placed('forest-far', 'forest', 140, 'south', 4),
  placed('viewpoint-near', 'viewpoint', 20, 'east', 4),
  placed('observatory', 'observatory', 10, 'west', 3),
  placed('bright-park', 'state-park', 15, 'west', 6),
  placed('too-far', 'park', 200, 'south', 1),
]



// STORAGE

export function memoryStorage() {
  const items = new Map()

  return {
    getItem: key => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: key => items.delete(key),
  }
}
