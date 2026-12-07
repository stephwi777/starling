import { useEffect, useState } from 'react'
import Card from '../ui/Card.jsx'
import Chevron from '../ui/Chevron.jsx'
import PressButton from '../ui/PressButton.jsx'
import { brightWords } from '../../sky/passes/brightness.js'
import { downloadPass } from '../../sky/passes/calendarFile.js'
import { fistsUp, minutes, nightLabel, nowWords, passTime, stationName, steps, stepWords, tip, until } from '../../sky/passes/passWords.js'
import { Brightness, Clock, Cloud, Fist, Station, StepDot } from './passIcons.jsx'
import PassPath from './PassPath.jsx'



// COUNTDOWN

function Countdown({ start }) {
  const [time, setTime] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setTime(Date.now()), 1000)

    return () => clearInterval(timer)
  }, [])

  const left = Math.max(0, Math.round((start - time) / 1000))

  return <span className="soon-count" aria-hidden="true">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
}



// STATE

function stateOf(pass, now) {
  if (now >= pass.start && now < pass.end) return 'happening'
  if (pass.start - now < 10 * 60 * 1000) return 'soon'
  return 'next'
}

function cloudWords(pass) {
  if (pass.cloudy === null) return 'No cloud forecast'
  if (pass.cloudy) return 'Clouds likely'
  if (pass.cover >= 30) return 'Some clouds'
  return 'Clear skies'
}

const KICKERS = { next: 'Next pass', soon: 'Head outside now!', happening: 'Look up now!' }



// NEXT PASS

function NextPass({ pass, passes, now, timeZone, country, advanced, picked, onBack, onStep }) {
  const state = stateOf(pass, now)
  const urgent = state === 'soon' || state === 'happening'
  const index = passes.findIndex(each => each.id === pass.id)
  const bright = brightWords(pass.mag)
  const when = `${nightLabel(pass, now, timeZone)} at ${passTime(pass.start, timeZone)}`
  const [said, setSaid] = useState('')

  function stepTo(by) {
    const target = passes[index + by]

    if (!target) return
    setSaid(stepWords(target, now, timeZone))
    onStep(by)
  }

  return (
    <Card labelledBy="next-pass" className={urgent ? 'next-pass soon' : 'next-pass'}>
      <div className="next-head">
        <div className="next-top">
          {picked
            ? <button type="button" className="back-next" onClick={() => { onBack(); document.getElementById('next-pass')?.focus() }}>Back to the next pass</button>
            : <p className={urgent ? 'next-kicker soon' : 'next-kicker'}>{KICKERS[state]}</p>}

          <div className="next-step">
            <button type="button" className="step-arrow" aria-label="Earlier pass" aria-disabled={index === 0} onClick={() => stepTo(-1)}><Chevron left /></button>
            <span className="step-count"><span className="visually-hidden">Pass </span>{index + 1} of {passes.length}</span>
            <button type="button" className="step-arrow" aria-label="Later pass" aria-disabled={index === passes.length - 1} onClick={() => stepTo(1)}><Chevron /></button>
          </div>

          <p className="visually-hidden" aria-live="polite">{said}</p>
        </div>

        <h2 id="next-pass" tabIndex={-1}>
          <Station id={pass.station} size={34} />
          <span>{stationName(pass.station)}</span>
        </h2>

        <p className="next-when">
          {state === 'soon' && <><strong>Starts in <Countdown start={pass.start} /><span className="visually-hidden">{until(pass, now).replace(/^in /, '')}</span></strong><span>{when}</span></>}
          {state === 'happening' && <><strong>Happening now!</strong><span>{nowWords(pass, now)}</span></>}
          {state === 'next' && <><strong>{when}</strong><span>{until(pass, now)}</span></>}
        </p>
      </div>

      <div className="next-picture">
        <PassPath pass={pass} timeZone={timeZone} />
      </div>

      <div className="next-details">
        <ul className="next-facts">
          <li className="fact-bright"><Brightness size={bright.size} big /><span>{advanced ? `Magnitude ${pass.mag.toFixed(1)}` : bright.word}</span></li>
          <li><Fist /><span>{advanced ? `${Math.round(pass.p.alt)}° up` : `${fistsUp(pass.p.alt)} up`}</span></li>
          <li><Clock /><span>{minutes(pass)}</span></li>
          <li><Cloud clear={cloudWords(pass) === 'Clear skies'} /><span>{cloudWords(pass)}</span></li>
        </ul>

        <ol className={advanced ? 'next-steps exact' : 'next-steps'}>
          {steps(pass, timeZone, advanced, country).map(each => (
            <li key={each.kind}>
              <StepDot kind={each.kind} />
              <strong>{each.time}</strong>
              <span>{each.text}</span>
            </li>
          ))}
        </ol>

        <p className="next-tip">{tip(pass)}</p>

        <div className="next-actions">
          <PressButton onClick={() => downloadPass(pass, timeZone)}>Add to calendar</PressButton>
        </div>
      </div>
    </Card>
  )
}

export default NextPass
