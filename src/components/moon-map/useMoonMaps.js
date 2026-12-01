import { useEffect, useState } from 'react'



// SETTINGS

const FOLDER = `${import.meta.env.BASE_URL}moon-map/`



// IMAGES

function readImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => {
      const canvas = document.createElement('canvas')

      canvas.width = image.width
      canvas.height = image.height

      const context = canvas.getContext('2d', { willReadFrequently: true })

      context.drawImage(image, 0, 0)
      resolve({ width: image.width, height: image.height, data: context.getImageData(0, 0, image.width, image.height).data })
    }

    image.onerror = reject
    image.src = src
  })
}



// MOON MAPS

function useMoonMaps() {
  const [maps, setMaps] = useState(null)

  useEffect(() => {
    let live = true

    Promise.all([readImage(`${FOLDER}lroc_color_2k.jpg`), readImage(`${FOLDER}ldem_3_8bit.jpg`)])
      .then(([color, height]) => live && setMaps({ color, height }))
      .catch(() => live && setMaps('missing'))

    return () => {
      live = false
    }
  }, [])

  return maps
}

export default useMoonMaps
