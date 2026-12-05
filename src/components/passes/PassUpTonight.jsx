import { Link } from 'react-router'
import IconWell from '../ui/IconWell.jsx'
import { Station } from './passIcons.jsx'



// ROW

export function PassRow({ pass }) {
  return (
    <li>
      <IconWell><Station id={pass.id} size={30} /></IconWell>
      <span className="row-text">
        <strong>{pass.station} flies over</strong>
        <small>{pass.time} · {pass.word}</small>
      </span>
    </li>
  )
}



// LINE

export function PassLine({ pass }) {
  const name = pass.station === 'ISS' ? 'The ISS' : pass.station

  return (
    <p className="up-pass">
      <Station id={pass.id} size={24} />
      <span>{name} flies over at {pass.time}. {pass.word}! <Link to="/tools/passes">See its path</Link></span>
    </p>
  )
}
