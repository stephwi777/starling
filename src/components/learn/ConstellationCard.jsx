import SkyIcon from '../sky-icons/SkyIcon.jsx'
import ApodPlaceholder from './ApodPlaceholder.jsx'
import { brightestStars } from '../../sky/learn/constellationStars.js'
import { artFor } from '../../sky/learn/constellationArt.js'



// CONSTELLATION CARD

function ConstellationCard({ constellation, failed = false }) {
  const art = constellation && artFor(constellation.name)

  return (
    <section className="learn-con" aria-labelledby="con-h">
      <h2 id="con-h">This month’s constellation</h2>

      <div className="learn-con-media">
        <div className="learn-con-photo">
          {!constellation && <ApodPlaceholder />}
          {art && <img src={art.src} alt={`An antique engraving of ${constellation.name}`} />}
          {constellation && !art && <SkyIcon object={constellation} />}
        </div>
      </div>

      {!constellation && <p>{failed ? 'Couldn’t load this month’s constellation right now.' : 'Getting this month’s constellation…'}</p>}

      {constellation && (
        <>
          <h3>{constellation.name}</h3>
          <p>{constellation.hint}</p>
          {art && <p className="learn-con-credit">{art.credit}</p>}

          <ul className="learn-con-stars">
            {brightestStars(constellation.name).map(star => (
              <li key={star.id}>
                <SkyIcon object={{ kind: 'star', tint: star.tint, mag: star.mag }} />
                {star.tint ? `${star.id} · ${star.tint}` : star.id}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default ConstellationCard
