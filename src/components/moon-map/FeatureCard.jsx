import { useEffect, useRef } from 'react'
import GearGlyph from '../sky-icons/GearGlyph.jsx'
import { SEA_NAMED } from '../../sky/moonFeatures.js'
import { kindWords, sizeWords } from '../../sky/moonTonight.js'
import { unitText } from '../../place/units.js'



// SETTINGS

const GEAR_WORDS = { 1: 'Just your eyes', 2: 'Binoculars', 3: 'A small telescope' }



// FEATURE CARD

function FeatureCard({ feature, state, next, country, backLabel, onBack }) {
  const back = useRef(null)
  const size = sizeWords(feature, country)

  useEffect(() => {
    back.current.focus({ preventScroll: true })
  }, [feature.id])

  function keyDown(event) {
    if (event.key !== 'Escape') return

    event.preventDefault()
    onBack()
  }

  return (
    <div className="moon-map-card" role="region" aria-labelledby="moon-map-card-title" onKeyDown={keyDown}>
      <button ref={back} type="button" className="moon-map-back" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 6 L8.5 12 L14.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {backLabel}
      </button>

      <h2 id="moon-map-card-title">{feature.name}</h2>
      <p className="moon-map-kind">{kindWords(feature)}{feature.latin ? ` · ${feature.latin}` : ''}{size ? ` · ${size}` : ''}</p>

      <p className={`moon-map-tonight ${state.key}`}><span aria-hidden="true" />{state.words}</p>

      <dl className="moon-map-rows">
        <div><dt>Look for</dt><dd>{unitText(feature.look, country)}</dd></div>
        <div><dt>Gear</dt><dd className="moon-map-gear"><GearGlyph gear={feature.gear} />{GEAR_WORDS[feature.gear]}</dd></div>
        <div><dt>Best nights</dt><dd>{next ? `Next best: ${next}` : 'Not again this month'}</dd></div>
        <div><dt>Named after</dt><dd>{feature.named ?? SEA_NAMED}</dd></div>
      </dl>
    </div>
  )
}

export default FeatureCard
