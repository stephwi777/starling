import Card from '../ui/Card.jsx'
import { answerDetail, LEVELS } from '../../sky/auroraWords.js'
import './Aurora.css'



// ROW

function AnswerRow({ label, kind, result, hemisphere, cloud, way, country }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <strong className={`level-${result.level}`}>{LEVELS[result.level]}</strong>
        <span>{answerDetail(kind, result, hemisphere, cloud, way, country)}</span>
      </dd>
    </div>
  )
}



// CARD

function AnswerCard({ block, place, isSample, eyes, camera, hemisphere, cloud, way, overhead, children }) {
  const heading = block.isNow ? `Right now from ${place.name}` : `${block.night} at ${block.time} from ${place.name}`

  return (
    <Card labelledBy="aurora-answer" className="aurora-answer">
      <h2 id="aurora-answer">{heading}{isSample && <span className="aurora-sample"> (sample)</span>}{!block.isNow && <span className="globe-chip answer-chip">Estimate</span>}</h2>

      <dl className="answer-rows">
        <AnswerRow label="With your eyes" kind="eyes" result={eyes} hemisphere={hemisphere} cloud={cloud} way={way} country={place.country} />
        <AnswerRow label="With a phone camera" kind="camera" result={camera} hemisphere={hemisphere} cloud={cloud} way={way} country={place.country} />
      </dl>

      {block.isNow && overhead >= 3 && <p className="answer-noaa">NOAA: about {Math.round(overhead)}% chance of aurora overhead right now.</p>}

      {children}
    </Card>
  )
}

export default AnswerCard
