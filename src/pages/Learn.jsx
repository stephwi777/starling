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
  const { apod, status } = useApod()

  return <LearnView apod={apod} status={status} constellation={constellation} constellationFailed={failed} />
}

export default Learn
