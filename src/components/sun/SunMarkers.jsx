import { DISK, lowerFirst, widthWords } from '../../sky/sun.js'
import { markerSides, touchingRings } from './markerSides.js'



// SUN MARKERS

function SunMarkers({ groups, selected, zoom, size, spare, onPick }) {
  const items = groups.map(group => ({ region: group.region, left: 0.5 + group.x * DISK, top: 0.5 + group.y * DISK }))
  const sides = markerSides(items, size * zoom, zoom > 1 ? 0 : spare)
  const touching = touchingRings(items, size * zoom)

  return groups.map(group => (
    <button
      key={group.region}
      type="button"
      className="sun-today-marker"
      data-region={group.region}
      data-side={sides[group.region]}
      data-touching={touching.has(group.region) || null}
      aria-pressed={selected === group.region}
      style={{ left: `${50 + group.x * DISK * 100}%`, top: `${50 + group.y * DISK * 100}%`, scale: `${1 / zoom}` }}
      aria-label={`Sunspot group ${group.region}, ${lowerFirst(widthWords(group))}`}
      onClick={() => onPick(group.region, 'marker')}
    >
      <span className="sun-today-ring" aria-hidden="true" />
      <span className="sun-today-number" aria-hidden="true">{group.region}</span>
    </button>
  ))
}

export default SunMarkers
