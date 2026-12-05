import { useEffect, useState } from 'react'
import Card from '../ui/Card.jsx'
import './Photo.css'



// SETTINGS

const STEPS = ['Sent', 'Waiting in line', 'Matching star patterns']

const TWINKLES = [[22, 30, 0], [64, 18, 0.6], [48, 52, 1.2], [80, 62, 0.3], [30, 70, 1.6], [70, 40, 2]]



// HELPERS

function dotOf(index, step) {
  if (index < step) return '✓'
  if (index === step) return '●'

  return '○'
}

function stateOf(index, step) {
  if (index < step) return 'done'
  if (index === step) return 'now'

  return ''
}

function spokenOf(index, step) {
  if (index < step) return ' (done)'
  if (index === step) return ' (now)'

  return ''
}



// WAIT

function PhotoWait({ photo, step, onStop }) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000)

    return () => clearInterval(timer)
  }, [])

  return (
    <Card className="ph-wait" labelledBy="ph-wait">
      <div className="ph-wait-photo">
        <img src={photo.url} alt="" />
        {TWINKLES.map(([x, y, delay]) => (
          <svg key={`${x}-${y}`} className="ph-twinkle" viewBox="0 0 22 22" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }} aria-hidden="true">
            <path d="M11 1 L12.8 9.2 L21 11 L12.8 12.8 L11 21 L9.2 12.8 L1 11 L9.2 9.2 Z" fill="currentColor" />
          </svg>
        ))}
      </div>
      <div>
        <h2 id="ph-wait" tabIndex="-1">Looking for star patterns…</h2>
        <ol className="ph-steps">
          {STEPS.map((name, index) => (
            <li key={name} className={stateOf(index, step)}>
              <span className="ph-dot" aria-hidden="true">{dotOf(index, step)}</span>
              {name}
              <span className="visually-hidden">{spokenOf(index, step)}</span>
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="visually-hidden">{STEPS[step]}</p>
        <p>This usually takes 1 to 3 minutes.</p>
        <p className="ph-clock" aria-hidden="true">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
        <div className="ph-actions">
          <button type="button" className="ph-quiet soft-button" onClick={onStop}>Stop looking</button>
        </div>
      </div>
    </Card>
  )
}

export default PhotoWait
