import Card from '../ui/Card.jsx'
import PressButton from '../ui/PressButton.jsx'
import { Hills, Pine } from './PassPath.jsx'



// PICTURE

function DaySky() {
  return (
    <svg className="path-view" viewBox="0 0 640 330" aria-hidden="true">
      <rect width="640" height="330" rx="22" fill="var(--zenith)" />
      <path d="M60 270 Q320 40 580 270" stroke="var(--mist)" strokeWidth="2.5" strokeDasharray="3 8" fill="none" opacity="0.5" />
      <circle cx="470" cy="80" r="26" fill="var(--sun-pale)" opacity="0.18" />
      <circle cx="470" cy="80" r="15" fill="var(--sun-pale)" opacity="0.5" />
      <Hills width={640} ground={270} />
      <Pine x={560} y={272} />
    </svg>
  )
}



// EMPTY

function PassEmpty({ kind, place, quiet, onRetry }) {
  return (
    <Card labelledBy="next-pass" className="next-pass empty">
      <div className="next-head">
        <p className="next-kicker">Next pass</p>

        {kind === 'failed' ? (
          <>
            <h2 id="next-pass">Couldn’t reach the orbit data right now.</h2>
            <p className="next-body">Starling needs each station’s latest orbit to work out when it passes over. Check your connection, then try again.</p>
            <div className="next-actions"><PressButton onClick={onRetry}>Try again</PressButton></div>
          </>
        ) : kind === 'never' ? (
          <>
            <h2 id="next-pass">No passes to see from here</h2>
            <p className="next-body">{quiet} Their orbits are tilted, so they stay closer to the equator than {place.name}.</p>
          </>
        ) : (
          <>
            <h2 id="next-pass">No visible passes this week</h2>
            <p className="next-body">The stations only pass over {place.name} in daylight this week, when you can’t see them. Visible passes usually come back within a week or two, so check again soon!</p>
          </>
        )}
      </div>

      <div className="next-picture">
        <DaySky />
      </div>
    </Card>
  )
}

export default PassEmpty
