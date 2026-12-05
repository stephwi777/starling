import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import source from '../map/openfreemap-dark.json'
import { starlingStyle } from '../map/baseStyle.js'
import { startLayers } from '../map/layers.js'
import { readMapAddress, writeMapAddress } from '../map/mapAddress.js'
import { TOWN_ZOOM, goesHome, mapPadding, motionOff, moveMap, startView } from '../map/view.js'
import { areaView } from '../map/areaView.js'
import { holdStill } from '../map/stillMap.js'
import { skyStepAt } from '../map/lightTiles.js'
import { spotClouds } from '../map/spotClouds.js'
import { spotClicks } from '../map/spotClicks.js'
import { CHECKING, HOLD, spotOnShow } from '../map/spotHold.js'
import { findPlace, kindWord } from '../map/placeWords.js'
import { placeTonight } from '../map/placeSky.js'
import certified from '../map/places/certified.json'
import useMedia from '../hooks/useMedia.js'
import MapCanvas from '../components/map/MapCanvas.jsx'
import MapButtons from '../components/map/MapButtons.jsx'
import MapPanel from '../components/map/MapPanel.jsx'
import ListView from '../components/map/ListView.jsx'
import SpotView from '../components/map/SpotView.jsx'
import PlaceView from '../components/map/PlaceView.jsx'
import { nearCenter, showPlaces } from '../components/map/placeMarkers.js'
import { addSpotMarker } from '../components/map/spotMarker.js'
import LayersMenu from '../components/map/LayersMenu.jsx'
import LightScale from '../components/map/LightScale.jsx'
import { addHomeMarker, homeKey } from '../components/map/homeMarker.js'
import './SkyMap.css'



// SETTINGS

const PHONE = '(width < 700px)'
const PLACES = certified.map(place => ({ ...place, kindName: kindWord(place.kind) }))



// SKY MAP

