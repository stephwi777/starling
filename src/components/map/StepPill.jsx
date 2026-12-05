import { skyFacts } from '../../map/darkScale.js'
import { swatch } from '../../map/swatch.js'



// STEP PILL

function StepPill({ step, light = 'normal' }) {
  const facts = skyFacts(step)

  if (!facts) return null

  return (
    <span className="map-step">
      <i style={{ background: swatch(step, light) }} />
      <span className="visually-hidden">{`${facts.word}, `}</span>
      {`${step} of 9`}
    </span>
  )
}

export default StepPill
