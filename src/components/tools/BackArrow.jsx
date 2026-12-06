import { Link } from 'react-router'
import './ToolTitle.css'



// BACK ARROW

function BackArrow({ onClick }) {
  return (
    <Link to="/tools" className="tool-back" aria-label="Back to Sky tools" onClick={onClick}>
      <svg viewBox="0 0 30 30" width="34" height="34" aria-hidden="true">
        <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d="M20 15 H10 M14.5 10.5 L10 15 L14.5 19.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  )
}

export default BackArrow
