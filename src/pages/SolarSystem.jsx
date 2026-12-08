import { useCallback, useEffect, useRef, useState } from 'react'
import { usePlace } from '../place/usePlace.js'
import { SQUEEZE, easeInOut, helio, length } from '../sky/solarSystem.js'
import { MAX_TIME, UNITS, longDate, pickWords } from '../sky/solarWords.js'
import { usePlace } from '../place/usePlace.js'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import SolarModel from '../components/solar-system/SolarModel.jsx'
import ViewControls from '../components/solar-system/ViewControls.jsx'
import TimeControls from '../components/solar-system/TimeControls.jsx'
import PlanetFacts from '../components/solar-system/PlanetFacts.jsx'
import PlanetList from '../components/solar-system/PlanetList.jsx'
import pickAfter from '../components/solar-system/pickAfter.js'
import { FLY_MS, HOME, nextFlight } from '../components/solar-system/flight.js'
import '../components/solar-system/SolarSystem.css'



// MOTION

function useStill() {
  const [still, setStill] = useState(false)

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const check = () => setStill(media.matches || document.documentElement.classList.contains('still'))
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



// SOLAR SYSTEM

function SolarSystem() {
  const { place } = usePlace()
  const still = useStill()
  const { country } = usePlace().place
  const [time, setTime] = useState(() => Date.now())
  const [view, setView] = useState({ turn: 0, tilt: 28, zoom: 1 })
  const [real, setReal] = useState(false)
  const [power, setPower] = useState(SQUEEZE)
  const [pick, setPick] = useState('Earth')
  const [unit, setUnit] = useState('days')
  const [playing, setPlaying] = useState(false)
  const [spoken, setSpoken] = useState('')
  const [fly, setFly] = useState(HOME)
  const touched = useRef(false)
  const powerNow = useRef(SQUEEZE)
  const timeNow = useRef(time)

  powerNow.current = power
  timeNow.current = time


  const moveView = useCallback(change => {
    touched.current = true
    setView(change)
  }, [])

  function choose(name) {
    setPick(name)
    setFly(current => nextFlight(current, name))
    setSpoken(pickWords(name, length(helio(name, time)), country))
  }

  function reset() {
    moveView(() => ({ turn: 0, tilt: 28, zoom: 1 }))
    setFly(current => nextFlight(current, null))
  }

  function changeReal(next) {
    setReal(next)
    setPick(current => pickAfter(current, next))
    setView(v => ({ ...v, zoom: 1 }))
    setFly(current => nextFlight(current, null))
  }


  useEffect(() => {
    if (still || touched.current) return

    let frame
    let begin

    const tick = now => {
      if (touched.current) return
      begin ??= now
      const t = Math.min(1, (now - begin) / 2400)
      setView(v => ({ ...v, turn: 20 * easeInOut(t) }))
      if (t < 1) frame = requestAnimationFrame(tick)
      else touched.current = true
    }

    const wait = setTimeout(() => { frame = requestAnimationFrame(tick) }, 900)

    return () => {
      clearTimeout(wait)
      cancelAnimationFrame(frame)
    }
  }, [still])

  useEffect(() => {
    const target = real ? 1 : SQUEEZE
    const from = powerNow.current
    if (from === target) return

    if (still) {
      setPower(target)
      return
    }

    const begin = performance.now()
    let frame

    const tick = now => {
      const t = Math.min(1, (now - begin) / 1500)
      setPower(from + (target - from) * easeInOut(t))
      if (t < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [real, still])

  useEffect(() => {
    if (fly.k >= 1) return

    if (still) {
      setFly(current => ({ ...current, k: 1 }))
      return
    }

    const begin = performance.now()
    let frame

    const tick = now => {
      const k = Math.min(1, (now - begin) / FLY_MS)
      setFly(current => ({ ...current, k }))
      if (k < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [fly.trip, still])

  useEffect(() => {
    if (!playing) return

    if (still) {
      setPlaying(false)
      return
    }

    let last = performance.now()
    let frame

    const tick = now => {
      const next = Math.min(MAX_TIME, timeNow.current + UNITS[unit].play * UNITS[unit].ms * ((now - last) / 1000))
      last = now
      setTime(next)
      if (next >= MAX_TIME) setPlaying(false)
      else frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [playing, unit, still])


  const label = `Model of the solar system on ${longDate(time, place.timeZone)}. ${real ? 'Real distances.' : 'Distances squeezed to fit.'}${fly.to ? ` Zoomed in on ${fly.to}.` : ''} Arrow keys turn and tilt it, plus and minus zoom.`

  return (
    <main className="solar-page">
      <title>Solar system view | Starling</title>

      <div className="inner">
        <ToolTitle>Solar system view</ToolTitle>
        <p className="intro">Here’s where the planets are around the Sun today. Give it a spin!</p>

        <div className="layout">
          <div className="stage">
            <div className="model-wrap">
              <SolarModel time={time} view={view} onView={moveView} power={power} real={real} pick={pick} onPick={choose} label={label} fly={fly}>
                <p className="note">Planets drawn much bigger than real.{real ? ' Distances true to scale.' : ' Distances squeezed to fit.'}</p>
              </SolarModel>

              <ViewControls onView={moveView} onReset={reset} real={real} onReal={changeReal} />
            </div>

            <TimeControls time={time} onTime={setTime} unit={unit} onUnit={setUnit} playing={playing} onPlaying={setPlaying} still={still} announce={setSpoken} timeZone={place.timeZone} />
          </div>

          <PlanetFacts name={pick} time={time} country={country} />
        </div>

        <PlanetList time={time} real={real} pick={pick} country={country} onPick={choose} />

        <p className="visually-hidden" aria-live="polite">{spoken}</p>
      </div>
    </main>
  )
}

export default SolarSystem
