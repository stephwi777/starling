import { Link } from 'react-router'
import { AURORA_HEADING, AURORA_NOTE, AURORA_TOOL } from '../../map/auroraLine.js'



// AURORA ANSWER

function AuroraAnswer({ line, arriving = false }) {
  return (
    <div className="map-aurora" data-arriving={arriving || undefined}>
      <div>
        <h3>{AURORA_HEADING}</h3>
        <p className="map-answer">{line.text}</p>
        <Link to={AURORA_TOOL}>Open the Aurora tool</Link>
        <small>{AURORA_NOTE}</small>
      </div>
    </div>
  )
}

export default AuroraAnswer
