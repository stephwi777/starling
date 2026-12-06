import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import source from '../map/openfreemap-dark.json'
import { starlingStyle } from '../map/baseStyle.js'
import { startLayers } from '../map/layers.js'
import { readMapAddress, writeMapAddress } from '../map/mapAddress.js'
import { TOWN_ZOOM, fitInside, goesHome, mapPadding, motionOff, moveMap, onScreen, openingView, placeTarget, startView } from '../map/view.js'
import { areaView } from '../map/areaView.js'
import { holdStill } from '../map/stillMap.js'
import { skyStepAt } from '../map/lightTiles.js'
import { placeWeather, spotClouds } from '../map/spotClouds.js'
import { cellOfId, cellsNear, makeCellLoader } from '../map/osmCells.js'
import { starNightsFor } from '../map/starNights.js'
import { spotClicks } from '../map/spotClicks.js'
import { CHECKING, HOLD, spotOnShow } from '../map/spotHold.js'
import { findPlace, kindWord } from '../map/placeWords.js'
import { placeTonight } from '../map/placeSky.js'
import certified from '../map/places/certified.json'
import { loadFrames } from '../map/cloudTimes.js'
import { CLOUD_PREFIX, ringBounds } from '../map/cloudStyle.js'
import { cloudinessAt } from '../map/cloudTiles.js'
import { cloudAnswer } from '../map/cloudAnswer.js'
import { FAILED } from '../map/cloudWords.js'
import { loadAuroraLine } from '../map/auroraLine.js'
import { cloudLookup, cloudScene, photosFailed, photosFor, photosFresh, ringInView, ringPadding } from '../map/cloudScene.js'
import useMedia from '../hooks/useMedia.js'
import MapCanvas from '../components/map/MapCanvas.jsx'
import MapButtons from '../components/map/MapButtons.jsx'
import MapPanel from '../components/map/MapPanel.jsx'
import ListView from '../components/map/ListView.jsx'
import SpotView from '../components/map/SpotView.jsx'
import PlaceView from '../components/map/PlaceView.jsx'
import { markerPlaces, nearCenter, showPlaces } from '../components/map/placeMarkers.js'
import { addSpotMarker } from '../components/map/spotMarker.js'
import LayersMenu from '../components/map/LayersMenu.jsx'
import LightScale from '../components/map/LightScale.jsx'
import CloudTimeline from '../components/map/CloudTimeline.jsx'
import { addHomeMarker, homeKey } from '../components/map/homeMarker.js'
import './SkyMap.css'



// SETTINGS

const PHONE = '(width < 700px)'
const PLACES = certified.map(place => ({ ...place, kindName: kindWord(place.kind) }))
const OSM_BASE = `${import.meta.env.BASE_URL}places/osm/`
const HOME_REACH_KM = 500
const UNAVAILABLE = 'Unavailable right now.'
const MINUTE = 60 * 1000



// MOTION

