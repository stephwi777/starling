import Card from '../ui/Card.jsx'
import { Station } from './passIcons.jsx'
import { unitText } from '../../place/units.js'



// HOW TO SPOT IT

export function HowToSpot() {
  return (
    <Card labelledBy="spot" className="small-card">
      <h2 id="spot">How to spot it</h2>
      <ul className="spot-list">
        <li><strong>A steady, moving star.</strong> No blinking and no colored lights: those are planes.</li>
        <li><strong>Smooth and quick.</strong> It crosses the sky in a few minutes, faster than you’d expect.</li>
        <li><strong>It can vanish mid-sky.</strong> When it slides into Earth’s shadow it fades out in seconds.</li>
        <li><strong>No gear needed.</strong> Just your eyes, a few minutes early, facing the right way.</li>
      </ul>
    </Card>
  )
}



// MEET THE STATIONS

export function MeetStations({ country }) {
  return (
    <Card labelledBy="meet" className="small-card">
      <h2 id="meet">Meet the stations</h2>
      <ul className="meet-list">
        <li><Station id="iss" size={36} /><div><strong>ISS</strong><span>{unitText('Usually about 7 people live aboard, {420 km} up. It goes around Earth 16 times a day!', country)}</span></div></li>
        <li><Station id="tiangong" size={36} /><div><strong>Tiangong</strong><span>China’s space station, a little lower and smaller, usually with 3 astronauts.</span></div></li>
        <li><Station id="hubble" size={36} /><div><strong>Hubble</strong><span>The famous telescope. No crew, about the size of a school bus.</span></div></li>
      </ul>
      <p className="meet-fun">{unitText('They move about {8 km} every second', country)}: coast to coast across the US in about 10 minutes.</p>
    </Card>
  )
}
