// CIRCLE ARROW

const BACK = 'M20 15 H10 M14.5 10.5 L10 15 L14.5 19.5'
const AHEAD = 'M10 15 H20 M15.5 10.5 L20 15 L15.5 19.5'

function CircleArrow({ ahead = false, size = 34 }) {
  return (
    <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden="true">
      <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d={ahead ? AHEAD : BACK} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default CircleArrow
