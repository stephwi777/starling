import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { useNow } from '../sky/useNow.js'
import { buildNight, localParts, nightStart } from '../sky/night.js'
import { clock, fists, wideCompass } from '../sky/words.js'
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
import { HOLD, heroWords, holdHero, inViewGroups, pickHero } from '../sky/dome/hero.js'
import { arrowSpot, guideWords, isFound } from '../sky/dome/guide.js'
import { askForMotion, canFollow, NO_SENSOR_WAIT, waitForReading } from '../components/dome/phoneSensors.js'
import { usePhoneAim } from '../components/dome/usePhoneAim.js'
import DomeCanvas from '../components/dome/DomeCanvas.jsx'
import DomeControls from '../components/dome/DomeControls.jsx'
import ObjectCard from '../components/dome/ObjectCard.jsx'
import LayersSheet from '../components/dome/LayersSheet.jsx'
import GearPicker from '../components/dome/GearPicker.jsx'
import NightRuler from '../components/dome/NightRuler.jsx'
import FindPanel from '../components/dome/FindPanel.jsx'
import WhatsUpList from '../components/dome/WhatsUpList.jsx'
import FollowStart from '../components/dome/FollowStart.jsx'
import FollowOverlay, { lineUpWords } from '../components/dome/FollowOverlay.jsx'
import CompassSheet from '../components/dome/CompassSheet.jsx'
import InViewList from '../components/dome/InViewList.jsx'
import PhoneNote from '../components/dome/PhoneNote.jsx'
import './StarDome.css'



// SETTINGS

export const FOLLOW_IN_DOME = false

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const NARROW = 760
const GLIDE = 600
const SAY_EVERY = 1000
const STILL_STEP = 30 * MINUTE
const STILL_EVERY = 1000
const GUIDE_EVERY = 2000
const HERO_CHECK = HOLD + 50
const FOLLOW_FOV = 38
const FOLLOW_MIN = 12
const FOLLOW_MAX = 90
const DAYLIGHT = -0.8
const CLOSE_ON_FOLLOW = ['ruler', 'layers', 'gear']

const FIRST_LAYERS = { lines: true, names: true, borders: false, planets: true, deep: true, milkyWay: true, grid: false, ground: true, labels: true }
const NO_HERO = { item: null, pending: null, since: 0 }
const EMPTY_HERO = { item: null, since: 0 }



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

function isSun(item) {
  return item.kind === 'body' && item.object?.kind === 'sun'
}



// STAR DOME

