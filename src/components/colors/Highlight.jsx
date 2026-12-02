import { highlightText } from '../../sky/colorsDays.js'
import PressButton from '../ui/PressButton.jsx'
import SunsetPicture from './SunsetPicture.jsx'



// NEXT SUNSET

function nextSunset(days) {
  const day = days.find(each => each.shows.some(show => show.kind === 'sunset'))

  if (!day) return null

  const show = day.shows.find(each => each.kind === 'sunset')
  const whose = day.title === 'Today' ? 'Tonight’s' : `${day.title}’s`

  return `${whose} sunset is at ${show.when}`
}



// WORDS

function Words({ pick, status, days, onRetry }) {
  const sunset = nextSunset(days)

  if (status === 'loading') {
    return (
      <>
        <h2 id="highlight-title">Checking the clouds…</h2>
        {sunset && <p className="highlight-when">{sunset}.</p>}
      </>
    )
  }

  if (status === 'failed') {
    return (
      <>
        <h2 id="highlight-title">The weather didn’t load</h2>
        <p className="highlight-why">We couldn’t load the weather, so there are no color guesses right now. Sunrise and sunset times are still below.</p>
        <div className="highlight-retry"><PressButton onClick={onRetry}>Try again</PressButton></div>
      </>
    )
  }

  if (!pick) {
    return (
      <>
        <h2 id="highlight-title">Nothing special in the next 3 days</h2>
        {sunset && <p className="highlight-when">{sunset}, and every one is a little different!</p>}
        <p className="highlight-why">No standout colors in the forecast, but every evening glows a little. A great start to a night of stargazing!</p>
      </>
    )
  }

  const { title, line } = highlightText(pick)

  return (
    <>
      <h2 id="highlight-title">{title}</h2>
      <p className="highlight-when">{line}</p>
      <p className="highlight-why">{pick.show.reason}</p>
    </>
  )
}



// HIGHLIGHT

function Highlight(props) {
  return (
    <section className="highlight" aria-labelledby="highlight-title">
      <div className="highlight-words" aria-live="polite">
        <Words {...props} />
      </div>
      <SunsetPicture />
    </section>
  )
}

export default Highlight
