import './Follow.css'



// ART

function HoldUpArt() {
  return (
    <svg className="follow-art" viewBox="0 0 220 150" aria-hidden="true">
      <circle cx="40" cy="34" r="3" fill="var(--frost)" />
      <circle cx="178" cy="22" r="2.4" fill="var(--frost)" />
      <circle cx="196" cy="70" r="1.8" fill="var(--mist)" />
      <circle cx="22" cy="84" r="1.8" fill="var(--mist)" />
      <circle cx="150" cy="16" r="7" fill="var(--jupiter)" />
      <path d="M150 34 Q150 48 132 56" fill="none" stroke="var(--beak)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
      <g transform="rotate(-14 110 96)">
        <rect x="80" y="46" width="62" height="104" rx="16" fill="var(--lilac)" />
        <rect x="86" y="54" width="50" height="86" rx="11" fill="var(--zenith)" />
        <path d="M94 74 L106 84 L124 78" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="94" cy="74" r="2.4" fill="var(--frost)" />
        <circle cx="106" cy="84" r="2.8" fill="var(--frost)" />
        <circle cx="124" cy="78" r="2.2" fill="var(--frost)" />
        <circle cx="112" cy="110" r="11" fill="none" stroke="var(--frost)" strokeWidth="2.4" opacity="0.7" />
        <circle cx="112" cy="110" r="4.5" fill="var(--jupiter)" />
      </g>
    </svg>
  )
}

function Pin() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21 C7 15 5 12 5 9 A7 7 0 0 1 19 9 C19 12 17 15 12 21 Z" fill="var(--lilac)" />
      <circle cx="12" cy="9" r="2.6" fill="var(--ink)" />
    </svg>
  )
}



// START

function FollowStart({ place, isSample, waiting = false, onPlace, onStart, onDrag }) {
  return (
    <div className="follow-start">
      <div className="follow-start-card">
        <HoldUpArt />
        <h2>Hold up your phone and see what you’re looking at!</h2>
        <p>Starling uses your phone’s motion to know where it’s pointing. It all stays on your phone.</p>
        {isSample ? (
          <button className="follow-place-pill" type="button" onClick={onPlace}><Pin /> Set your location first</button>
        ) : (
          <p className="follow-place-line"><Pin /> Near {place.name} · <button className="follow-link" type="button" aria-label="Change location" onClick={onPlace}>Change</button></p>
        )}
        {waiting
          ? <button className="press follow-start-button" type="button" aria-disabled="true">Starting…</button>
          : <button className="press follow-start-button" type="button" onClick={onStart} disabled={isSample}>Start</button>}
        <button className="follow-link follow-drag" type="button" onClick={onDrag}>Look around by dragging instead</button>
      </div>
    </div>
  )
}

export default FollowStart