function StarDome({ phone = false }) {
  const { place, isSample, openPicker } = usePlace()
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
  const [canFollowHere] = useState(() => typeof window !== 'undefined' && canFollow(window))
  const [following, setFollowing] = useState(false)
  const [motion, setMotion] = useState('idle')
  const [saidNo, setSaidNo] = useState(false)
  const [target, setTarget] = useState(null)
  const [hero, setHero] = useState(EMPTY_HERO)
  const [inView, setInView] = useState(null)
  const [offset, setOffset] = useState(0)
  const [lineUp, setLineUp] = useState(null)
  const [lined, setLined] = useState(false)

  const viewNow = useRef(view)
  const timeNow = useRef(null)
  const glide = useRef(0)
  const speech = useRef({ at: 0, timer: 0, hero: 0, guideAt: 0, guide: 0, foundFor: null })
  const heroNow = useRef(NO_HERO)
  const seen = useRef({ hits: [], width: 0, height: 0, timer: 0 })

  if (when.key !== placeKey) {
    setWhen(opening(place, now, placeKey))
    setView(startView(place.latitude, narrow))
    setPlaying(false)
    setSelected(null)
    setPanel(null)
  }



  // NIGHT

  const live = when.live || following
  const time = live ? now : when.time
  const base = live ? now : when.base
  const nightIndex = live ? 0 : when.night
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
  const told = when.tell && !live ? `Sky at ${shownClock} ${!dayLine || dayLine === 'Tonight' ? 'tonight' : `on ${dayLine}`}` : ''



  // GEAR AND LISTS

  const setups = [...GEAR_PRESETS, ...dome.setups]
  const setup = chosenSetup(dome)
  const item = currentItem(selected, sky)
  const facts = useMemo(() => panel === 'card' && item ? cardFacts(item, sky, place, { mode, gear: setup }) : null, [panel, item, sky, place, mode, setup])
  const entries = useMemo(() => panel === 'find' ? searchEntries(sky, prepared).filter(entry => !following || !isSun(entry.item)) : [], [panel, sky, prepared, following])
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
    const heard = seen.current

    return () => {
      clearTimeout(words.timer)
      clearTimeout(words.hero)
      clearTimeout(words.guide)
      clearTimeout(heard.timer)
    }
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

    if (following) setView(current => ({ ...current, fov: Math.max(FOLLOW_MIN, Math.min(FOLLOW_MAX, next.fov)) }))
    else setView(next)
  }, [following])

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

    if (following && lineUp) {
      if (!isSun(fresh)) setLineUp({ step: 'point', name: fresh.name, item: fresh })

      return
    }

    const point = project(camera(viewNow.current, innerWidth, innerHeight), spotOf(fresh))

    pick(fresh)

    if (narrow && !following && coveredBySheet(point, innerHeight)) center(fresh)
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



  // FOLLOWING

  const aim = usePhoneAim({ on: following, place, fov: view.fov, offset })
  const shown = following && aim.view ? aim.view : view
  const starting = phone && canFollowHere && motion === 'idle'
  const plate = Boolean(target || lineUp)
  const daylight = following && !plate && sky.sun.alt > DAYLIGHT
  const phoneNote = (phone && !canFollowHere) || motion === 'none'

  function follow() {
    cancelAnimationFrame(glide.current)
    goNow()
    forgetHero()
    setFollowing(true)
    setMotion('on')
    setSaidNo(false)
    setView(current => ({ ...current, fov: FOLLOW_FOV }))
    setPanel(current => CLOSE_ON_FOLLOW.includes(current) ? null : current)
  }

  function askToFollow() {
    const asked = askForMotion(window)

    setMotion('starting')

    asked.then(answer => {
      if (answer !== 'granted') {
        setMotion('refused')
        setSaidNo(true)

        return
      }

      waitForReading(window, NO_SENSOR_WAIT).then(heard => heard ? follow() : setMotion('none'))
    })
  }

  function stopFollowing() {
    if (aim.view) setView({ az: aim.view.az, alt: aim.view.alt, fov: view.fov })

    setFollowing(false)
    setTarget(null)
    setLineUp(null)
    forgetHero()
  }

  function toggleFollow() {
    if (following) stopFollowing()
    else if (motion === 'on') follow()
    else if (motion !== 'starting') askToFollow()
  }



  // HERO

  function forgetHero() {
    clearTimeout(seen.current.timer)
    heroNow.current = NO_HERO
    setHero(EMPTY_HERO)
  }

  function holdOn(drawn, width, height) {
    const hits = drawn.filter(hit => hit.x >= 0 && hit.x <= width && hit.y >= 0 && hit.y <= height)
    const was = heroNow.current
    const next = holdHero(was, pickHero(hits, width, height), performance.now())

    clearTimeout(seen.current.timer)
    heroNow.current = next
    Object.assign(seen.current, { hits, width, height, timer: next.pending ? setTimeout(() => holdOn(hits, width, height), HERO_CHECK) : 0 })

    if (next.item?.id !== was.item?.id) setHero({ item: next.item, since: Date.now() })
  }

  const heroItem = following ? currentItem(hero.item, sky) : null
  const heroLine = useMemo(() => heroItem ? heroWords(heroItem, cardFacts(heroItem, sky, place, { mode })) : null, [heroItem, sky, place, mode])
  const heroSay = heroLine && !target ? `${heroLine.title}, ${heroLine.line}` : ''

  useEffect(() => {
    const words = speech.current

    clearTimeout(words.hero)

    if (!heroSay) return

    words.hero = setTimeout(() => setSpoken(heroSay), SAY_EVERY)
  }, [heroSay])



  // FINDING

  const targetItem = following && target ? currentItem(target, sky) : null
  const targetSpot = targetItem ? spotOf(targetItem) : null
  const targetLine = useMemo(() => targetItem ? heroWords(targetItem, cardFacts(targetItem, sky, place, { mode })) : null, [targetItem, sky, place, mode])
  const found = targetSpot ? isFound(shown, targetSpot) : false
  const guide = targetSpot && !found ? guideWords(shown, targetSpot, mode === 'advanced') : ''
  const arrow = targetSpot && !found ? arrowSpot(camera(shown, innerWidth, innerHeight), shown, targetSpot, innerWidth, innerHeight) : null
  const guideSay = targetLine ? (found ? `There it is! ${targetLine.title}` : guide) : ''

  useEffect(() => {
    speech.current.foundFor = null
  }, [target])

  useEffect(() => {
    const words = speech.current

    clearTimeout(words.guide)

    if (!guideSay || (found && words.foundFor === target)) return

    words.guide = setTimeout(() => {
      words.guideAt = Date.now()

      if (found) words.foundFor = target

      setSpoken(guideSay)
    }, found ? 0 : Math.max(0, words.guideAt + GUIDE_EVERY - Date.now()))
  }, [guideSay, found, target])

  function findIt(item) {
    setTarget(item)
    setLineUp(null)
    setPanel(null)
    setSelected(null)
    setDome(current => addRecent(current, item.id))
  }

  function openInView() {
    const { hits, width, height } = seen.current

    setInView({ groups: inViewGroups(hits, camera(shown, width, height)), subtitle: `Pointing ${wideCompass(shown.az)}, ${fists(shown.alt)}` })
    show('inview')
  }



  // LINE IT UP

  function startLineUp() {
    if (!following) return

    setPanel(null)
    setTarget(null)
    setLineUp({ step: 'tap' })
  }

  function linedUp() {
    const raw = aim.rawNow()

    if (raw) {
      const spot = altAzOf(spotOf(currentItem(lineUp.item, sky)))

      setOffset(current => current + shortWay(raw.az, spot.az))
      setLined(true)
    }

    setLineUp(null)
  }

  function undoLineUp() {
    setOffset(0)
    setLined(false)
  }

  const lineUpSay = following ? lineUpWords(lineUp) : ''

  useEffect(() => {
    if (lineUpSay) setSpoken(lineUpSay)
  }, [lineUpSay])

  useEffect(() => {
    if (!following || !lineUp || panel) return undefined

    const escape = event => {
      if (event.key === 'Escape') setLineUp(null)
    }

    addEventListener('keydown', escape)

    return () => removeEventListener('keydown', escape)
  }, [following, lineUp, panel])

  return (
    <main className={`dome-page${starting ? ' dome-dim' : ''}${following ? ' dome-following' : ''}`}>
      <title>{`${phone ? 'Phone sky view' : 'Star dome'} | Starling`}</title>



      {/* DOME */}

      <DomeCanvas
        view={shown}
        onView={handView}
        sky={sky}
        prepared={prepared}
        layers={layers}
        selected={item}
        gear={following ? null : setup}
        onPick={pickOnDome}
        onHits={following ? holdOn : undefined}
        pickCenter={following ? () => heroNow.current.item : undefined}
        label={following ? `Sky view pointing ${wideCompass(shown.az)}, ${fists(shown.alt)}. Open In view now to read what’s there.` : `Sky dome facing ${wideCompass(view.az)} at ${shownClock}. Use the What’s up list to read what’s visible.`}
        latitude={place.latitude}
        morning={time > night.midnight}
      />

      <p className="visually-hidden" aria-live="polite">{spoken}</p>



      {/* FOLLOWING */}

      {following && <FollowOverlay hero={heroLine} target={targetLine} found={found} guide={guide} arrow={arrow} lineUp={lineUp} onHero={() => pick(heroItem)} onStopFinding={() => setTarget(null)} onLinedUp={linedUp} onStopLineUp={() => setLineUp(null)} />}
      {starting && <FollowStart place={place} isSample={isSample} onPlace={openPicker} onStart={askToFollow} onDrag={() => setMotion('refused')} />}



      {/* CONTROLS */}

      <DomeControls
        layout={starting ? 'start' : following ? 'following' : 'full'}
        view={shown}
        time={shownClock}
        timeLine={dayLine}
        narrow={narrow}
        gear={following ? null : setup}
        canFollow={canFollowHere && (phone || FOLLOW_IN_DOME)}
        following={following}
        badge={{ shaky: aim.shaky }}
        onFind={() => show('find')}
        onLayers={() => show('layers')}
        onList={() => following ? openInView() : show('up')}
        onTurn={az => glideTo({ az, alt: viewNow.current.alt })}
        onTime={() => show('ruler')}
        onGear={() => show('gear')}
        onFollow={toggleFollow}
        onBadge={() => show('compass')}
      >
        {!starting && !following && when.daytime && <p className="dome-pill dome-note">{sunNeverSets(night) ? 'The Sun doesn’t set here tonight' : `It’s daytime, so here’s tonight at ${shownClock}`}</p>}
        {daylight && <p className="dome-pill dome-note">It’s daytime. Here’s where everything is behind the sunlight.</p>}
        {following && !plate && lined && <p className="dome-pill dome-note">Lined up ✓ <button className="follow-link" type="button" onClick={undoLineUp}>Undo</button></p>}
        {saidNo && !following && <p className="dome-pill dome-note dome-wrap">No problem! You can drag to look around. To use your phone’s motion later, <button className="follow-link" type="button" onClick={() => show('compass')}>see how</button>.</p>}
        {phoneNote && <PhoneNote />}
      </DomeControls>



      {/* PANELS */}

      <NightRuler open={panel === 'ruler'} time={time.getTime()} onTime={rulerTime} range={span} marks={marks} timeZone={place.timeZone} dayLine={dayLine} onDate={pickDate} onPlay={play} playing={playing} onNow={goNow} onClose={close} />
      {panel === 'find' && <FindPanel open entries={entries} recents={savedEntries(dome.recents, entries, prepared)} favorites={savedEntries(dome.favorites, entries, prepared)} search={searchSky} onPick={following ? findIt : pickAndCenter} onClose={close} />}
      <WhatsUpList open={panel === 'up'} rows={rows} time={time} timeZone={place.timeZone} onPick={following ? findIt : pickAndCenter} onClose={close} />
      <InViewList open={following && panel === 'inview'} groups={inView?.groups ?? []} subtitle={inView?.subtitle ?? ''} onPick={findIt} onClose={close} />
      <CompassSheet open={panel === 'compass'} following={following} light={light} onLineUp={startLineUp} onFollow={toggleFollow} onLight={setLight} onClose={close} />
      {panel === 'layers' && <LayersSheet layers={layers} onLayers={setLayers} gearOn={Boolean(setup)} onGear={() => show('gear')} light={light} onLight={setLight} onClose={close} />}
      {panel === 'gear' && <GearPicker setups={setups} chosenId={dome.gearId} onChoose={id => setDome(current => ({ ...current, gearId: id }))} onAddTelescope={addTelescope} onClose={close} />}
      {facts && <ObjectCard facts={facts} saved={dome.favorites.includes(item.id)} onSave={() => setDome(current => toggleFavorite(current, item.id))} onCenter={() => following ? findIt(item) : center(item)} onClose={closeCard} moonAngle={sky.moon.angle} centerLabel={following ? 'Find it' : 'Center it'} />}
    </main>
  )
}

export default StarDome
