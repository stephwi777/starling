import SkyIcon from '../sky-icons/SkyIcon.jsx'
import './DomePanels.css'
import './Follow.css'



// SETTINGS

const RING = 34



// WORDS

function Words({ words, title, line }) {
  return (
    <>
      {words.icon && <span className="dome-well"><SkyIcon object={words.icon} /></span>}
      <span>
        <strong>{title}</strong>
        <span>{line}</span>
      </span>
    </>
  )
}



// LINE IT UP

export function lineUpWords(lineUp) {
  if (!lineUp) return ''

  return lineUp.step === 'tap' ? 'Tap something bright you can see in the real sky.' : `Point your phone right at the real ${lineUp.name}, then tap Lined up.`
}



// OVERLAY

function FollowOverlay({ hero, target, found, guide, arrow, lineUp, onHero, onStopFinding, onLinedUp, onStopLineUp }) {
  return (
    <>
      <div className={`follow-ring ${found ? 'found' : ''}`.trim()} aria-hidden="true" />

      {hero && !target && (
        <button className="follow-plate follow-hero" type="button" onClick={onHero} style={{ top: `calc(50% + ${RING + 14}px)` }}>
          <Words words={hero} title={hero.title} line={hero.line} />
          <span className="follow-chevron" aria-hidden="true">›</span>
        </button>
      )}

      {target && (
        <div className={`follow-plate follow-guide ${found ? 'found' : ''}`.trim()}>
          <Words words={target} title={found ? `There it is! ${target.title}` : `Finding ${target.title}`} line={found ? target.line : guide} />
          <button className="dome-close" type="button" aria-label="Stop finding" onClick={onStopFinding}>✕</button>
        </div>
      )}

      {arrow && (
        <svg className="follow-arrow" viewBox="-20 -20 40 40" aria-hidden="true" style={{ left: arrow.x - 26, top: arrow.y - 26, transform: `rotate(${arrow.angle}deg)` }}>
          <circle r="19" fill="var(--beak)" />
          <path d="M-7 0 H7 M2 -6 L8 0 L2 6" fill="none" stroke="var(--ink)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}

      {lineUp && (
        <div className="follow-plate follow-lineup-plate">
          <p>{lineUpWords(lineUp)}</p>
          <button className="dome-close" type="button" aria-label="Stop lining up" onClick={onStopLineUp}>✕</button>
          {lineUp.step !== 'tap' && <button className="dome-soft dome-yellow" type="button" onClick={onLinedUp}>Lined up</button>}
        </div>
      )}
    </>
  )
}

export default FollowOverlay
