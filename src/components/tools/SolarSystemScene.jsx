import { PlanetIcon } from '../sky-icons/planets.jsx'
import { Earth, SunRays } from '../ui/icons.jsx'



// SOLAR SYSTEM SCENE

function SolarSystemScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      {[52, 90, 132].map(r => <ellipse key={r} cx="160" cy="104" rx={r} ry={r * 0.42} fill="none" stroke="var(--mist)" strokeOpacity="0.3" strokeWidth="3" />)}
      <g transform="translate(160 104) scale(1.5)" opacity="0.75">
        <g className="ss-sun-rays"><SunRays inner={11} outer={13.5} /></g>
      </g>
      <circle cx="160" cy="104" r="12" fill="var(--beak)" />
      <g className="ss-earth"><Earth x={118} y={126} r={8.9} /></g>
      <g transform="translate(240 80) scale(1.4)"><g className="ss-saturn"><PlanetIcon name="Saturn" /></g></g>
      <g transform="translate(66 92) scale(1.1)"><g className="ss-mars"><PlanetIcon name="Mars" /></g></g>
    </svg>
  )
}

export default SolarSystemScene
