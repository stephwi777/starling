import { Link, useNavigate } from 'react-router'
import { previousPath } from '../ScrollToTop.jsx'
import CircleArrow from '../ui/CircleArrow.jsx'
import './ToolTitle.css'



// BACK

export function goesBack(previous) {
  return previous === '/tools'
}

export function goBack(event, navigate, previous = previousPath()) {
  if (!goesBack(previous)) return

  event.preventDefault()
  navigate(-1)
}



// BACK ARROW

function BackArrow() {
  const navigate = useNavigate()

  return (
    <Link to="/tools" className="tool-back" aria-label="Back to Sky tools" onClick={event => goBack(event, navigate)}>
      <CircleArrow />
    </Link>
  )
}

export default BackArrow
