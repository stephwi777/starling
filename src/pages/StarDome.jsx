import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { useNow } from '../sky/useNow.js'
import { buildNight, localParts, nightStart } from '../sky/night.js'
import { clock, wideCompass } from '../sky/words.js'
import { openingTime, rulerMarks, rulerRange, sunNeverSets, timeLine } from '../sky/dome/domeTime.js'
import { horizonVector, prepareSky, skyAt } from '../sky/dome/skyAt.js'
import { altAzOf, camera, project, startView } from '../sky/dome/view.js'
import { cardFacts } from '../sky/dome/facts.js'
import { cardLift, coveredBySheet, pickFov } from '../sky/dome/placement.js'
import { searchEntries, searchSky } from '../sky/dome/search.js'
import { savedEntries } from '../sky/dome/savedEntries.js'
import { whatsUp } from '../sky/dome/whatsUp.js'
import { GEAR_PRESETS } from '../sky/dome/gear.js'
import { addRecent, chosenSetup, loadDome, saveDome, toggleFavorite } from '../sky/dome/domeStorage.js'
import DomeCanvas from '../components/dome/DomeCanvas.jsx'
import DomeControls from '../components/dome/DomeControls.jsx'
import ObjectCard from '../components/dome/ObjectCard.jsx'
import LayersSheet from '../components/dome/LayersSheet.jsx'
import GearPicker from '../components/dome/GearPicker.jsx'
import NightRuler from '../components/dome/NightRuler.jsx'
import FindPanel from '../components/dome/FindPanel.jsx'
import WhatsUpList from '../components/dome/WhatsUpList.jsx'
import './StarDome.css'



// SETTINGS

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const NARROW = 760
const GLIDE = 600
const SAY_EVERY = 1000
const STILL_STEP = 30 * MINUTE
const STILL_EVERY = 1000

const FIRST_LAYERS = { lines: true, names: true, borders: false, planets: true, deep: true, milkyWay: true, grid: false, ground: true, labels: true }



// HELPERS

function motionOff() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('still')
}

function isNarrow() {
  return innerWidth < NARROW
}

function useNarrow() {
  const [narrow, setNarrow] = useState(isNarrow)

  useEffect(() => {
    const resize = () => setNarrow(isNarrow())

    addEventListener('resize', resize)

    return () => removeEventListener('resize', resize)
  }, [])

  return narrow
}

function openingDark(night) {
  return night.astroDusk ?? night.nauticalDusk ?? (night.sunset ? new Date(night.sunset.getTime() + HOUR) : night.midnight)
}

function opening(place, now, key) {
  const start = openingTime(place, now)

  if (!start.daytime) return { key, live: true, daytime: false, tell: false }

  const later = start.time > rulerRange(buildNight(place, 0, now)).end

  return { key, live: false, daytime: true, tell: false, base: now, night: later ? 1 : 0, time: start.time }
}

function nightsFromTonight(value, place, now) {
  const [year, month, day] = value.split('-').map(Number)
  const tonight = localParts(nightStart(place, now), place.timeZone)

  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(tonight.year, tonight.month - 1, tonight.day)) / DAY)
}

function currentItem(item, sky) {
  if (!item || item.kind !== 'body') return item

  return sky.bodies.find(body => body.item.id === item.id)?.item ?? item
}

function shortWay(from, to) {
  return ((to - from + 540) % 360) - 180
}



// STAR DOME

