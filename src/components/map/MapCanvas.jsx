import { useEffect, useRef, useState } from 'react'
import { registerCloudTiles } from '../../map/cloudTiles.js'
import { registerLightTiles } from '../../map/lightTiles.js'
import { keepCreditsClosed } from '../../map/mapCredits.js'



// SETTINGS

const TITLE = 'Map. Arrow keys move it, plus and minus zoom, and Enter shows the sky at the spot in the middle.'



// MAP FAILED

export function MapFailed() {
  return <p className="map-failed" role="status">The map can’t load on this device. Search still works.</p>
}



// MAP CANVAS

function MapCanvas({ view, style, onMap }) {
  const box = useRef(null)
  const map = useRef(null)
  const latest = useRef(style)
  const shown = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    latest.current = style
  })

  useEffect(() => {
    let gone = false
    let made = null

    Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url')]).then(([maplibregl, worker]) => {
      if (gone) return

      maplibregl.setWorkerUrl(worker.default)
      registerLightTiles(maplibregl)
      registerCloudTiles(maplibregl)

      made = new maplibregl.Map({
        container: box.current,
        style: latest.current,
        center: view.center,
        zoom: view.zoom,
        minZoom: 1,
        maxZoom: 13,
        attributionControl: { compact: true },
        locale: { 'Map.Title': TITLE },
      })

      keepCreditsClosed(made)
      shown.current = latest.current
      map.current = made
      onMap(made, maplibregl)
    }).catch(() => {
      if (!gone) setFailed(true)
    })

    return () => {
      gone = true
      made?.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    if (!map.current || style === shown.current) return

    shown.current = style
    map.current.setStyle(style, { diff: true })
  }, [style])

  return (
    <div ref={box} className="map-canvas">
      {failed && <MapFailed />}
    </div>
  )
}

export default MapCanvas
