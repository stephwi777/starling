import { skyFacts } from '../../map/darkScale.js'
import { swatch } from '../../map/swatch.js'



// STEP PILL

function StepPill({ step, light = 'normal' }) {
  const facts = skyFacts(step)

  if (!facts) return null

  return (
    <span className="map-pill">
      <i style={{ background: swatch(step, light) }} />
      {`${facts.word} · ${step} of 9`}
    </span>
  )
}

export default StepPill
