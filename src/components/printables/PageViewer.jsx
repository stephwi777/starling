import { useEffect, useRef } from 'react'
import CloseButton from '../ui/CloseButton.jsx'



// PAGE VIEWER

function PageViewer({ page, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const box = dialog.current

    if (page && !box.open) box.showModal()
    if (!page && box.open) box.close()
  }, [page])

  function closeOnBackdrop(event) {
    if (event.target === dialog.current) dialog.current.close()
  }

  return (
    <dialog ref={dialog} className="print-viewer" aria-labelledby="print-viewer-title" onClose={onClose} onClick={closeOnBackdrop}>
      {page && (
        <div className="print-viewer-inner">
          <div className="print-viewer-head">
            <h2 id="print-viewer-title">{page.title}</h2>
            <CloseButton onClick={() => dialog.current.close()} />
          </div>
          <div className="print-viewer-page">{page.sheet}</div>
        </div>
      )}
    </dialog>
  )
}

export default PageViewer
