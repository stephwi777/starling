import { Link } from 'react-router'
import { PlanetIcon } from '../sky-icons/planets.jsx'
import { BODIES } from '../../sky/solarBodies.js'
import { helio, length } from '../../sky/solarSystem.js'
import { farWords, sunWords } from '../../sky/solarWords.js'



// FACTS CARD

function PlanetFacts({ name, time, country }) {
  const body = BODIES.find(b => b.name === name)
  const spot = helio(name, time)
  const earth = helio('Earth', time)
  const fromSun = length(spot)
  const fromEarth = length({ x: spot.x - earth.x, y: spot.y - earth.y, z: spot.z - earth.z })

  return (
    <section className="solar-facts" aria-labelledby="facts-title">
      <div className="facts-head">
        <span className="well" aria-hidden="true"><svg viewBox="-13 -13 26 26"><PlanetIcon name={name} /></svg></span>
        <div>
          <h2 id="facts-title">{name}</h2>
          {body.dwarf && <p className="quiet">A dwarf planet</p>}
        </div>
      </div>

      {name === 'Earth' ? (
        <dl>
          <div>
            <dt>Home!</dt>
            <dd>We’re about {farWords(fromSun, country)} from the Sun on this date.<small>{fromSun.toFixed(3)} AU</small></dd>
          </div>
          <div>
            <dt>A year here</dt>
            <dd>Lasts {body.year}, one trip around the Sun.</dd>
          </div>
        </dl>
      ) : (
        <dl>
          <div>
            <dt>From the Sun</dt>
            <dd>{sunWords(fromSun)}<small>{fromSun.toFixed(2)} AU, {farWords(fromSun, country)}</small></dd>
          </div>
          <div>
            <dt>From us</dt>
            <dd>About {farWords(fromEarth, country)} away<small>{fromEarth.toFixed(2)} AU</small></dd>
          </div>
          <div>
            <dt>A year here</dt>
            <dd>Lasts {body.year}</dd>
          </div>
        </dl>
      )}

      <p className="fact">{body.fact}</p>

      {name !== 'Earth' && <Link to="/tonight/up" className="card-link">Look for it tonight</Link>}
    </section>
  )
}

export default PlanetFacts