function StarDome() {
  const { place } = usePlace()
  const { mode, light, setLight } = useSettings()
  const now = useNow(MINUTE)
  const narrow = useNarrow()
  const placeKey = `${place.latitude},${place.longitude}`

  const [when, setWhen] = useState(() => opening(place, new Date(), placeKey))
  const [view, setView] = useState(() => startView(place.latitude, isNarrow()))
  const [layers, setLayers] = useState(FIRST_LAYERS)
  const [selected, setSelected] = useState(null)
  const [panel, setPanel] = useState(null)
  const [dome, setDome] = useState(() => loadDome())
  const [playing, setPlaying] = useState(false)
  const [spoken, setSpoken] = useState('')

  const viewNow = useRef(view)
  const timeNow = useRef(null)
  const glide = useRef(0)
  const speech = useRef({ at: 0, timer: 0 })

  if (when.key !== placeKey) {
    setWhen(opening(place, now, placeKey))
    setView(startView(place.latitude, narrow))
    setPlaying(false)
    setSelected(null)
    setPanel(null)
  }



  // NIGHT

  const time = when.live ? now : when.time
  const base = when.live ? now : when.base
  const nightIndex = when.live ? 0 : when.night
  const anchor = useMemo(() => nightStart(place, base).getTime(), [place, base])
  const night = useMemo(() => buildNight(place, nightIndex, new Date(anchor)), [place, nightIndex, anchor])
  const range = useMemo(() => rulerRange(night), [night])
  const span = useMemo(() => ({ start: range.start.getTime(), end: range.end.getTime() }), [range])
  const marks = useMemo(() => rulerMarks(night, night.observer), [night])

  if (when.live && (now < range.start || now > range.end)) {
    const next = opening(place, now, placeKey)

    if (!next.live) setWhen(next)
  }

  const prepared = useMemo(() => prepareSky(night.midnight), [night])
  const sky = useMemo(() => skyAt(time, place, prepared), [time, place, prepared])
  const dayLine = useMemo(() => timeLine(time, now, night, place.timeZone, place), [time, now, night, place])
  const shownClock = clock(time, place.timeZone)
  const told = when.tell && !when.live ? `Sky at ${shownClock} ${!dayLine || dayLine === 'Tonight' ? 'tonight' : `on ${dayLine}`}` : ''



  // GEAR AND LISTS

  const setups = [...GEAR_PRESETS, ...dome.setups]
  const setup = chosenSetup(dome)
  const item = currentItem(selected, sky)
  const facts = useMemo(() => panel === 'card' && item ? cardFacts(item, sky, place, { mode, gear: setup }) : null, [panel, item, sky, place, mode, setup])
  const entries = useMemo(() => panel === 'find' ? searchEntries(sky, prepared) : [], [panel, sky, prepared])
  const rows = useMemo(() => panel === 'up' ? whatsUp(sky, place.timeZone, prepared) : [], [panel, sky, place, prepared])

  useEffect(() => {
    saveDome(dome)
  }, [dome])

  useEffect(() => {
    viewNow.current = view
    timeNow.current = time
  })



  // TIME

  const moveTime = useCallback((value, tell) => setWhen(current => ({
    ...current,
    live: false,
    daytime: false,
    tell,
    base: current.live ? new Date() : current.base,
    night: current.live ? 0 : current.night,
    time: new Date(value),
  })), [])

  function rulerTime(value) {
    setPlaying(false)
    moveTime(value, true)
  }

  function pickDate(value) {
    const today = new Date()
    const index = nightsFromTonight(value, place, today)

    setPlaying(false)
    setWhen(current => ({ ...current, live: false, daytime: false, tell: true, base: today, night: index, time: openingDark(buildNight(place, index, today)) }))
  }

  function goNow() {
    const today = new Date()
    const tonight = rulerRange(buildNight(place, 0, today))

    setPlaying(false)
    setSpoken('')

    if (today < tonight.start || today > tonight.end) setWhen(opening(place, today, placeKey))
    else setWhen(current => ({ key: current.key, live: true, daytime: false, tell: false }))
  }

  function play() {
    if (playing) setWhen(current => ({ ...current, tell: true }))
    else if (time >= range.end.getTime() - MINUTE) moveTime(range.start, false)

    setPlaying(!playing)
  }

  useEffect(() => {
    if (!playing) return undefined

    const end = range.end.getTime()
    let shown = Math.max(timeNow.current.getTime(), range.start.getTime())

    const advance = by => {
      shown = Math.min(end, shown + by)
      moveTime(shown, shown >= end)

      if (shown >= end) setPlaying(false)
    }

    if (motionOff()) {
      const timer = setInterval(() => advance(STILL_STEP), STILL_EVERY)

      return () => clearInterval(timer)
    }

    let frame = 0
    let last = null

    const tick = stamp => {
      if (last !== null) advance((stamp - last) / 1000 * HOUR)

      last = stamp

      if (shown < end) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [playing, range, moveTime])



  // LIVE REGION

  useEffect(() => {
    const words = speech.current

    clearTimeout(words.timer)

    if (!told) return

    words.timer = setTimeout(() => {
      words.at = Date.now()
      setSpoken(told)
    }, Math.max(0, words.at + SAY_EVERY - Date.now()))
  }, [told])

  useEffect(() => {
    const words = speech.current

    return () => clearTimeout(words.timer)
  }, [])



  // VIEW

  const glideTo = useCallback(target => {
    const from = viewNow.current
    const alt = Math.max(-90, Math.min(90, target.alt))
    const fov = target.fov ?? from.fov
    const turnBy = shortWay(from.az, target.az)

    cancelAnimationFrame(glide.current)

    if (motionOff()) {
      setView({ ...from, az: target.az, alt, fov })

      return
    }

    const started = performance.now()

    const frame = stamp => {
      const done = Math.min(1, (stamp - started) / GLIDE)
      const eased = 1 - (1 - done) ** 3

      setView({ az: (from.az + turnBy * eased + 360) % 360, alt: from.alt + (alt - from.alt) * eased, fov: from.fov * (fov / from.fov) ** eased })

      if (done < 1) glide.current = requestAnimationFrame(frame)
    }

    glide.current = requestAnimationFrame(frame)
  }, [])

  useEffect(() => () => cancelAnimationFrame(glide.current), [])

  const handView = useCallback(next => {
    cancelAnimationFrame(glide.current)
    setView(next)
  }, [])

  function spotOf(target) {
    return horizonVector(target.ra, target.dec, sky.lst, place.latitude)
  }

  function center(target, fov = viewNow.current.fov) {
    const spot = altAzOf(spotOf(target))

    glideTo({ az: spot.az, alt: narrow ? cardLift(spot.alt, fov, innerWidth, innerHeight) : spot.alt, fov })
  }



  // PICKING

  function pick(target) {
    setSelected(target)
    setPanel('card')
    setDome(current => addRecent(current, target.id))
  }

  function pickOnDome(target) {
    const fresh = currentItem(target, sky)
    const point = project(camera(viewNow.current, innerWidth, innerHeight), spotOf(fresh))

    pick(fresh)

    if (narrow && coveredBySheet(point, innerHeight)) center(fresh)
  }

  function pickAndCenter(target) {
    const fresh = currentItem(target, sky)
    pick(fresh)
    center(fresh, pickFov(fresh, viewNow.current.fov))
  }

  function show(name) {
    setPanel(name)
    setSelected(null)
  }

  function closeCard() {
    setPanel(null)
    setSelected(null)
  }

  function addTelescope(added) {
    setDome(current => ({
      ...current,
      setups: current.setups.some(one => one.id === added.id) ? current.setups : [...current.setups, added],
      gearId: added.id,
    }))
  }

  const close = useCallback(() => setPanel(null), [])

  return (
    <main className="dome-page">
      <title>Star dome | Starling</title>



      {/* DOME */}

      <DomeCanvas
        view={view}
        onView={handView}
        sky={sky}
        prepared={prepared}
        layers={layers}
        selected={item}
        gear={setup}
        onPick={pickOnDome}
        label={`Sky dome facing ${wideCompass(view.az)} at ${shownClock}. Use the What’s up list to read what’s visible.`}
        latitude={place.latitude}
        morning={time > night.midnight}
      />

      <p className="visually-hidden" aria-live="polite">{spoken}</p>



      {/* CONTROLS */}

      <DomeControls
        layout="full"
        view={view}
        time={shownClock}
        timeLine={dayLine}
        narrow={narrow}
        gear={setup}
        onFind={() => show('find')}
        onLayers={() => show('layers')}
        onList={() => show('up')}
        onTurn={az => glideTo({ az, alt: viewNow.current.alt })}
        onTime={() => show('ruler')}
        onGear={() => show('gear')}
      >
        {when.daytime && <p className="dome-pill dome-note">{sunNeverSets(night) ? 'The Sun doesn’t set here tonight' : `It’s daytime, so here’s tonight at ${shownClock}`}</p>}
      </DomeControls>



      {/* PANELS */}

      <NightRuler open={panel === 'ruler'} time={time.getTime()} onTime={rulerTime} range={span} marks={marks} timeZone={place.timeZone} dayLine={dayLine} onDate={pickDate} onPlay={play} playing={playing} onNow={goNow} onClose={close} />
      {panel === 'find' && <FindPanel open entries={entries} recents={savedEntries(dome.recents, entries, prepared)} favorites={savedEntries(dome.favorites, entries, prepared)} search={searchSky} onPick={pickAndCenter} onClose={close} />}
      <WhatsUpList open={panel === 'up'} rows={rows} time={time} timeZone={place.timeZone} onPick={pickAndCenter} onClose={close} />
      {panel === 'layers' && <LayersSheet layers={layers} onLayers={setLayers} gearOn={Boolean(setup)} onGear={() => show('gear')} light={light} onLight={setLight} onClose={close} />}
      {panel === 'gear' && <GearPicker setups={setups} chosenId={dome.gearId} onChoose={id => setDome(current => ({ ...current, gearId: id }))} onAddTelescope={addTelescope} onClose={close} />}
      {facts && <ObjectCard facts={facts} saved={dome.favorites.includes(item.id)} onSave={() => setDome(current => toggleFavorite(current, item.id))} onCenter={() => center(item)} onClose={closeCard} moonAngle={sky.moon.angle} />}
    </main>
  )
}

export default StarDome
