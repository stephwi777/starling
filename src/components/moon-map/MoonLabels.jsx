import { FEATURES } from '../../sky/moonFeatures.js'
import { project } from '../../sky/moonMap.js'
import { labelSides, nearestDot } from './labelSides.js'



// RANK

function rankOf(feature, selected, picks) {
  if (feature.id === selected) return 1000
  if (picks.includes(feature.id)) return 500 - picks.indexOf(feature.id)

  return feature.km ?? 50
}



// MOON LABELS

function MoonLabels({ view, states, picks, selected, showAll, lightAll, zoom, pan, size, onPick }) {
  const shown = FEATURES
    .filter(feature => states[feature.id].key !== 'edge')
    .filter(feature => lightAll || states[feature.id].key !== 'shadow' || feature.id === selected)
    .map(feature => ({ feature, where: project(feature, view, zoom, pan) }))
    .filter(item => item.where.inside)
    .sort((a, b) => rankOf(b.feature, selected, picks) - rankOf(a.feature, selected, picks))

  const sides = labelSides(shown.map(({ feature, where }) => ({
    id: feature.id,
    name: feature.name,
    left: where.left,
    top: where.top,
    important: feature.id === selected || picks.includes(feature.id),
    chosen: feature.id === selected,
  })), size, showAll)

  function tap(event, pressed) {
    if (event.detail === 0 || event.target.closest('.moon-map-name')) return onPick(pressed)

    const stage = event.currentTarget.parentElement.getBoundingClientRect()
    const dots = shown.map(({ feature, where }) => ({ id: feature.id, x: where.left * size, y: where.top * size }))

    onPick(nearestDot(dots, event.clientX - stage.left, event.clientY - stage.top, pressed))
  }

  return shown.map(({ feature, where }) => {
    const side = sides[feature.id]
    const state = states[feature.id]

    return (
      <button
        key={feature.id}
        type="button"
        data-feature={feature.id}
        className={`moon-map-label${side ? ' named' : ''}${side === 'left' ? ' flip' : ''}${feature.id === selected ? ' chosen' : ''}${state.key === 'shadow' ? ' dark' : ''}`}
        style={{ left: `${where.left * 100}%`, top: `${where.top * 100}%` }}
        aria-label={`${feature.name}. ${state.words}`}
        onClick={event => tap(event, feature.id)}
      >
        <span className="moon-map-dot" aria-hidden="true" />
        {side && <span className="moon-map-name" aria-hidden="true">{feature.name}</span>}
      </button>
    )
  })
}

export default MoonLabels
