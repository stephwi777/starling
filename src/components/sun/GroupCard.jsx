import { useEffect, useRef } from 'react'
import { GLASSES_AREA, areaWords, calmWords, turningWords, widthWords } from '../../sky/sun.js'
import { TurnGlyph } from './sunGlyphs.jsx'



// WORDS

function madeWords(group) {
  const made = [
    group.xEvents && `${group.xEvents} big`,
    group.mEvents && `${group.mEvents} medium`,
    group.cEvents && `${group.cEvents} small`,
  ].filter(Boolean)

  return made.length ? made.join(', ') : 'None'
}



// GROUP CARD

function GroupCard({ group, today, backLabel, onBack }) {
  const back = useRef(null)
  const calm = calmWords(group.mag)
  const day = today ? 'today' : 'that day'

  useEffect(() => {
    back.current.focus()
  }, [group.region])

  function keyDown(event) {
    if (event.key !== 'Escape') return

    event.preventDefault()
    onBack()
  }

  return (
    <div className="sun-today-card" role="region" aria-labelledby="sun-today-card-title" onKeyDown={keyDown}>
      <button ref={back} type="button" className="sun-today-back" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 6 L8.5 12 L14.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {backLabel}
      </button>

      <h2 id="sun-today-card-title">Sunspot group {group.region}</h2>
      <p className="sun-today-kind">{widthWords(group)} · {group.spots} spot{group.spots === 1 ? '' : 's'}</p>

      <p className="sun-today-turning"><TurnGlyph />{turningWords(group)}</p>

      <dl className="sun-today-rows">
        <div><dt>Size</dt><dd>{areaWords(group)}</dd></div>
        <div><dt>Can you see it yourself?</dt><dd>{group.area >= GLASSES_AREA ? 'Yes! It’s big enough to spot through eclipse glasses.' : 'Too small to see without a telescope and a solar filter.'}</dd></div>
        <div><dt>Calm or tangled</dt><dd>{calm.words} {calm.code && <small>({calm.code})</small>}</dd></div>
        <div><dt>Flare chances {day}</dt><dd>Small {group.small}% · Medium {group.medium}% · Big {group.big}%</dd></div>
        <div><dt>Flares it made {day}</dt><dd>{madeWords(group)}</dd></div>
      </dl>

      <p className="sun-today-kind"><small>NOAA active region {group.region}</small></p>
    </div>
  )
}

export default GroupCard
