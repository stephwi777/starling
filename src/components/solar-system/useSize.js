import { useEffect, useState } from 'react'



// SIZE

function useSize(ref) {
  const [size, setSize] = useState({ width: 300, height: 300 })

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })

    watcher.observe(ref.current)

    return () => watcher.disconnect()
  }, [ref])

  return size
}

export default useSize