function useStill() {
  const [still, setStill] = useState(false)

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const check = () => setStill(motionOff())
    const watcher = new MutationObserver(check)

    check()
    media.addEventListener('change', check)
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    return () => {
      media.removeEventListener('change', check)
      watcher.disconnect()
    }
  }, [])

  return still
}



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
  const home = isSample ? null : place
  const placeKey = `${place.latitude},${place.longitude},${isSample}`
  const [cloudReach, setCloudReach] = useState('near')
  const reach = home ? cloudReach : 'world'
  const [loaded, setLoaded] = useState({ list: [], loadedAt: null, key: null, failed: false })
  const frames = photosFor(loaded, placeKey)
  const framesNow = useRef(loaded)
  const [wanted, setWanted] = useState(0)
  const [cloudShown, setCloudShown] = useState(null)
  const [preload, setPreload] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [answer, setAnswer] = useState({ key: null, found: null })
  const [cloudNow, setCloudNow] = useState(() => Date.now())
  const [aurora, setAurora] = useState({ key: null, line: null })
  const still = useStill()
  const cloudKey = `${reach} ${light}`
  const [playedFor, setPlayedFor] = useState(cloudKey)

  if (playedFor !== cloudKey) {
    setPlayedFor(cloudKey)
    setPreload(false)
    setPlaying(false)
  }

  const scene = useMemo(() => cloudScene({ on: layers.clouds, frames: frames.list, wanted, shown: cloudShown, preload, home, reach, light }), [layers.clouds, frames.list, wanted, cloudShown, preload, home, reach, light])
  const cloudFrame = scene ? scene.frames[scene.shown] : null
  const style = useMemo(() => starlingStyle(source, { roads: layers.roads, light, lights, clouds: scene }), [layers.roads, light, lights, scene])
  const shownKey = useRef(placeKey)
  const [homeSky, setHomeSky] = useState({ key: null, step: null })
  const homeStep = homeSky.key === placeKey ? homeSky.step : null
  const sheet = useMedia(PHONE)
  const [open, setOpen] = useState(true)
  const [expanded, setExpanded] = useState(Boolean(linked))
  const panel = useRef(null)
  const [sheetTop, setSheetTop] = useState(null)

  if (sheet && expanded && playing) setPlaying(false)

  const closeButton = useRef(null)
  const bottomBar = useRef(null)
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
  const [placeSky, setPlaceSky] = useState({ id: null, clouds: CHECKING, timeZone: undefined })
  const zone = chosen?.timeZone ?? (placeSky.id === chosen?.id ? placeSky.timeZone : undefined)
  const tonight = useMemo(() => {
    if (!chosen) return null
    if (zone) return placeTonight({ ...chosen, timeZone: zone }, new Date())

    return zone === null ? { moon: UNAVAILABLE, dark: UNAVAILABLE } : { moon: CHECKING, dark: CHECKING }
  }, [chosen, zone])
  const cells = useMemo(() => makeCellLoader({ base: OSM_BASE }), [])
  const [osmPlaces, setOsmPlaces] = useState(() => new Map())
  const [homeLoaded, setHomeLoaded] = useState(null)
  const [parks, setParks] = useState([])
  const parksAsked = useRef(false)
  const places = useMemo(() => [...PLACES, ...osmPlaces.values()], [osmPlaces])
  const searchPlaces = useMemo(() => [...places, ...parks.filter(park => !osmPlaces.has(park.id))], [places, parks, osmPlaces])
  const answerReady = homeLoaded === placeKey
  const markerList = useMemo(() => markerPlaces(places, layers, home), [places, layers.places, layers.observatories, home])
  const placesNow = useRef(places)
  const markersNow = useRef(markerList)
  const placeOpener = useRef(null)
  const placeBack = useRef(null)
  const placeFocus = useRef(false)
  const placeChooser = useRef(null)
  const placeMarks = useRef(null)
  const chosenNow = useRef(linked)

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
    if (isSample) return

    const ask = new AbortController()

    loadAuroraLine(place, new Date(), { signal: ask.signal }).then(line => {
      if (!ask.signal.aborted) setAurora({ key: placeKey, line })
    }, () => {})

    return () => ask.abort()
  }, [placeKey])

  useEffect(() => {
    const element = panel.current

    if (!sheet || !element || typeof ResizeObserver === 'undefined') return

    const watch = new ResizeObserver(() => {
      if (element.dataset.state === 'small') setSheetTop(element.parentElement.clientHeight - element.offsetTop)
    })

    watch.observe(element)

    return () => watch.disconnect()
  }, [sheet])

  useEffect(() => {
    if (!map || placeKey === shownKey.current) return

    shownKey.current = placeKey
    if (layers.clouds && reach === 'near' && !address.at && !address.place) fitRing(map)
    else if (goesHome({ isSample, linked: Boolean(address.at || linked), moved: moved.current })) moveMap(map, startView({ place, isSample, at: null }), motionOff(), room())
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
    placesNow.current = places
  }, [places])

  useEffect(() => {
    framesNow.current = loaded
  }, [loaded])

  useEffect(() => {
    if (!layers.clouds || photosFresh(framesNow.current, placeKey, Date.now())) return

    const ask = new AbortController()

    loadFrames(home, { signal: ask.signal }).then(list => {
      if (ask.signal.aborted) return
      setLoaded({ list, loadedAt: list.length ? Date.now() : null, key: placeKey, failed: list.length === 0 })
      setWanted(Math.max(list.length - 1, 0))
      setCloudShown(list.length ? list.length - 1 : null)
      setCloudNow(Date.now())
    }, error => {
      if (ask.signal.aborted || error.name === 'AbortError') return
      setLoaded(known => photosFailed(known, placeKey))
    })

    return () => ask.abort()
  }, [layers.clouds, placeKey, home])

  useEffect(() => {
    if (!layers.clouds) return

    const timer = setInterval(() => setCloudNow(Date.now()), MINUTE)

    return () => clearInterval(timer)
  }, [layers.clouds])

  useEffect(() => {
    if (!layers.clouds || !home || !answerReady) return

    const ask = new AbortController()

    cloudAnswer({ home, places: placesNow.current, now: new Date(), signal: ask.signal }).then(found => {
      if (!ask.signal.aborted) setAnswer({ key: placeKey, found })
    }, error => {
      if (!ask.signal.aborted && error.name !== 'AbortError') setAnswer({ key: placeKey, found: { text: FAILED, rows: [] } })
    })

    return () => ask.abort()
  }, [layers.clouds, placeKey, answerReady, home])

  useEffect(() => {
    if (!map || !scene || wanted === scene.shown) return

    const id = `${CLOUD_PREFIX}${wanted}`
    const check = () => {
      if (map.getSource(id) && map.isSourceLoaded(id)) setCloudShown(wanted)
    }

    check()
    map.on('sourcedata', check)

    return () => map.off('sourcedata', check)
  }, [map, scene, wanted])

  useEffect(() => {
    markersNow.current = markerList
    placeMarks.current?.setPlaces(markerList)
  }, [markerList])

  useEffect(() => {
    if (!home) return

    let current = true

    cells.load(cellsNear(home, HOME_REACH_KM)).then(found => {
      if (!current) return
      addPlaces(found)
      setHomeLoaded(placeKey)
    })

    return () => {
      current = false
    }
  }, [placeKey])

  useEffect(() => {
    const cell = !linked && address.place ? cellOfId(address.place) : null

    if (!cell) return

    cells.load([cell]).then(found => {
      const opened = findPlace(found, address.place)

      if (!opened) return
      addPlaces(found)
      placeChooser.current(opened)
    })
  }, [])

  const showMarkers = layers.places || layers.observatories

  useEffect(() => {
    if (!map || !lib || !showMarkers) return

    const marks = showPlaces(lib, map, markersNow.current, { home, chosen: chosenNow.current, onChoose: (picked, from) => placeChooser.current(picked, from, { pan: true }) })

    placeMarks.current = marks

    return () => {
      marks.remove()
      placeMarks.current = null
    }
  }, [map, lib, showMarkers, home])

  useEffect(() => {
    if (!map) return

    const tint = () => placeMarks.current?.setClouds(cloudFrame ? cloudLookup({ frame: cloudFrame, home, reach, at: cloudinessAt }) : null)

    tint()
    map.on('idle', tint)

    return () => map.off('idle', tint)
  }, [map, cloudFrame, home, reach, showMarkers])

  useEffect(() => {
    chosenNow.current = chosen
    placeMarks.current?.update(chosen)
  }, [chosen])

  useEffect(() => {
    if (!chosen) return

    const ask = new AbortController()

    placeWeather(chosen, new Date(), { signal: ask.signal }).then(found => setPlaceSky({ id: chosen.id, ...found }), () => {})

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

  function addPlaces(found) {
    setOsmPlaces(known => {
      if (found.every(place => known.has(place.id))) return known

      const next = new Map(known)

      for (const place of found) next.set(place.id, place)

      return next
    })
  }

  function startSearch() {
    if (parksAsked.current) return

    parksAsked.current = true
    fetch(`${OSM_BASE}parks.json`)
      .then(response => (response.ok ? response.json() : []))
      .then(found => setParks(found.map(park => ({ ...park, kindName: kindWord(park.kind) }))))
      .catch(() => {
        parksAsked.current = false
      })
  }

  function choosePlace(picked, element = null, { pan = false } = {}) {
    const next = picked && (findPlace(placesNow.current, picked.id) ?? (picked.source === 'osm' ? picked : null))
    const cell = !next && picked ? cellOfId(picked.id) : null

    if (cell) {
      cells.load([cell]).then(found => {
        const loaded = findPlace(found, picked.id)

        if (!loaded) return
        addPlaces(found)
        placeChooser.current(loaded, element, { pan })
      })
      return
    }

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

    const center = [there.longitude, there.latitude]
    const canvas = map.getCanvas()
    const seen = onScreen(map.project(center), { width: canvas.clientWidth, height: canvas.clientHeight }, room())

    moveMap(map, pan ? { center } : placeTarget({ center, zoom: map.getZoom(), seen }), motionOff(), tallRoom(map))
  }

  placeChooser.current = choosePlace

  function closePlace() {
    placeFocus.current = true
    setChosen(null)
  }

  function setLayer(id, on) {
    setLayers({ ...layers, [id]: on })

    if (id !== 'clouds') return

    const last = frames.list.length - 1

    setPlaying(false)
    setPreload(false)
    setCloudNow(Date.now())
    setAnswer({ key: null, found: null })
    setLoaded(known => ({ ...known, failed: false }))
    setWanted(Math.max(last, 0))
    setCloudShown(last >= 0 ? last : null)
    if (on && reach === 'near') fitRing(map)
  }

  function chooseReach(next) {
    setCloudReach(next)
    if (next === 'near') fitRing(map)
  }

  function fitRing(target) {
    if (!target || !home) return

    const padding = ringRoom(target)

    if (ringInView(seenBounds(target, padding), home)) return

    moveMap(target, { bounds: ringBounds(home) }, motionOff(), padding)
  }

  function room() {
    return mapPadding({ sheet, open })
  }

  function ringRoom(target) {
    const bar = bottomBar.current
    const canvas = target.getCanvas()
    const size = { width: canvas.clientWidth, height: canvas.clientHeight }

    if (!bar) return fitInside(room(), size)

    const box = canvas.getBoundingClientRect()
    const controls = sheet ? Math.max(0, ...[...bar.parentElement.querySelectorAll('.map-buttons, .map-layers-button')].map(element => element.getBoundingClientRect().bottom - box.top)) : 0

    return fitInside(ringPadding(room(), { offset: parseFloat(getComputedStyle(bar).bottom) || 0, height: bar.offsetHeight, timeline: bar.querySelector('.cloud-timeline')?.offsetHeight ?? 0, loaded: frames.list.length > 0, sheet, controls }), size)
  }

  function seenBounds(target, padding) {
    const canvas = target.getCanvas()
    const corner = target.unproject([padding.left, canvas.clientHeight - padding.bottom])
    const across = target.unproject([canvas.clientWidth - padding.right, padding.top])

    return [[corner.lng, corner.lat], [across.lng, across.lat]]
  }

  const pickPhoto = useCallback(index => {
    setWanted(index)
    setPreload(true)
  }, [])

  const playPhotos = useCallback(() => {
    setPreload(true)
    setPlaying(true)
  }, [])

  const pausePhotos = useCallback(() => setPlaying(false), [])

  function tallRoom(target) {
    return mapPadding({ sheet, open: true, tall: true, height: target.getContainer().clientHeight })
  }

  function ready(made, maplibregl) {
    const opened = chosenNow.current
    const fromLink = Boolean(address.at || address.place)

    made.jumpTo({ ...openingView({ view, opened, at: address.at }), padding: opened ? tallRoom(made) : room() })
    if (layers.clouds && reach === 'near' && !fromLink) fitRing(made)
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

      <section className="map-stage" aria-label="Map of stargazing places and light pollution" style={sheet && sheetTop ? { '--sheet-top': `${sheetTop}px` } : undefined}>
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

        <MapPanel panelRef={panel} sheet={sheet} open={open} expanded={expanded} onClose={() => toggle(false)} onExpand={() => setExpanded(!expanded)} closeRef={closeButton}>
          {shown ? (
            <SpotView spot={shown.spot} step={shown.step} clouds={shown.clouds} home={home} advanced={mode === 'advanced'} onBack={closeSpot} backRef={spotBack} />
          ) : chosen ? (
            <PlaceView place={chosen} home={home} clouds={placeSky.id === chosen.id ? placeSky.clouds : CHECKING} tonight={tonight} nights={starNightsFor(chosen, new Date())} advanced={mode === 'advanced'} onBack={closePlace} backRef={placeBack} />
          ) : (
            <ListView isSample={isSample} placeName={place.name} home={home} homeStep={homeStep} places={places} searchPlaces={searchPlaces} answerReady={answerReady} aurora={aurora.key === placeKey ? aurora.line : null} clouds={layers.clouds && home ? (answer.key === placeKey ? answer.found : null) : undefined} onSearchStart={startSearch} light={light} onSetPlace={openPicker} onTown={showTown} onPlace={result => choosePlace(result)} onChoose={(picked, element) => choosePlace(picked, element)} onHover={found => placeMarks.current?.hover(found)} />
          )}
        </MapPanel>

        <p className="visually-hidden" aria-live="polite">{spot ? 'Showing this spot' : chosen ? `Showing ${chosen.name}` : ''}</p>



        {/* LAYERS */}

        <LayersMenu layers={layers} lightsView={lightsView} light={light} home={home} cloudReach={cloudReach} onChange={setLayer} onLightsView={setLightsView} onCloudReach={chooseReach} onDismiss={() => clicks.current?.skip()} />



        {/* BUTTONS */}

        <MapButtons
          home={!isSample}
          onZoomIn={() => map?.zoomIn({ animate: !motionOff() })}
          onZoomOut={() => map?.zoomOut({ animate: !motionOff() })}
          onHome={goHome}
        />



        {/* MAP */}

        <MapCanvas view={view} style={style} onMap={ready} />



        {/* BOTTOM */}

        <div ref={bottomBar} className="map-bottom-bar">
          {layers.lights && lightsView === 'steps' && <LightScale view={lightsView} light={light} />}
          {layers.clouds && (
            <CloudTimeline
              frames={frames.list}
              index={wanted}
              shown={scene?.shown ?? wanted}
              playing={playing}
              still={still}
              now={cloudNow}
              timeZone={home?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone}
              worldwide={reach === 'world'}
              failed={frames.failed}
              onIndex={pickPhoto}
              onPlay={playPhotos}
              onPause={pausePhotos}
            />
          )}
        </div>
      </section>
    </main>
  )
}

export default SkyMap