function SkyMap() {
  const { place, isSample, openPicker } = usePlace()
  const { light, mode } = useSettings()
  const location = useLocation()
  const navigate = useNavigate()
  const [address] = useState(() => readMapAddress(location.search))
  const [linked] = useState(() => findPlace(PLACES, address.place))
  const [view] = useState(() => (linked && !address.at ? { center: [linked.longitude, linked.latitude], zoom: TOWN_ZOOM } : startView({ place, isSample, at: address.at })))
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
  const [expanded, setExpanded] = useState(Boolean(linked))
  const closeButton = useRef(null)
  const opener = useRef(null)
  const toggled = useRef(false)
  const moved = useRef(false)
  const [spot, setSpot] = useState(null)
  const [spotSky, setSpotSky] = useState({ id: null, step: undefined, clouds: CHECKING })
  const [held, setHeld] = useState(null)
  const [waited, setWaited] = useState(null)
  const shown = spot ? spotOnShow({ latest: { spot, step: spotSky.step, clouds: spotSky.clouds }, held, waited: waited === spot.id }) : null
  const holdTimer = useRef(null)
  const spotCount = useRef(0)
  const spotAsk = useRef(null)
  const spotOpener = useRef(null)
  const spotBack = useRef(null)
  const clicks = useRef(null)
  const [chosen, setChosen] = useState(linked)
  const [placeClouds, setPlaceClouds] = useState({ id: null, clouds: CHECKING })
  const tonight = useMemo(() => (chosen ? placeTonight(chosen, new Date()) : null), [chosen])
  const placeOpener = useRef(null)
  const placeBack = useRef(null)
  const placeFocus = useRef(false)
  const placeChooser = useRef(null)
  const placeMarks = useRef(null)
  const chosenNow = useRef(linked)
  const home = isSample ? null : place

  useEffect(() => {
    navigate({ search: writeMapAddress({ layers, place: chosen?.id ?? null }) }, { replace: true })
  }, [layers, chosen, location.search])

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
    if (goesHome({ isSample, linked: Boolean(address.at || linked), moved: moved.current })) moveMap(map, startView({ place, isSample, at: null }), motionOff(), room())
  }, [map, placeKey])

  useEffect(() => {
    if (!map || !lib || !spot) return

    const pin = addSpotMarker(lib, map, spot)

    return () => pin.remove()
  }, [map, lib, spot])

  useEffect(() => {
    if (spot) spotBack.current?.focus({ preventScroll: true })
  }, [spot])

  useEffect(() => {
    if (!map || !lib || !layers.places) return

    const marks = showPlaces(lib, map, PLACES, { home, chosen: chosenNow.current, onChoose: (picked, from) => placeChooser.current(picked, from) })

    placeMarks.current = marks

    return () => {
      marks.remove()
      placeMarks.current = null
    }
  }, [map, lib, layers.places, home])

  useEffect(() => {
    chosenNow.current = chosen
    placeMarks.current?.update(chosen)
  }, [chosen])

  useEffect(() => {
    if (!chosen) return

    const ask = new AbortController()

    spotClouds(chosen, new Date(), { signal: ask.signal }).then(clouds => setPlaceClouds({ id: chosen.id, clouds }), () => {})

    return () => ask.abort()
  }, [chosen])

  useEffect(() => {
    if (!placeFocus.current) return

    placeFocus.current = false

    if (chosen) {
      placeBack.current?.focus({ preventScroll: true })
      return
    }

    const from = placeOpener.current
    const row = from?.id ? document.querySelector(`.map-place[data-place="${from.id}"]`) : null
    const back = from?.element?.isConnected ? from.element : row

    ;(back ?? map?.getCanvas())?.focus({ preventScroll: true })
  }, [chosen, map])

  useEffect(() => () => {
    spotAsk.current?.abort()
    clicks.current?.stop()
    clearTimeout(holdTimer.current)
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
    setChosen(null)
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
    clearTimeout(holdTimer.current)
    holdTimer.current = setTimeout(() => setWaited(id), HOLD)
    setHeld(chosen ? null : shown)
    setChosen(null)
    setSpot(next)
    setSpotSky({ id, step: undefined, clouds: CHECKING })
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

  function choosePlace(picked, element = null) {
    const next = picked && findPlace(PLACES, picked.id)

    if (!next) return

    const same = next.id === chosen?.id

    spotAsk.current?.abort()
    clearTimeout(holdTimer.current)
    setSpot(null)
    setHeld(null)
    placeOpener.current = { id: next.id, element }
    placeFocus.current = !same
    moved.current = true
    setChosen(next)
    setOpen(true)
    setExpanded(true)

    if (same) placeBack.current?.focus({ preventScroll: true })
    if (!map) return

    const there = nearCenter(next, map.getCenter().lng)

    moveMap(map, { center: [there.longitude, there.latitude], zoom: Math.max(map.getZoom(), TOWN_ZOOM) }, motionOff(), tallRoom(map))
  }

  placeChooser.current = choosePlace

  function closePlace() {
    placeFocus.current = true
    setChosen(null)
  }

  function room() {
    return mapPadding({ sheet, open })
  }

  function tallRoom(target) {
    return mapPadding({ sheet, open: true, tall: true, height: target.getContainer().clientHeight })
  }

  function ready(made, maplibregl) {
    made.jumpTo({ ...view, padding: linked ? tallRoom(made) : room() })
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
          {shown ? (
            <SpotView spot={shown.spot} step={shown.step} clouds={shown.clouds} home={home} advanced={mode === 'advanced'} onBack={closeSpot} backRef={spotBack} />
          ) : chosen ? (
            <PlaceView place={chosen} home={home} clouds={placeClouds.id === chosen.id ? placeClouds.clouds : CHECKING} tonight={tonight} advanced={mode === 'advanced'} onBack={closePlace} backRef={placeBack} />
          ) : (
            <ListView isSample={isSample} placeName={place.name} home={home} homeStep={homeStep} places={PLACES} light={light} onSetPlace={openPicker} onTown={showTown} onPlace={result => choosePlace(result)} onChoose={(picked, element) => choosePlace(picked, element)} />
          )}
        </MapPanel>

        <p className="visually-hidden" aria-live="polite">{spot ? 'Showing this spot' : chosen ? `Showing ${chosen.name}` : ''}</p>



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
