import { SKY_SHAPES, SKY_STARS } from '../../sky/catalog/sky.js'
import IconWell from '../ui/IconWell.jsx'
import { KindGlyph } from './photoGlyphs.jsx'



// SETTINGS

const SHOWN_STARS = 8
const STAR_TINTS = new Map(SKY_STARS.map((star) => [star.id, star.tint]))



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

function tintOf(kind, item) {
  return kind === 'planet' ? item.name : STAR_TINTS.get(item.id)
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
          <IconWell><KindGlyph kind={featured.kind} tint={tintOf(featured.kind, featured.item)} /></IconWell>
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
