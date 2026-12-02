import { Link } from 'react-router'
import Card from '../ui/Card.jsx'
import { hourWord } from '../../sky/auroraTimes.js'
import { cloudWord, stepIndex, strengthWord } from '../../sky/auroraWords.js'
import { ClearIcon, CloudIcon, PatchyIcon, PhaseMoon, TwilightIcon } from '../ui/icons.jsx'
import './Aurora.css'



// BEST BETS

export function BestBets({ bets, block }) {
  const when = block.isNow ? 'right now' : 'then'

  return (
    <Card labelledBy="aurora-bets">
      <h2 id="aurora-bets">Best bets {block.isNow ? 'right now' : `at ${block.time}`}</h2>
      {bets.length === 0 && <p className="aurora-quiet">It’s daytime at all the aurora towns {when}.</p>}
      {bets.length > 0 && bets.every(town => town.strength < 3) && <p className="aurora-quiet">The aurora is quiet near all of them {when}.</p>}
      {bets.length > 0 && (
        <ol className="aurora-bets">
          {bets.map(town => (
            <li key={town.name}>
              <div><strong>{town.name}</strong><small>{town.country}</small></div>
              <div className="bet-words">
                <strong>{stepIndex(town.strength) >= 0 && <i style={{ background: `var(--aurora-${stepIndex(town.strength) + 1})` }} />}{strengthWord(town.strength)}</strong>
                <small>{cloudWord(town.sky)}</small>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}



// TONIGHT HERE

export function PlaceTonight({ place, span, moon, cloud, block }) {
  const zone = place.timeZone
  const CloudShape = cloud === null || cloud >= 60 ? CloudIcon : cloud >= 25 ? PatchyIcon : ClearIcon

  return (
    <Card labelledBy="aurora-place" className="aurora-place">
      <h2 id="aurora-place">Tonight in {place.name}</h2>
      <ul className="aurora-facts">
        <li>
          <TwilightIcon />
          <strong>Dark enough</strong>
          <span>{span.begin ? `${hourWord(span.begin, zone)} to ${span.end ? hourWord(span.end, zone) : 'morning'}` : 'Not tonight'}</span>
        </li>
        <li>
          <CloudShape />
          <strong>Clouds {block.isNow ? 'now' : `at ${block.time}`}</strong>
          <span>{cloudWord(cloud)}{cloud !== null && ` (${cloud}%)`}</span>
        </li>
        {moon && (
          <li>
            <PhaseMoon angle={moon.angle} size={30} south={place.latitude < 0} />
            <strong>Moon</strong>
            <span>{moon.name}, {moon.lit}% lit{moon.rise && `. Rises ${hourWord(moon.rise, zone)}`}{moon.set && `, sets ${hourWord(moon.set, zone)}`}</span>
          </li>
        )}
      </ul>
      {moon?.bright && <p className="aurora-quiet">A bright Moon washes out faint aurora, so look when it’s low or down.</p>}
    </Card>
  )
}



// DRIVING

export function DrivingCard({ sentence, advanced, data, sunReady }) {
  return (
    <Card labelledBy="aurora-driving">
      <h2 id="aurora-driving">What’s driving it</h2>
      <p className="aurora-lead">{sentence}</p>
      <p>Big flares on the Sun often come with a cloud of solar material, called a CME. When one reaches Earth 1–3 days later, it can spark auroras. The flare itself isn’t the cause.</p>
      {sunReady && <Link className="card-link aurora-sun" to="/tools/sun">See what’s happening on the Sun</Link>}
      {advanced && (
        <ul className="aurora-facts">
          <li><strong>Kp right now</strong><span>{data.kpNow.toFixed(2)}</span></li>
          {data.minuteKp !== null && <li><strong>Kp this minute</strong><span>{data.minuteKp.toFixed(2)}</span></li>}
          {data.speed !== null && <li><strong>Solar wind</strong><span>{data.speed} km/s</span></li>}
          {data.bz !== null && <li><strong>Bz</strong><span>{data.bz} nT{data.bz < 0 ? ' (south, helps auroras)' : ' (north)'}</span></li>}
        </ul>
      )}
    </Card>
  )
}



// HOW TO LOOK

export function HowToLook({ hemisphere }) {
  return (
    <Card labelledBy="aurora-look">
      <h2 id="aurora-look">How to look</h2>
      <ul className="aurora-tips">
        <li>Get away from city lights and face {hemisphere > 0 ? 'north' : 'south'}.</li>
        <li>Look low on the horizon first. Faint aurora starts as a gray-green glow.</li>
        <li>The best hours are usually 10pm to 2am.</li>
        <li>Give your eyes 20 minutes to get used to the dark.</li>
        <li>For the red glow, use your phone’s night mode, or a 3–5 second photo resting on something steady.</li>
      </ul>
    </Card>
  )
}
