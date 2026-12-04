import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import source from '../map/openfreemap-dark.json'
import { starlingStyle } from '../map/baseStyle.js'
import { startLayers } from '../map/layers.js'
import { readMapAddress, writeMapAddress } from '../map/mapAddress.js'
import { goesHome, mapPadding, motionOff, moveMap, startView } from '../map/view.js'
import { areaView } from '../map/areaView.js'
import { holdStill } from '../map/stillMap.js'
import { skyStepAt } from '../map/lightTiles.js'
import { spotClouds } from '../map/spotClouds.js'
import { spotClicks } from '../map/spotClicks.js'
import useMedia from '../hooks/useMedia.js'
import MapCanvas from '../components/map/MapCanvas.jsx'
import MapButtons from '../components/map/MapButtons.jsx'
import MapPanel from '../components/map/MapPanel.jsx'
import ListView from '../components/map/ListView.jsx'
import SpotView from '../components/map/SpotView.jsx'
import { addSpotMarker } from '../components/map/spotMarker.js'
import LayersMenu from '../components/map/LayersMenu.jsx'
import LightScale from '../components/map/LightScale.jsx'
import { addHomeMarker, homeKey } from '../components/map/homeMarker.js'
import './SkyMap.css'



// SETTINGS

const PHONE = '(width < 700px)'



// SKY MAP

