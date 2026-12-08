import { useEffect, useMemo, useRef, useState } from 'react'
import { usePlace } from '../place/usePlace.js'
import { useNow } from '../sky/useNow.js'
import { nightStart } from '../sky/night.js'
import { moonAt, nightName, phaseName, riseAndSet } from '../sky/moonFacts.js'
import { chosenIndex, notchesFor, rulerNights, sameTimeIndex, tonightIndex } from '../sky/moonNights.js'
import { FEATURES, GROUPS } from '../sky/moonFeatures.js'
import { dot, moonView, spot } from '../sky/moonMap.js'
import { crescentBack, featureState, kindWords, moonFact, moonLine, nextBest, openingIndex, tiltMoment, tonightPicks } from '../sky/moonTonight.js'
import { clock } from '../sky/words.js'
import MoonRuler from '../components/moon/MoonRuler.jsx'
import GearGlyph from '../components/sky-icons/GearGlyph.jsx'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import { PhaseMoon } from '../components/ui/icons.jsx'
import MoonCanvas from '../components/moon-map/MoonCanvas.jsx'
import MoonLabels from '../components/moon-map/MoonLabels.jsx'
import FeatureCard from '../components/moon-map/FeatureCard.jsx'
import useMoonMaps from '../components/moon-map/useMoonMaps.js'
import '../components/moon/MoonPanel.css'
import '../components/moon-map/MoonMap.css'



// SETTINGS

const ZOOMS = [1, 1.5, 2]
const PAN_STEP = 0.12
const TAP = 6
const WIDE = '(min-width: 900px)'
const BACK = 'M20 15 H10 M14.5 10.5 L10 15 L14.5 19.5'
const AHEAD = 'M10 15 H20 M15.5 10.5 L20 15 L15.5 19.5'



// HELPERS

function motionOff() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('still')
}

function clampPan(pan, zoom) {
  const room = 1 - 1 / zoom

  return { x: Math.max(-room, Math.min(room, pan.x)), y: Math.max(-room, Math.min(room, pan.y)) }
}

function zoomIn(zoom) {
  return ZOOMS.find(z => z > zoom) ?? 2
}

function zoomOut(zoom) {
  return [...ZOOMS].reverse().find(z => z < zoom) ?? 1
}

function useWidth(ref) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))

    watcher.observe(ref.current)

    return () => watcher.disconnect()
  }, [ref])

  return width
}



// ARROWS

