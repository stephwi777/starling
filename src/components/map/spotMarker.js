// SPOT MARKER

export function addSpotMarker(maplibregl, map, spot) {
  const pin = document.createElement('span')

  pin.className = 'spot-pin'
  pin.setAttribute('role', 'img')
  pin.setAttribute('aria-label', 'This spot')

  return new maplibregl.Marker({ element: pin, anchor: 'bottom' }).setLngLat([spot.longitude, spot.latitude]).addTo(map)
}
