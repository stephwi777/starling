import { PlanetIcon } from '../sky-icons/planets.jsx'
import { bodiesShown } from '../../sky/solarBodies.js'
import { helio, length } from '../../sky/solarSystem.js'
import { farWords } from '../../sky/solarWords.js'



// PLANET LIST

function PlanetList({ time, real, pick, country, onPick }) {
  return (
    <section className="solar-list" aria-labelledby="list-title">
      <h2 id="list-title">The planets, from the Sun out</h2>

      <ul>
        {bodiesShown(real).map(body => (
          <li key={body.name}>
            <button type="button" aria-pressed={pick === body.name} onClick={() => onPick(body.name)}>
              <span className="well" aria-hidden="true"><svg viewBox="-13 -13 26 26"><PlanetIcon name={body.name} /></svg></span>
              <span className="row-text">
                <strong>{body.name}{body.dwarf ? ' (dwarf planet)' : ''}</strong>
                <small>{farWords(length(helio(body.name, time)), country)} from the Sun</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default PlanetList
