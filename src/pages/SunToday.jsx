import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { usePlace } from '../place/usePlace.js'
import { useNow } from '../sky/useNow.js'
import { DISK, GLASSES_AREA, VIEWS, auroraWords, flareKind, flareRows, groupsFor, lateWords, moodWords, shortTurning, sunFact, sunSummary, widthWords } from '../sky/sun.js'
import { archiveUrl, latestUrl } from '../sky/sunData.js'
import { sunRuler } from '../sky/sunRuler.js'
import { clock } from '../sky/words.js'
import { TOOLS } from '../components/tools/toolList.js'
import MoonRuler from '../components/moon/MoonRuler.jsx'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import SunPicture from '../components/sun/SunPicture.jsx'
import SunMarkers from '../components/sun/SunMarkers.jsx'
import GroupCard from '../components/sun/GroupCard.jsx'
import useSunData from '../components/sun/useSunData.js'
import { AuroraGlyph, FlareGlyph, GlassesGlyph, PinholeGlyph, SolarScopeGlyph, SpotGlyph, SunGlyph } from '../components/sun/sunGlyphs.jsx'
import GearGlyph from '../components/sky-icons/GearGlyph.jsx'
import '../components/moon/MoonPanel.css'
import '../components/sun/SunToday.css'



// SETTINGS

const ZOOMS = [1, 1.5, 2]
const PAN_STEP = 0.06
const TAP = 6
const REFRESH = 15 * 60 * 1000
const AHEAD = 'M10 15 H20 M15.5 10.5 L20 15 L15.5 19.5'



// HELPERS

function clampPan(pan, zoom) {
  const room = (1 - 1 / zoom) / 2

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
    const watcher = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.target.offsetWidth)))

    watcher.observe(ref.current)

    return () => watcher.disconnect()
  }, [ref])

  return width
}

function dayWords(date, timeZone, options) {
  return new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(date)
}

function pictureFor(view, time, newest, now, zoom) {
  const size = zoom > 1 ? 2048 : 1024

  if (view.kept) return { src: archiveUrl(view.code, time, size), shownView: view }
  if (newest) return { src: latestUrl(view.code, now, size), shownView: view }

  return { src: archiveUrl(VIEWS[0].code, time, size), shownView: VIEWS[0] }
}



// ARROW

