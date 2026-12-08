import { CalendarIcon } from './icons.jsx'
import './ui.css'



// DATE INPUT

function DateInput(props) {
  return (
    <span className="date-input">
      <input type="date" {...props} />
      <CalendarIcon />
    </span>
  )
}

export default DateInput
