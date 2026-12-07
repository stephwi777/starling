import { usePlace } from '../place/usePlace.js'
import { useNow } from '../sky/useNow.js'
import { useConstellationState } from '../sky/useConstellation.js'
import { useApod } from '../sky/learn/useApod.js'
import ApodCard from '../components/learn/ApodCard.jsx'
import ConstellationCard from '../components/learn/ConstellationCard.jsx'
import Shelf from '../components/learn/Shelf.jsx'
import './Learn.css'



// PAGE

export function LearnView({ apod, status, constellation, constellationFailed = false }) {
  return (
    <main className="learn-page">
      <title>Learn | Starling</title>

      <svg className="learn-filters" aria-hidden="true">
        <filter id="learn-red" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.13 0.25 0.05 0 0  0.09 0.18 0.03 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      <div className="inner">
        <div className="learn-head">
          <h1>Learn</h1>
          <p className="learn-lede">A new picture every day, this month’s constellation, and the best space stuff on the web.</p>
        </div>

        <div className="learn-top-row">
          <ApodCard apod={apod} status={status} />
          <ConstellationCard constellation={constellation} failed={constellationFailed} />
        </div>

        <Shelf />
      </div>
    </main>
  )
}



// DATA

function Learn() {
  const { place } = usePlace()
  const now = useNow()
  const { constellation, failed } = useConstellationState(now, place)
  const { apod, status } = useApod(now)

  return <LearnView apod={apod} status={status} constellation={constellation} constellationFailed={failed} />
}

export default Learn
