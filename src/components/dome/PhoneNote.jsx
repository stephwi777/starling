import qrSvg from './phoneQr.svg?raw'
import './Follow.css'



// NOTE

function PhoneNote() {
  return (
    <div className="follow-note">
      <span className="follow-qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qrSvg }} />
      <div>
        <strong>This one’s made for your phone.</strong>
        <p>Open this page there to point it at the sky. Here, drag to look around.</p>
        <p className="follow-address">stephwi777.github.io/starling/tools/phone</p>
      </div>
    </div>
  )
}

export default PhoneNote
