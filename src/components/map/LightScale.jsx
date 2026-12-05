import { STEPS } from '../../map/darkScale.js'
import { NIGHT_STOPS } from '../../map/lightSteps.js'
import { toRed } from '../../map/baseStyle.js'
import { swatch } from '../../map/swatch.js'



// LIGHT SCALE

function LightScale({ view, light = 'normal' }) {
  if (view === 'night') {
    const stops = light === 'red' ? NIGHT_STOPS.map(toRed) : NIGHT_STOPS

    return (
      <div className="map-scale">
        <p className="map-scale-title">Night lights seen from space</p>
        <span className="map-scale-bar" style={{ background: `linear-gradient(to right, ${stops.join(', ')})` }} />
        <p className="map-scale-ends">
          <span>Dark</span>
          <span>Brightest lights</span>
        </p>
      </div>
    )
  }

  return (
    <div className="map-scale">
      <p className="map-scale-title">Light pollution</p>
      <ol className="map-steps">
        {STEPS.map(({ step, word }) => (
          <li key={step}>
            <i style={{ background: swatch(step, light) }} />
            {step}
            <span className="visually-hidden">{` ${word}`}</span>
          </li>
        ))}
      </ol>
      <p className="map-scale-ends" aria-hidden="true">
        <span>Darkest</span>
        <span>Very bright</span>
      </p>
      <p className="map-scale-note">Estimated from NASA’s night lights until our sky-brightness atlas is added.</p>
    </div>
  )
}

export default LightScale
