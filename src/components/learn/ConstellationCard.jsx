import SkyIcon from '../sky-icons/SkyIcon.jsx'
import { brightestStars } from '../../sky/learn/constellationStars.js'



// CONSTELLATION CARD

function ConstellationCard({ constellation }) {
  if (!constellation) return null

  return (
    <section className="learn-con" aria-labelledby="con-h">
      <h2 id="con-h">This month’s constellation</h2>

      <div className="learn-con-media">
        <div className="learn-con-photo">
          <SkyIcon object={constellation} />
        </div>
      </div>

      <h3>{constellation.name}</h3>
      <p>{constellation.hint}</p>

      <ul className="learn-con-stars">
        {brightestStars(constellation.name).map(star => (
          <li key={star.id}>
            <SkyIcon object={{ kind: 'star', tint: star.tint, mag: star.mag }} />
            {star.tint ? `${star.id} · ${star.tint}` : star.id}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default ConstellationCard
