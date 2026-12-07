import { useEffect, useState } from 'react'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { useNow } from '../sky/useNow.js'
import { dayName } from '../sky/words.js'
import { quietLine } from '../sky/passes/passWords.js'
import { isUrgent, usePasses } from '../sky/passes/usePasses.js'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import Card from '../components/ui/Card.jsx'
import NextPass from '../components/passes/NextPass.jsx'
import PassEmpty from '../components/passes/PassEmpty.jsx'
import PassWeek from '../components/passes/PassWeek.jsx'
import { HowToSpot, MeetStations } from '../components/passes/PassSideCards.jsx'
import { motionAllowed } from '../components/passes/useMotion.js'
import '../components/passes/Passes.css'



// FAR NORTH

function tooFar(place) {
  return Math.abs(place.latitude) > 64
}



// HERO

function Hero({ status, passes, shown, next, now, place, advanced, onRetry, onBack, onStep }) {
  if (status === 'loading') {
    return (
      <Card labelledBy="next-pass" className="next-pass empty">
        <div className="next-head">
          <p className="next-kicker">Next pass</p>
          <h2 id="next-pass">Finding the next pass…</h2>
        </div>
      </Card>
    )
  }

  if (status === 'failed') return <PassEmpty kind="failed" place={place} onRetry={onRetry} />
  if (!passes.length) return <PassEmpty kind={tooFar(place) ? 'never' : 'daylight'} place={place} quiet={quietLine(place.latitude, place.name)} onRetry={onRetry} />

  return <NextPass pass={shown} passes={passes} now={now} timeZone={place.timeZone} country={place.country} advanced={advanced} picked={shown.id !== next.id} onBack={onBack} onStep={onStep} />
}



// PAGE

export function PassesView({ place, isSample, now, status, passes, advanced, onRetry }) {
  const [pickedId, setPickedId] = useState(null)
  const next = passes[0]
  const shown = passes.find(pass => pass.id === pickedId) ?? next
  const where = place.region ? `${place.name}, ${place.region}` : place.name
  const ready = status === 'ready' || status === 'stale'

  useEffect(() => {
    if (!pickedId) return

    function escape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return

      setPickedId(null)
    }

    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [pickedId])

  function choose(id) {
    setPickedId(id === next.id ? null : id)
  }

  function step(by) {
    choose(passes[passes.indexOf(shown) + by].id)
  }

  function pickRow(id) {
    choose(id)

    const card = document.getElementById('next-pass')?.closest('section')

    if (card && card.getBoundingClientRect().top < 96) card.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' })
  }

  return (
    <main className="passes-page">
      <title>Space station passes | Starling</title>

      <div className="inner">
        <ToolTitle>Space station passes</ToolTitle>
        <p className="passes-line">See when the station flies over you.</p>
        <p className="passes-place">{where}{isSample && ' (sample)'} · {dayName(now, place.timeZone)}</p>
        {status === 'stale' && <p className="passes-stale">Times may be a few minutes off until we can get fresh orbit data.</p>}



        {/* NEXT PASS */}

        <Hero status={status} passes={passes} shown={shown} next={next} now={now} place={place} advanced={advanced} onRetry={onRetry} onBack={() => setPickedId(null)} onStep={step} />



        {/* WEEK */}

        <div className="passes-lower">
          {ready && passes.length > 0 && <PassWeek passes={passes} now={now} timeZone={place.timeZone} advanced={advanced} pickedId={shown.id} onPick={pickRow} quiet={quietLine(place.latitude, place.name)} />}
          {ready && !passes.length && !tooFar(place) && quietLine(place.latitude, place.name) && <p className="week-quiet">{quietLine(place.latitude, place.name)}</p>}

          <div className="passes-side">
            <HowToSpot />
            <MeetStations country={place.country} />
          </div>
        </div>

        <p className="passes-credit"><a href="https://celestrak.org">Orbit data: CelesTrak</a> · Passes worked out on your device with satellite.js · <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a></p>
      </div>
    </main>
  )
}



// DATA

const HOUR = 60 * 60 * 1000

function Passes() {
  const { place, isSample } = usePlace()
  const { mode } = useSettings()
  const slow = useNow(30 * 1000)
  const { status, passes, retry } = usePasses(place, slow)
  const urgent = isUrgent(passes, slow)
  const fast = useNow(urgent ? 1000 : HOUR)
  const now = urgent && fast > slow ? fast : slow

  return <PassesView place={place} isSample={isSample} now={now} status={status} passes={passes} advanced={mode === 'advanced'} onRetry={retry} />
}

export default Passes
