import { advancedLine, skyFacts } from '../../map/darkScale.js'
import { coordinates, fromHome } from '../../map/spotWords.js'



// SPOT VIEW

function SpotView({ spot, step, clouds, home, advanced, onBack, backRef }) {
  const facts = step ? skyFacts(step) : null
  const sky = step === undefined ? 'Checking…' : facts ? `${facts.word} · ${step} of 9` : 'Couldn’t get light pollution right now.'

  return (
    <section className="map-spot" aria-labelledby="spot-title">
      <div className="map-spot-title">
        <button ref={backRef} type="button" className="map-spot-back" aria-label="Back to all places" onClick={onBack}>
          <svg viewBox="0 0 30 30" width="34" height="34" aria-hidden="true">
            <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path d="M20 15 H10 M14.5 10.5 L10 15 L14.5 19.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h2 id="spot-title">This spot</h2>
      </div>

      <p className="map-spot-where">
        {coordinates(spot.latitude, spot.longitude)}
        {home && <span>{fromHome(home, spot)}</span>}
      </p>

      <dl className="map-spot-facts">
        <div>
          <dt>Light pollution</dt>
          <dd>{sky}</dd>
        </div>
        {facts && (
          <>
            <div>
              <dt>Milky Way</dt>
              <dd>{facts.milkyWay}</dd>
            </div>
            <div>
              <dt>Stars you can see</dt>
              <dd>{facts.stars}</dd>
            </div>
          </>
        )}
        <div>
          <dt>Clouds tonight</dt>
          <dd>{clouds}</dd>
        </div>
      </dl>

      {advanced && facts && <p className="map-spot-more">{advancedLine(step)}</p>}

      <p className="map-spot-note">Not a known place. Make sure it’s somewhere you’re allowed to be at night.</p>
    </section>
  )
}

export default SpotView
