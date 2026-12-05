import { SKY_DEEP, SKY_SHAPES, SKY_STARS } from '../../sky/catalog/sky.js'
import IconWell from '../ui/IconWell.jsx'
import SkyIcon from '../sky-icons/SkyIcon.jsx'
import { FigureIcon } from '../sky-icons/figures.jsx'



// SETTINGS

const SHOWN_STARS = 8
const CATALOG = { con: SKY_SHAPES, named: SKY_STARS, deep: SKY_DEEP }



// GROUPS

function hostOf(contents) {
  const shape = SKY_SHAPES.find((item) => item.name === contents.host)
  if (contents.shapes.length || !shape) return []

  return [{ id: shape.id, name: `In ${shape.name}`, hint: `${shape.hint} Your photo is a tiny patch of it.` }]
}

function groupsOf(contents) {
  return [
    { title: 'Planets', kind: 'planet', items: contents.planets },
    { title: 'Constellations', kind: 'con', items: [...contents.shapes, ...hostOf(contents)] },
    { title: 'Named stars', kind: 'named', items: contents.stars },
    { title: 'Sky treasures', kind: 'deep', items: contents.deep },
  ]
}

function findIn(groups, id) {
  for (const group of groups) {
    const item = group.items.find((one) => one.id === id)
    if (item) return { kind: group.kind, item }
  }

  return null
}

function chipsOf(group) {
  return group.kind === 'named' ? group.items.slice(0, SHOWN_STARS) : group.items
}



// ICON

function iconOf(kind, item) {
  const known = CATALOG[kind]?.find((one) => one.id === item.id)

  if (kind === 'planet') return { kind: item.id === 'Moon' ? 'moon' : 'planet', name: item.name }
  if (kind === 'named') return { kind: 'star', tint: known?.tint, mag: item.mag }
  if (kind === 'deep') return known ?? { kind: 'nebula', id: item.id }

  return known
}

function FeatureIcon({ kind, item }) {
  const object = iconOf(kind, item)

  if (kind === 'con') {
    return (
      <svg className="sky-icon" viewBox="-13 -13 26 26" aria-hidden="true">
        {object?.figure && <FigureIcon figure={object.figure} line="var(--teal)" />}
      </svg>
    )
  }

  return <SkyIcon object={object} moonAngle={item.angle} />
}



// IN YOUR PHOTO

function InPhoto({ contents, picked, onPick }) {
  const groups = groupsOf(contents)
  const featured = findIn(groups, picked) ?? findIn(groups, contents.featured)
  const shown = groups.filter((group) => group.items.length)

  return (
    <>
      {featured && (
        <div className="ph-feature" aria-live="polite">
          <IconWell><FeatureIcon kind={featured.kind} item={featured.item} /></IconWell>
          <span className="row-text"><strong>{featured.item.name}</strong><small>{featured.item.hint}</small></span>
        </div>
      )}
      <p className="ph-note">Tap a name to learn about it and find it in your photo.</p>
      {shown.map((group) => (
        <div key={group.title} className="ph-chips">
          <h3>{group.title}</h3>
          <ul>
            {chipsOf(group).map((item) => (
              <li key={item.id}>
                <button type="button" className={`ph-chip ${group.kind}`} aria-pressed={picked === item.id} onClick={() => onPick(item.id)}>{item.name}</button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}

export default InPhoto
