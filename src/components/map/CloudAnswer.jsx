import { Link } from 'react-router'
import { CLOUD_HEADING } from '../../map/cloudWords.js'
import { directionsUrl } from '../../map/placeWords.js'



// SETTINGS

const OPEN_METEO = 'https://open-meteo.com/'



// CLOUD ANSWER

function CloudAnswer({ answer }) {
  return (
    <>
      <h3>{CLOUD_HEADING}</h3>
      <p className="map-answer" aria-live="polite">
        {answer ? answer.text : 'Getting the cloud forecast…'}
        {answer?.link && <>{' '}<Link to={answer.link.to}>{answer.link.text}</Link></>}
      </p>
      {answer?.note && <small>{answer.note}</small>}
      {answer?.place && <a href={directionsUrl(answer.place)} target="_blank" rel="noreferrer">Get directions</a>}

      {answer?.rows?.length > 0 && (
        <details className="map-how cloud-hours">
          <summary>Clouds here tonight, hour by hour</summary>
          <table>
            <thead className="visually-hidden">
              <tr>
                <th scope="col">Hour</th>
                <th scope="col">Clouds</th>
                <th scope="col">Percent</th>
              </tr>
            </thead>
            <tbody>
              {answer.rows.map(({ key, hour, word, percent }) => (
                <tr key={key}>
                  <td>{hour}</td>
                  <td>{word}</td>
                  <td>{percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      <p className="map-credit">Weather data by <a className="map-suggest" href={OPEN_METEO} target="_blank" rel="noreferrer">Open-Meteo.com</a></p>
    </>
  )
}

export default CloudAnswer