function HomeArrow({ shown, onClick }) {
  return (
    <button type="button" className={`moon-home${shown ? '' : ' away'}`} aria-label="Back to the newest picture" tabIndex={shown ? 0 : -1} onClick={onClick}>
      <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">
        <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d={AHEAD} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}



// SUN TODAY

function SunTodayView({ data, now, place }) {
  const stage = useRef(null)
  const stageBox = useRef(null)
  const ruler = useRef(null)
  const page = useRef(null)
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const opener = useRef(null)
  const moved = useRef(false)
  const timeZone = place.timeZone
  const size = useWidth(stage)
  const boxWidth = useWidth(stageBox)

  const sky = useMemo(() => sunRuler(data.newest, timeZone), [data.newest, timeZone])
  const [move, setMove] = useState({ time: null, glide: false })
  const [viewId, setViewId] = useState('sunspots')
  const [selected, setSelected] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [pictureStatus, setPictureStatus] = useState('loading')

  const found = move.time === null ? -1 : sky.notches.findIndex(notch => notch.time.getTime() === move.time)
  const index = found === -1 ? sky.home : found
  const notch = sky.notches[index]
  const newest = index === sky.home
  const view = VIEWS.find(item => item.id === viewId)
  const { src, shownView } = pictureFor(view, notch.time, newest, now, zoom)
  const groups = useMemo(() => groupsFor(data.days, notch.time), [data.days, notch])
  const todayGroups = useMemo(() => groupsFor(data.days, data.newest), [data.days, data.newest])
  const chosen = groups.find(group => group.region === selected)

  if (selected !== null && !chosen) setSelected(null)

  const weekday = dayWords(notch.time, timeZone, { weekday: 'long' })
  const timeLine = `${dayWords(notch.time, timeZone, { weekday: 'long', month: 'short', day: 'numeric' })} at ${clock(notch.time, timeZone)}`
  const listTitle = newest ? 'Sunspots today' : `Sunspots on ${weekday}`
  const aurora = auroraWords({ storm: data.storm, stormFailed: data.failed.storm, flares: data.flares, now })
  const auroraReady = TOOLS.find(tool => tool.id === 'aurora')?.ready
  const glassesGroup = todayGroups.find(group => group.area >= GLASSES_AREA)
  const label = `NASA picture of the Sun, ${shownView.label.toLowerCase()} view, ${timeLine}, with ${groups.length} sunspot group${groups.length === 1 ? '' : 's'} marked.`

  const note = pictureStatus === 'stale'
    ? 'NASA has no picture for this moment, so an earlier one stays up.'
    : newest && !view.kept
    ? 'NASA’s newest picture, taken within about the last hour.'
    : !newest && !view.kept
      ? `NASA only keeps its newest ${view.label} picture handy. Here are the sunspots then.`
      : !data.pictureFound && newest
        ? 'NASA’s newest pictures are running late.'
        : newest
          ? lateWords(data.newest, now, timeZone)
          : null



  // DAYS

  const moveTo = (target, glide) => {
    const clamped = Math.max(0, Math.min(sky.home, target))

    setMove({ time: clamped === sky.home ? null : sky.notches[clamped].time.getTime(), glide })
  }

  function homeFromArrow() {
    moveTo(sky.home, false)
    ruler.current.focus()
  }



  // GROUPS

  function pick(region, source) {
    opener.current = source
    setSelected(region)
  }

  function closeCard() {
    const region = selected
    const source = opener.current

    setSelected(null)
    requestAnimationFrame(() => {
      const target = source === 'marker' ? `.sun-today-marker[data-region="${region}"]` : `.sun-today-groups [data-region="${region}"]`

      page.current?.querySelector(target)?.focus()
    })
  }



  // ZOOM

  function zoomTo(next) {
    setZoom(next)
    setPan(current => clampPan(current, next))
  }

  const zoomNow = useRef(zoom)

  useEffect(() => {
    zoomNow.current = zoom
  }, [zoom])

  useEffect(() => {
    const element = stage.current

    function wheel(event) {
      if (!event.ctrlKey) return

      event.preventDefault()

      const next = Math.max(1, Math.min(2, zoomNow.current - event.deltaY * 0.01))

      setZoom(next)
      setPan(current => clampPan(current, next))
    }

    element.addEventListener('wheel', wheel, { passive: false })

    return () => element.removeEventListener('wheel', wheel)
  }, [])



  // GESTURES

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
      zoomTo(Math.max(1, Math.min(2, current.zoom * Math.hypot(a.x - b.x, a.y - b.y) / current.distance)))
    }

    if (current?.kind === 'drag') {
      const width = stage.current.clientWidth * zoom

      moved.current = true
      setPan(clampPan({ x: current.pan.x + (event.clientX - current.x) / width, y: current.pan.y + (event.clientY - current.y) / width }, zoom))
    }
  }

  function pointerUp(event) {
    pointers.current.delete(event.pointerId)
    gesture.current = null
  }

  function clickCapture(event) {
    if (!moved.current) return

    moved.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  function keyDown(event) {
    const moves = { ArrowLeft: [PAN_STEP, 0], ArrowRight: [-PAN_STEP, 0], ArrowUp: [0, PAN_STEP], ArrowDown: [0, -PAN_STEP] }

    if (event.target !== event.currentTarget) return
    if (event.key === '+' || event.key === '=') zoomTo(zoomIn(zoom))
    else if (event.key === '-') zoomTo(zoomOut(zoom))
    else if (moves[event.key] && zoom > 1) setPan(current => clampPan({ x: current.x + moves[event.key][0], y: current.y + moves[event.key][1] }, zoom))
    else return

    event.preventDefault()
  }

  return (
    <div className="inner" ref={page}>
      <ToolTitle>The Sun today</ToolTitle>
      <dl className="sun-today-facts">
        {!data.failed.flares && <div><dt className="visually-hidden">Today</dt><dd>{moodWords(data.flares, now)}</dd></div>}
        {data.chances && (
          <>
            <div><dt>Small flare</dt><dd>{data.chances.c}%</dd></div>
            <div><dt>Medium</dt><dd>{data.chances.m}%</dd></div>
            <div><dt>Big</dt><dd>{data.chances.x}%</dd></div>
          </>
        )}
      </dl>
      <p className="sun-today-line">{data.failed.regions ? 'NOAA’s sunspot list didn’t load, so the spots aren’t marked right now.' : sunSummary(todayGroups, data.flares, now, { flaresFailed: data.failed.flares, mood: false })}</p>



      {/* PICTURE */}

      <div className="sun-today-main">
        <div className="sun-today-stage-box" ref={stageBox}>
          <div
            ref={stage}
            className={`sun-today-stage${zoom > 1 ? ' zoomed' : ''}`}
            tabIndex={0}
            role="group"
            aria-label="Sun picture. Use plus and minus to zoom, and the arrow keys to move around when zoomed."
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerCancel={pointerUp}
            onClickCapture={clickCapture}
            onKeyDown={keyDown}
          >
            <div className="sun-today-layer" style={{ transform: `scale(${zoom}) translate(${pan.x * 100}%, ${pan.y * 100}%)` }}>
              <SunPicture src={src} ratio={shownView.ratio} kept={shownView.kept} label={label} onStatus={setPictureStatus} />
              {(pictureStatus === 'ok' || pictureStatus === 'loading') && <SunMarkers groups={groups} selected={selected} zoom={zoom} size={size} spare={Math.max(0, (boxWidth - size) / 2)} onPick={pick} />}
            </div>
          </div>

          {zoom === 1 && pictureStatus !== 'none' && (
            <div className="sun-today-earth">
              <i aria-hidden="true" style={{ width: `max(3px, ${(size * DISK * 2) / 109}px)` }} />
              <span>Earth, to scale</span>
            </div>
          )}

          <div className="sun-today-zoom">
            <button type="button" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => zoomTo(zoomIn(zoom))}>+</button>
            <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => zoomTo(zoomOut(zoom))}>−</button>
          </div>
        </div>



        {/* RULER */}

        <div className="sun-today-ruler-box">
          <div className="moon-title">
            <span />
            <div>
              <p className="moon-phase">{shownView.label}</p>
              <p className={`moon-night${newest ? ' tonight' : ''}`} aria-live="polite">{timeLine}</p>
            </div>
            <HomeArrow shown={!newest} onClick={homeFromArrow} />
          </div>

          <MoonRuler
            ref={ruler}
            notches={sky.notches}
            nights={sky.days}
            tonightNight={sky.today}
            index={index}
            glide={move.glide}
            timeZone={timeZone}
            valueText={timeLine}
            label="Choose a day and time"
            nowWord="Today"
            onMove={(target, glide) => moveTo(target, glide)}
            onStep={direction => moveTo(index + direction, true)}
            onNight={direction => moveTo(index + direction * 24, true)}
            onHome={() => moveTo(sky.home, false)}
          />
        </div>



        {/* SIDE */}

        <div className="sun-today-side">
          {chosen ? (
            <GroupCard group={chosen} today={newest} backLabel={listTitle} onBack={closeCard} />
          ) : (
            <>
              <h2>{listTitle}</h2>
              {data.failed.regions ? (
                <p className="sun-today-empty">Couldn’t get NOAA’s sunspot list right now. Try again in a few minutes.</p>
              ) : groups.length > 0 ? (
                <ul className="sun-today-groups">
                  {groups.map(group => (
                    <li key={group.region}>
                      <button type="button" data-region={group.region} onClick={() => pick(group.region, 'list')}>
                        <span className="sun-today-well" aria-hidden="true"><SpotGlyph /></span>
                        <span>
                          <strong>Group {group.region}</strong>
                          <small>{widthWords(group)} · {shortTurning(group)}</small>
                        </span>
                        <svg className="sun-today-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9.5 6 L15.5 12 L9.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="sun-today-empty">{newest ? 'No sunspots on the side facing us. Try the Glowing loops view. It’s never empty!' : 'No sunspots on the side facing us then.'}</p>
              )}

              <div className="sun-today-fact">
                <SunGlyph />
                <p><strong>Did you know?</strong> {sunFact(now)}</p>
              </div>
            </>
          )}

          <div className="sun-today-views">
            <ul aria-label="Choose a view of the Sun">
              {VIEWS.map(item => (
                <li key={item.id}>
                  <button type="button" aria-pressed={item.id === viewId} data-view={item.id} onClick={() => setViewId(item.id)}><span aria-hidden="true" />{item.label}</button>
                </li>
              ))}
            </ul>
            <p className="sun-today-seeing">{shownView.line}{note && <> {note}</>}</p>
          </div>
        </div>
      </div>



      {/* FLARES */}

      <section className="sun-today-section sun-today-flares-section">
        <h2>Flares this week</h2>
        <p>Flares are graded by letter, and each letter is 10 times stronger than the last. C is small. M is medium and can briefly disturb radio near the poles. X is big.</p>
        <p className="sun-today-aurora">
          <AuroraGlyph />
          <span><strong>Aurora?</strong> {aurora.text}{auroraReady && <> <Link to="/tools/aurora">Aurora tool</Link></>}</span>
        </p>
        {data.failed.flares ? (
          <p className="sun-today-panel">Couldn’t get NOAA’s flare list right now. Try again in a few minutes.</p>
        ) : data.flares.length > 0 ? (
          <ul className="sun-today-flares sun-today-panel">
            {flareRows(data.flares, timeZone).map(row => (
              <li key={`${row.day}-${row.size}-${row.count}`}>
                <span className="sun-today-well" aria-hidden="true"><FlareGlyph size={row.size} scale={28} /></span>
                {row.count > 1
                  ? <span><strong>{row.count} small flares</strong> <small>· up to {row.size}</small></span>
                  : <span><strong>{flareKind(row.size)} flare</strong> <small>· {row.size}</small></span>}
                <small>{dayWords(new Date(row.latest), timeZone, { weekday: 'short', month: 'short', day: 'numeric' })}{row.time && ` · ${clock(new Date(row.time), timeZone)}`}</small>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sun-today-panel">No flares bigger than tiny this week. The Sun’s resting!</p>
        )}
      </section>



      {/* SAFELY */}

      <section className="sun-today-section" id="safely">
        <h2>See it yourself, safely</h2>
        <div className="sun-today-strip">
          <GearGlyph gear={1} />
          <p>Never look at the Sun directly, or through binoculars, a telescope or a camera, without a proper solar filter. It can blind you in seconds, and it doesn’t hurt while it happens.</p>
        </div>

        <div className="sun-today-ways">
          <div className="sun-today-way">
            <span className="sun-today-well" aria-hidden="true"><GlassesGlyph /></span>
            <h3>Eclipse glasses</h3>
            <p>Only ones made to the ISO 12312-2 standard. Sunglasses aren’t safe, even very dark ones.</p>
            <p className="sun-today-now">{data.failed.regions ? 'Today: NOAA’s sunspot list didn’t load.' : todayGroups.length === 0 ? 'Today: there are no sunspots to see.' : glassesGroup ? `Today: group ${glassesGroup.region} is big enough to spot this way!` : 'Spots too small to see this way.'}</p>
          </div>
          <div className="sun-today-way">
            <span className="sun-today-well" aria-hidden="true"><PinholeGlyph /></span>
            <h3>Pinhole or projection</h3>
            <p>Let sunlight through a pinhole, or through binoculars, onto white card. Look at the card, never through the binoculars.</p>
          </div>
          <div className="sun-today-way">
            <span className="sun-today-well" aria-hidden="true"><SolarScopeGlyph /></span>
            <h3>A telescope with a solar filter</h3>
            <p>The filter must cover the front of the telescope. Never use the small filters that screw into the eyepiece. They can crack.</p>
          </div>
        </div>
      </section>

      <p className="sun-today-credit">Pictures courtesy of NASA/SDO and the AIA, EVE, and HMI science teams. Sunspot and flare data from NOAA’s Space Weather Prediction Center.</p>
    </div>
  )
}



// PAGE

function SunToday() {
  const { place } = usePlace()
  const now = useNow(REFRESH)
  const data = useSunData(now, place.timeZone)

  return (
    <main className="sun-today-page">
      <title>The Sun today | Starling</title>

      <svg className="sun-today-filters" aria-hidden="true">
        <filter id="sun-today-red" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.13 0.25 0.05 0 0  0.09 0.18 0.03 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      {data ? (
        <SunTodayView data={data} now={now} place={place} />
      ) : (
        <div className="inner">
          <ToolTitle>The Sun today</ToolTitle>
          <p className="sun-today-line">Getting today’s Sun from NASA and NOAA…</p>
        </div>
      )}
    </main>
  )
}

export default SunToday
