import { useEffect, useRef } from 'react'
import { FRESH_MS, playStep } from '../../map/cloudScene.js'
import { photoWords } from '../../map/cloudWords.js'



// SETTINGS

const STEP_MS = 500
const ARROWS = {
  earlier: 'M15 6l-6 6 6 6',
  later: 'M9 6l6 6-6 6',
  pause: 'M9 6.5v11M15 6.5v11',
  play: 'M9 6.8v10.4l8.2-5.2z',
}



// ICON

function Icon({ d, filled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? 2 : 2.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}



// CLOUD TIMELINE

export default function CloudTimeline({ frames, index, shown = index, shownTime, playing, still, now, timeZone, worldwide, failed, gaps = false, onIndex, onPlay, onPause }) {
  const count = frames.length

  const indexRef = useRef(index)
  const shownRef = useRef(shown)
  const askedAt = useRef(0)

  useEffect(() => {
    indexRef.current = index
    shownRef.current = shown
  }, [index, shown])

  useEffect(() => {
    askedAt.current = Date.now()
  }, [index])

  useEffect(() => {
    if (!playing) return undefined

    if (still) {
      onPause()

      return undefined
    }

    const timer = setInterval(() => {
      const next = playStep({ index: indexRef.current, shown: shownRef.current, count, waited: Date.now() - askedAt.current })

      if (next === null) {
        onPause()

        return
      }

      if (next !== indexRef.current) onIndex(next)
    }, STEP_MS)

    return () => clearInterval(timer)
  }, [playing, still, count, onIndex, onPause])

  if (!count) {
    return (
      <section className="cloud-timeline" aria-label="Satellite photos of clouds">
        <p>{failed ? 'Couldn’t get the satellite photos right now. Try again in a few minutes.' : 'Getting the satellite photos…'}</p>
      </section>
    )
  }

  const at = Math.min(index, count - 1)
  const seenTime = shownTime ?? frames[Math.min(shown, count - 1)].time
  const newest = at === count - 1
  const stuck = failed && now - frames[count - 1].time > FRESH_MS
  const { title, taken, when, age } = photoWords({ time: seenTime, latest: !stuck && seenTime === frames[count - 1].time, now, timeZone })
  const { spoken } = photoWords({ time: frames[at].time, latest: newest, now, timeZone })

  function seek(next) {
    onPause()
    onIndex(next)
  }

  function play() {
    if (newest) onIndex(0)
    onPlay()
  }

  return (
    <section className="cloud-timeline" aria-label="Satellite photos of clouds">
      <p className="cloud-readout" aria-live={playing ? 'off' : 'polite'}>
        <strong>{title}</strong>
        <span>{taken}</span>
      </p>
      <div className="cloud-controls">
        <button type="button" aria-label="Earlier photo" title="Earlier photo" disabled={at === 0} onClick={() => seek(at - 1)}><Icon d={ARROWS.earlier} /></button>
        {!still && (
          playing
            ? <button type="button" aria-label="Pause" title="Pause" onClick={onPause}><Icon d={ARROWS.pause} /></button>
            : <button type="button" aria-label="Play the last 3 hours" title="Play the last 3 hours" onClick={play}><Icon d={ARROWS.play} filled /></button>
        )}
        <button type="button" aria-label="Later photo" title="Later photo" disabled={newest} onClick={() => seek(at + 1)}><Icon d={ARROWS.later} /></button>
      </div>
      <div className="cloud-ruler">
        <input type="range" min="0" max={count - 1} step="1" value={at} aria-label="Photo time" aria-valuetext={spoken} onChange={event => seek(Number(event.target.value))} />
        <div className="cloud-parts" aria-hidden="true">
          <span>3 hours ago</span>
          <span>Now</span>
        </div>
      </div>
      <p className="cloud-short" aria-hidden="true"><b>{when}</b>{age}</p>
      {stuck && <p className="cloud-note">Couldn’t get newer photos right now.</p>}
      {gaps && <p className="cloud-note">Part of this photo didn’t load, so some areas show no clouds.</p>}
      {worldwide && <p className="cloud-parts">Outside the US and Mexico, photos update hourly.</p>}
    </section>
  )
}
