import { CITY_GLOWS, DARK_PLACES, LAND } from './mapTile.js'



// MAP SCENE

function MapScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <defs>
        <filter id="map-round" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2" />
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12" />
        </filter>
      </defs>
      <path d={LAND} fill="var(--wing)" filter="url(#map-round)" />
      {CITY_GLOWS.map(([x, y], i) => (
        <g key={`${x} ${y}`} className="map-city-glow" style={{ transitionDelay: `${i * 0.1}s` }}>
          <circle cx={x} cy={y} r="6.4" fill="var(--moon)" />
        </g>
      ))}
      {DARK_PLACES.map(([x, y], i) => (
        <circle
          key={`${x} ${y}`}
          className="map-dark-place"
          style={{ transitionDelay: `${i * 0.1}s` }}
          cx={x} cy={y} r="6.6"
          fill="var(--teal)"
        />
      ))}
    </svg>
  )
}

export default MapScene
