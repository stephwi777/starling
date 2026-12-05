import { markerOptions } from '../../map/markerOptions.js'
import { PIN_PATH } from '../ui/pinPath.js'



// SPOT MARKER

export function spotPinMarkup() {
  return `<svg viewBox="-1 -1 14 18" aria-hidden="true"><path d="${PIN_PATH}" /></svg>`
}

export function addSpotMarker(maplibregl, map, spot) {
  const pin = document.createElement('span')

  pin.className = 'spot-pin'
  pin.setAttribute('role', 'img')
  pin.setAttribute('aria-label', 'This spot')
  pin.innerHTML = spotPinMarkup()

  return new maplibregl.Marker(markerOptions({ element: pin, anchor: 'bottom' })).setLngLat([spot.longitude, spot.latitude]).addTo(map)
}
