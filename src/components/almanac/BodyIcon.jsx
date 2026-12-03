import { MoonIcon, PlanetIcon } from '../sky-icons/planets.jsx'



// SUN

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

function SunGlyph() {
  return (
    <g>
      <circle r="6.5" fill="var(--beak)" />
      {RAYS.map(a => <line key={a} x1="0" y1="-9" x2="0" y2="-11.5" stroke="var(--beak)" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a})`} />)}
    </g>
  )
}



// BODY ICON

function BodyIcon({ body, angle }) {
  return (
    <svg className="body-icon" viewBox="-13 -13 26 26" aria-hidden="true">
      {body === 'Sun' ? <SunGlyph /> : body === 'Moon' ? <MoonIcon angle={angle} /> : <PlanetIcon name={body} />}
    </svg>
  )
}

export default BodyIcon