function SkyMap() {
  const { place, isSample, openPicker } = usePlace()
  const { light, mode } = useSettings()
  const location = useLocation()
  const navigate = useNavigate()
  const [address] = useState(() => readMapAddress(location.search))
  const [view] = useState(() => startView({ place, isSample, at: address.at }))
  const [layers, setLayers] = useState(() => startLayers(address.layers))
  const [lightsView, setLightsView] = useState('night')
  const [map, setMap] = useState(null)
  const [lib, setLib] = useState(null)
  const lights = layers.lights ? lightsView : 'off'
  const style = useMemo(() => starlingStyle(source, { roads: layers.roads, light, lights }), [layers.roads, light, lights])
  const placeKey = `${place.latitude},${place.longitude},${isSample}`
  const shownKey = useRef(placeKey)
  const [homeSky, setHomeSky] = useState({ key: null, step: null })
  const homeStep = homeSky.key === placeKey ? homeSky.step : null
  const sheet = useMedia(PHONE)
  const [open, setOpen] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const closeButton = useRef(null)
  const opener = useRef(null)
  const toggled = useRef(false)
  const moved = useRef(false)
  const [spot, setSpot] = useState(null)
  const [spotSky, setSpotSky] = useState({ id: null, step: undefined, clouds: 'Checking…' })
  const spotCount = useRef(0)
  const spotAsk = useRef(null)
  const spotOpener = useRef(null)
  const spotBack = useRef(null)
  const clicks = useRef(null)

  useEffect(() => {
    navigate({ search: writeMapAddress({ layers, place: address.place }) }, { replace: true })
  }, [layers, location.search])

  useEffect(() => {
    if (!map || !lib || isSample) return

    const marker = addHomeMarker(lib, map, place)

    return () => marker.remove()
  }, [map, lib, isSample, homeKey(place)])

  useEffect(() => {
    if (isSample) return

    let current = true

    skyStepAt(place.longitude, place.latitude)
      .then(step => current && setHomeSky({ key: placeKey, step }))
      .catch(() => {})

    return () => {
      current = false
    }
  }, [placeKey])

  useEffect(() => {
    if (!map || placeKey === shownKey.current) return

    shownKey.current = placeKey
    if (goesHome({ isSample, linked: Boolean(address.at), moved: moved.current })) moveMap(map, startView({ place, isSample, at: null }), motionOff(), room())
  }, [map, placeKey])

  useEffect(() => {
    if (!map || !lib || !spot) return

    const pin = addSpotMarker(lib, map, spot)

    return () => pin.remove()
  }, [map, lib, spot])

  useEffect(() => {
    if (spot) spotBack.current?.focus({ preventScroll: true })
  }, [spot])

  useEffect(() => () => {
    spotAsk.current?.abort()
    clicks.current?.stop()
  }, [])

  useEffect(() => {
    if (!toggled.current) return

    toggled.current = false
    if (open) closeButton.current?.focus()
    else opener.current?.focus()
  }, [open])

  function toggle(next) {
    toggled.current = true
    setOpen(next)

    if (next) return

    spotAsk.current?.abort()
    setSpot(null)
  }

  function showTown(town) {
    moved.current = true
    setExpanded(false)
    if (map) moveMap(map, areaView(town), motionOff(), room())
  }

  function openSpot({ lng, lat }) {
    const id = ++spotCount.current
    const next = { id, latitude: lat, longitude: lng }
    const ask = new AbortController()
    const fill = found => setSpotSky(sky => (sky.id === id ? { ...sky, ...found } : sky))

    spotAsk.current?.abort()
    spotAsk.current = ask
    setSpot(next)
    setSpotSky({ id, step: undefined, clouds: 'Checking…' })
    setExpanded(true)
    setOpen(true)

    skyStepAt(lng, lat).then(step => fill({ step }), () => fill({ step: null }))
    spotClouds(next, new Date(), { signal: ask.signal }).then(clouds => fill({ clouds }), () => {})
  }

  spotOpener.current = openSpot

  function closeSpot() {
    spotAsk.current?.abort()
    setSpot(null)
    map?.getCanvas().focus()
  }

  function room() {
    return mapPadding({ sheet, open })
  }

  function ready(made, maplibregl) {
    made.jumpTo({ ...view, padding: room() })
    holdStill(made)
    clicks.current = spotClicks(where => spotOpener.current(where))
    made.on('click', event => {
      if (event.originalEvent.target === made.getCanvas()) clicks.current.click(event.lngLat.wrap())
    })
    made.on('dblclick', () => clicks.current.doubleClick())
    made.getCanvas().addEventListener('keydown', event => {
      if (event.key === 'Enter') spotOpener.current(made.getCenter().wrap())
    })
    made.on('movestart', event => {
      if (event.originalEvent) moved.current = true
    })

    setMap(made)
    setLib(maplibregl)
  }

  function goHome() {
    if (map) moveMap(map, startView({ place, isSample: false, at: null }), motionOff(), room())
  }

  return (
    <main className="map-page">
      <title>Sky map | Starling</title>

      <section className="map-stage" aria-label="Map of stargazing places and light pollution">
        {/* PANEL */}

        {!sheet && !open && (
          <button ref={opener} type="button" className="map-opener" aria-controls="map-panel" aria-expanded="false" onClick={() => toggle(true)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="3.5" cy="6" r="1.6" fill="currentColor" />
              <circle cx="3.5" cy="12" r="1.6" fill="currentColor" />
              <circle cx="3.5" cy="18" r="1.6" fill="currentColor" />
            </svg>
            Places near you
          </button>
        )}

        <MapPanel sheet={sheet} open={open} expanded={expanded} onClose={() => toggle(false)} onExpand={() => setExpanded(!expanded)} closeRef={closeButton}>
          {spot ? (
            <SpotView spot={spot} step={spotSky.step} clouds={spotSky.clouds} home={isSample ? null : place} advanced={mode === 'advanced'} onBack={closeSpot} backRef={spotBack} />
          ) : (
            <ListView isSample={isSample} placeName={place.name} homeStep={homeStep} onSetPlace={openPicker} onTown={showTown} onPlace={() => {}} />
          )}
        </MapPanel>

        <p className="visually-hidden" aria-live="polite">{spot ? 'Showing this spot' : ''}</p>



        {/* LAYERS */}

        <LayersMenu layers={layers} lightsView={lightsView} light={light} onChange={(id, on) => setLayers({ ...layers, [id]: on })} onLightsView={setLightsView} onDismiss={() => clicks.current?.skip()} />



        {/* MAP */}

        <MapCanvas view={view} style={style} onMap={ready} />



        {/* BOTTOM */}

        <div className="map-bottom-bar">
          {layers.lights && <LightScale view={lightsView} light={light} />}
        </div>

        <MapButtons
          home={!isSample}
          onZoomIn={() => map?.zoomIn({ animate: !motionOff() })}
          onZoomOut={() => map?.zoomOut({ animate: !motionOff() })}
          onHome={goHome}
        />
      </section>
    </main>
  )
}

export default SkyMap
