import { useEffect, useRef } from 'react'
import { FRESH_MS, playStep } from '../../map/cloudScene.js'
import { photoWords } from '../../map/cloudWords.js'
import Chevron from '../ui/Chevron.jsx'
import PlayButton from '../ui/PlayButton.jsx'



// SETTINGS

const STEP_MS = 500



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
        <button type="button" aria-label="Earlier photo" title="Earlier photo" disabled={at === 0} onClick={() => seek(at - 1)}><Chevron left /></button>
        {!still && (
          playing
            ? <PlayButton playing word={false} aria-label="Pause" title="Pause" onClick={onPause} />
            : <PlayButton playing={false} word={false} aria-label="Play the last 3 hours" title="Play the last 3 hours" onClick={play} />
        )}
        <button type="button" aria-label="Later photo" title="Later photo" disabled={newest} onClick={() => seek(at + 1)}><Chevron /></button>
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
