import { shortName } from '../../place/placeNames.js'



// HOME MARKER

export function homeKey(place) {
  return `${place.latitude},${place.longitude},${shortName(place)}`
}

export function addHomeMarker(maplibregl, map, place) {
  const dot = document.createElement('span')

  dot.className = 'home-dot'
  dot.setAttribute('role', 'img')
  dot.setAttribute('aria-label', `Your location: ${shortName(place)}`)

  return new maplibregl.Marker({ element: dot }).setLngLat([place.longitude, place.latitude]).addTo(map)
}