function HomeArrow({ path, shown, onClick }) {
  return (
    <button type="button" className={`moon-home${shown ? '' : ' away'}`} aria-label="Back to tonight" tabIndex={shown ? 0 : -1} onClick={onClick}>
      <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">
        <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}



// MOON MAP

function MoonMap() {
  const { place } = usePlace()
  const now = useNow()
  const maps = useMoonMaps()
  const stage = useRef(null)
  const ruler = useRef(null)
  const page = useRef(null)
  const main = useRef(null)
  const stageBox = useRef(null)
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const opener = useRef(null)
  const size = useWidth(stage)
  const tonightNoon = nightStart(place, now).getTime()

  const sky = useMemo(() => {
    const nights = rulerNights(place, new Date(tonightNoon))
    const tonight = tonightIndex(nights, place, new Date(tonightNoon))
    const notches = notchesFor(nights, place.timeZone)

    return { nights, tonight, notches }
  }, [place, tonightNoon])

  const opening = useMemo(() => openingIndex(sky.notches, sky.tonight, place, now), [sky, place, now])

  const placeKey = `${place.latitude},${place.longitude}`
  const [move, setMove] = useState({ time: null, glide: false, place: placeKey })
  const [lightAll, setLightAll] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [selected, setSelected] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [quick, setQuick] = useState(false)
  const moved = useRef(false)

  if (move.place !== placeKey) setMove({ time: null, glide: false, place: placeKey })

  const index = chosenIndex(sky.notches, opening, move.time)
  const notch = sky.notches[index]
  const night = sky.nights[notch.night]
  const when = notch.night === sky.tonight ? 'tonight' : notch.night > sky.tonight ? 'later' : 'earlier'
  const nightWord = when === 'tonight' ? 'tonight' : 'that night'
  const tilt = useMemo(() => tiltMoment(sky.notches, index, place), [sky, index, place])
  const view = useMemo(() => moonView(notch.time, tilt, place), [notch, tilt, place])
  const states = useMemo(() => Object.fromEntries(FEATURES.map(feature => [feature.id, featureState(feature, view, when)])), [view, when])
  const moon = moonAt(notch.time)
  const lit = Math.round(moon.lit * 100)
  const picks = tonightPicks(states, lit)
  const phase = phaseName(moon.angle)
  const title = nightName(night.noon, place.timeZone)
  const shortTitle = new Intl.DateTimeFormat('en-US', { timeZone: place.timeZone, weekday: 'short', month: 'short', day: 'numeric' }).format(night.noon)
  const back = useMemo(() => (lit < 3 ? crescentBack(sky.nights, notch.night, sky.tonight, place) : null), [lit, sky, notch.night, place])
  const line = moonLine(lit, states, when, back)
  const times = useMemo(() => riseAndSet(place, night.noon), [place, night])
  const chosen = FEATURES.find(feature => feature.id === selected)
  const sideLit = dot(view.sun, view.right) > 0 ? 'right' : 'left'



  // NIGHTS

  const moveTo = (choose, glide) => setMove(current => {
    const target = choose(chosenIndex(sky.notches, opening, current.time))

    return { ...current, time: sky.notches[target].time, glide }
  })

  const step = direction => moveTo(from => Math.max(0, Math.min(sky.notches.length - 1, from + direction)), true)

  const stepNight = direction => moveTo(from => {
    const target = Math.max(0, Math.min(sky.nights.length - 1, sky.notches[from].night + direction))

    return sameTimeIndex(sky.notches, sky.nights, from, target)
  }, true)

  const goHome = () => setMove(current => ({ ...current, time: null, glide: false }))

  function homeFromArrow() {
    goHome()
    ruler.current.focus()
  }



  // FEATURES

  function zoomTo(next) {
    setZoom(next)
    setPan(current => clampPan(current, next))
  }

  function showMoon() {
    const target = (matchMedia(WIDE).matches ? main : stageBox).current.getBoundingClientRect()
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 92

    if (target.top >= header && target.bottom <= innerHeight) return

    window.scrollTo({ top: target.top + scrollY - header - 12, behavior: motionOff() ? 'instant' : 'smooth' })
  }

  function pick(id, source) {
    opener.current = source
    setSelected(id)
    showMoon()

    if (zoom > 1) {
      const point = spot(FEATURES.find(feature => feature.id === id))

      setPan(clampPan({ x: dot(point, view.right), y: dot(point, view.up) }, zoom))
    }
  }

  function pickFromAll(id) {
    pick(id, 'all')
  }

  function closeCard() {
    const id = selected
    const source = opener.current

    setSelected(null)
    requestAnimationFrame(() => {
      const target = source === 'all' ? `.moon-map-group [data-feature="${id}"]` : source === 'dot' ? `.moon-map-label[data-feature="${id}"]` : `.moon-map-picks [data-feature="${id}"]`

      page.current.querySelector(target)?.focus({ preventScroll: true })
    })
  }



  // GESTURES

  const zoomNow = useRef(zoom)

  useEffect(() => {
    zoomNow.current = zoom
  }, [zoom])

  useEffect(() => {
    const element = stage.current
    let settle = null

    function wheel(event) {
      if (!event.ctrlKey) return

      event.preventDefault()

      const next = Math.max(1, Math.min(2, zoomNow.current - event.deltaY * 0.01))

      setQuick(true)
      setZoom(next)
      setPan(p => clampPan(p, next))
      clearTimeout(settle)
      settle = setTimeout(() => setQuick(false), 150)
    }

    element.addEventListener('wheel', wheel, { passive: false })

    return () => {
      element.removeEventListener('wheel', wheel)
      clearTimeout(settle)
    }
  }, [])

  function pointerDown(event) {
    if (pointers.current.size === 0) moved.current = false

    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]

      gesture.current = { kind: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), zoom }
      event.currentTarget.setPointerCapture(event.pointerId)
    } else if (zoom > 1) {
      gesture.current = { kind: 'press', x: event.clientX, y: event.clientY, pan }
    }
  }

  function pointerMove(event) {
    if (!pointers.current.has(event.pointerId)) return

    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    const current = gesture.current

    if (current?.kind === 'press' && Math.hypot(event.clientX - current.x, event.clientY - current.y) > TAP) {
      current.kind = 'drag'
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    if (current?.kind === 'pinch' && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]

      moved.current = true
      setQuick(true)
      zoomTo(Math.max(1, Math.min(2, current.zoom * Math.hypot(a.x - b.x, a.y - b.y) / current.distance)))
    }

    if (current?.kind === 'drag') {
      const units = size / 2 / zoom

      moved.current = true
      setQuick(true)
      setPan(clampPan({ x: current.pan.x - (event.clientX - current.x) / units, y: current.pan.y + (event.clientY - current.y) / units }, zoom))
    }
  }

  function pointerUp(event) {
    pointers.current.delete(event.pointerId)
    gesture.current = null
    setQuick(false)
  }

  function clickCapture(event) {
    if (!moved.current) return

    moved.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  function keyDown(event) {
    const moves = { ArrowLeft: [-PAN_STEP, 0], ArrowRight: [PAN_STEP, 0], ArrowUp: [0, PAN_STEP], ArrowDown: [0, -PAN_STEP] }

    if (event.target !== event.currentTarget) return
    if (event.key === '+' || event.key === '=') zoomTo(zoomIn(zoom))
    else if (event.key === '-') zoomTo(zoomOut(zoom))
    else if (moves[event.key] && zoom > 1) setPan(current => clampPan({ x: current.x + moves[event.key][0], y: current.y + moves[event.key][1] }, zoom))
    else return

    event.preventDefault()
  }

  return (
    <main className="moon-map-page">
      <title>Moon map | Starling</title>

      <svg className="moon-map-filters" aria-hidden="true">
        <filter id="moon-map-red" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.13 0.25 0.05 0 0  0.09 0.18 0.03 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      <div className="inner" ref={page}>
        <ToolTitle>Moon map</ToolTitle>
        <dl className="moon-map-facts">
          <div><dt className="visually-hidden">Phase</dt><dd>{phase}</dd></div>
          <div><dt>Lit</dt><dd>{lit}%</dd></div>
          <div><dt>Rises</dt><dd>{times.rise ? clock(times.rise, place.timeZone) : '—'}</dd></div>
          <div><dt>Sets</dt><dd>{times.set ? clock(times.set, place.timeZone) : '—'}</dd></div>
        </dl>
        <p className="moon-map-line" aria-live="polite">{line}</p>



        {/* MOON */}

        <div className="moon-map-main" ref={main}>
          <div className="moon-map-stage-box" ref={stageBox}>
            <div className="moon-map-zoom">
              <button type="button" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => zoomTo(zoomIn(zoom))}>+</button>
              <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => zoomTo(zoomOut(zoom))}>−</button>
            </div>

            <div
              ref={stage}
              className={`moon-map-stage${zoom > 1 ? ' zoomed' : ''}`}
              tabIndex={0}
              role="group"
              aria-label="Moon map. Use plus and minus to zoom, and the arrow keys to move around when zoomed."
              onPointerDown={pointerDown}
              onPointerMove={pointerMove}
              onPointerUp={pointerUp}
              onPointerCancel={pointerUp}
              onClickCapture={clickCapture}
              onKeyDown={keyDown}
            >
              {maps === 'missing' && <p className="moon-map-missing">The Moon picture didn’t load. The list and cards still work.</p>}
              {maps && maps !== 'missing' && (
                <>
                  <MoonCanvas maps={maps} view={view} lightAll={lightAll} zoom={zoom} pan={pan} size={size} quick={quick} label={`Moon, ${phase.toLowerCase()}, ${lit}% lit, lit on the ${sideLit}.`} />
                  <MoonLabels view={view} states={states} picks={picks} selected={selected} showAll={showAll} lightAll={lightAll} zoom={zoom} pan={pan} size={size} onPick={id => pick(id, 'dot')} />
                </>
              )}
            </div>
          </div>



          {/* RULER */}

          <div className="moon-map-ruler-box">
            <div className="moon-title">
              <HomeArrow path={BACK} shown={index > opening} onClick={homeFromArrow} />
              <div>
                <p className="moon-phase">{phase}</p>
                <p className={`moon-night${notch.night === sky.tonight ? ' tonight' : ''}`}>
                  <span className="moon-map-long">{title.replace(/ (\d+)$/, '\u00a0$1')} at{'\u00a0'}{clock(notch.time, place.timeZone)}</span>
                  <span className="moon-map-short">{shortTitle} at{'\u00a0'}{clock(notch.time, place.timeZone)}</span>
                </p>
              </div>
              <HomeArrow path={AHEAD} shown={index < opening} onClick={homeFromArrow} />
            </div>

            <MoonRuler
              ref={ruler}
              notches={sky.notches}
              nights={sky.nights}
              tonightNight={sky.tonight}
              index={index}
              glide={move.glide}
              timeZone={place.timeZone}
              valueText={`${title}, ${clock(notch.time, place.timeZone)}, ${phase}, ${lit}% lit${notch.night === sky.tonight ? ', tonight' : ''}`}
              onMove={(target, glide) => moveTo(() => target, glide)}
              onStep={step}
              onNight={stepNight}
              onHome={goHome}
            />
          </div>



          {/* SIDE */}

          <div className="moon-map-side">
            {chosen ? (
              <FeatureCard feature={chosen} state={states[chosen.id]} next={nextBest(chosen, sky.nights, notch.night, place.timeZone)} country={place.country} backLabel={`Easiest ${nightWord}`} onBack={closeCard} />
            ) : (
              <>
                <h2>Easiest to see {nightWord}</h2>
                {picks.length > 0 ? (
                  <ul className="moon-map-picks">
                    {picks.map(id => {
                      const feature = FEATURES.find(item => item.id === id)

                      return (
                        <li key={id}>
                          <button type="button" data-feature={id} onClick={() => pick(id, 'list')}>
                            <span className="moon-map-well" aria-hidden="true"><GearGlyph gear={feature.gear} /></span>
                            <span>
                              <strong>{feature.name}</strong>
                              <small>{kindWords(feature)} · {states[id].short}</small>
                            </span>
                            <svg className="moon-map-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9.5 6 L15.5 12 L9.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="moon-map-empty">Nothing stands out tonight. Light the whole Moon to explore every feature.</p>
                )}

                <div className="moon-map-fact">
                  <PhaseMoon angle={moon.angle} size={26} south={place.latitude < 0} />
                  <p><strong>Did you know?</strong> {moonFact(now)}</p>
                </div>
              </>
            )}

            <div className="moon-map-switches">
              <button type="button" role="switch" aria-checked={lightAll} onClick={() => setLightAll(on => !on)}><span className="moon-map-knob" aria-hidden="true" />Light the whole Moon</button>
              <button type="button" role="switch" aria-checked={showAll} onClick={() => setShowAll(on => !on)}><span className="moon-map-knob" aria-hidden="true" />Show all names</button>
            </div>
          </div>
        </div>



        {/* EVERY FEATURE */}

        <div className="moon-map-all">
          <h2>Every feature on the map</h2>
          <p className="moon-map-key"><span aria-hidden="true" />At its best {nightWord}</p>
          <div className="moon-map-index">
            {GROUPS.map(group => (
              <div key={group.type} className="moon-map-group" data-group={group.type}>
                <h3>{group.title}</h3>
                <ul>
                  {FEATURES.filter(feature => feature.type === group.type).sort((a, b) => a.name.localeCompare(b.name)).map(feature => (
                    <li key={feature.id}>
                      <button type="button" data-feature={feature.id} aria-pressed={selected === feature.id} data-state={states[feature.id].key} onClick={() => pickFromAll(feature.id)}>
                        {feature.name}
                        {states[feature.id].key === 'best' && <span className="visually-hidden">, at its best {nightWord}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="moon-map-credit">Moon map by NASA’s Scientific Visualization Studio (CGI Moon Kit, from Lunar Reconnaissance Orbiter photos). Names from the IAU Gazetteer of Planetary Nomenclature.</p>
        </div>
      </div>
    </main>
  )
}

export default MoonMap
