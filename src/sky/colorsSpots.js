// SETTINGS

const EARTH_KM = 6371
const RING_KM = 30
const FAR = [120, 250]
const HOUR = 60 * 60 * 1000
const FIELDS = ['cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'showers', 'precipitation_probability', 'temperature_2m', 'relative_humidity_2m']



// SPOTS

export function destination(lat, lon, bearingDeg, km) {
  const rad = Math.PI / 180
  const reach = km / EARTH_KM
  const bearing = bearingDeg * rad
  const from = lat * rad
  const to = Math.asin(Math.sin(from) * Math.cos(reach) + Math.cos(from) * Math.sin(reach) * Math.cos(bearing))
  const turn = Math.atan2(Math.sin(bearing) * Math.sin(reach) * Math.cos(from), Math.cos(reach) - Math.sin(from) * Math.sin(to))

  return { latitude: to / rad, longitude: ((lon + turn / rad + 540) % 360) - 180 }
}

function spot(place, id, bearing, km) {
  return { id, bearing, km, ...destination(place.latitude, place.longitude, bearing, km) }
}

export function spotsFor(place, sunriseAz, sunsetAz) {
  const ring = [0, 45, 90, 135, 180, 225, 270, 315].map(bearing => spot(place, `ring-${bearing}`, bearing, RING_KM))
  const toward = (kind, az) => FAR.map(km => spot(place, `${kind}-${km}`, az, km))

  return [
    { id: 'here', bearing: 0, km: 0, latitude: place.latitude, longitude: place.longitude },
    ...ring,
    ...toward('sunset', sunsetAz),
    ...toward('sunrise', sunriseAz),
  ]
}



// REQUEST

export function colorsUrl(spots) {
  const params = new URLSearchParams({
    latitude: spots.map(each => each.latitude.toFixed(3)).join(','),
    longitude: spots.map(each => each.longitude.toFixed(3)).join(','),
    hourly: FIELDS.join(','),
    forecast_days: 4,
    timeformat: 'unixtime',
    timezone: 'GMT',
  })

  return `https://api.open-meteo.com/v1/forecast?${params}`
}

export async function fetchColors(spots, signal, fetcher = fetch) {
  const response = await fetcher(colorsUrl(spots), { signal })

  if (!response.ok) throw new Error(`Sky colors request failed with ${response.status}`)

  return parseColors(await response.json(), spots)
}



// PARSING

export function parseColors(json, spots) {
  const answers = Array.isArray(json) ? json : [json]
  const times = (answers[0]?.hourly?.time ?? []).map(seconds => seconds * 1000)

  return {
    times,
    spots: Object.fromEntries(spots.map((each, i) => [each.id, answers[i]?.hourly ?? {}])),
  }
}

export function valueAt(weather, spotId, field, date) {
  const values = weather?.spots[spotId]?.[field]

  if (!values) return null

  const target = date.getTime()
  let best = -1

  weather.times.forEach((time, i) => {
    if (Math.abs(time - target) <= HOUR / 2 && (best === -1 || Math.abs(time - target) < Math.abs(weather.times[best] - target))) best = i
  })

  return best === -1 ? null : values[best] ?? null
}
