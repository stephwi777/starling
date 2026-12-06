import { useNavigate } from 'react-router'
import { previousPath } from '../ScrollToTop.jsx'
import BackArrow from './BackArrow.jsx'
import './ToolTitle.css'



// BACK

export function goesBack(previous) {
  return previous === '/tools'
}



// TOOL TITLE

function ToolTitle({ children }) {
  const navigate = useNavigate()

  function back(event) {
    if (!goesBack(previousPath())) return

    event.preventDefault()
    navigate(-1)
  }

  return (
    <div className="tool-title">
      <BackArrow onClick={back} />
      <h1>{children}</h1>
    </div>
  )
}

export default ToolTitle
