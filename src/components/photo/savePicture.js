import { LABEL_KINDS, savedSpot } from '../../sky/photo/labels.js'



// SETTINGS

const LINE_COLOR = '#55bcab'
const GLOW_COLOR = '#0d0f28'
const MARK_COLOR = 'rgba(246, 234, 208, 0.85)'
const MAX_AREA = 16777216
const FILE_NAME = 'starling-photo.jpg'



// DRAWING

function drawLines(context, contents, ratio, width) {
  context.save()
  context.scale(ratio, ratio)
  context.strokeStyle = LINE_COLOR
  context.lineWidth = (width * 0.0025) / ratio
  context.lineCap = 'round'

  for (const shape of contents.shapes) {
    for (const path of shape.paths) context.stroke(new Path2D(path))
  }

  context.restore()
}

function drawLabels(context, contents, kept, shownWidth) {
  const { width, height } = context.canvas

  context.save()
  context.textBaseline = 'middle'
  context.shadowColor = GLOW_COLOR
  context.shadowBlur = width * 0.006

  for (const label of contents.labels) {
    if (!kept.has(label.id)) continue

    const { x, y, size, align } = savedSpot(kept.get(label.id), width, height, shownWidth)
    const look = LABEL_KINDS[label.kind]
    context.fillStyle = look.color
    context.font = `${look.weight} ${Math.round(size)}px Nunito, sans-serif`
    context.textAlign = align
    context.fillText(label.text, x, y)
  }

  context.restore()
}

function drawMark(context, width, height) {
  context.textAlign = 'right'
  context.textBaseline = 'alphabetic'
  context.fillStyle = MARK_COLOR
  context.font = `600 ${Math.round(width * 0.017)}px Fraunces, serif`
  context.fillText('✦ Starling', width - width * 0.0225, height - width * 0.025)
}



// SHARING

function jpegOf(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/jpeg', 0.92)
  })
}

async function share(file) {
  try {
    await navigator.share({ files: [file] })

    return true
  } catch (error) {
    return error.name === 'AbortError'
  }
}

function download(file) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = FILE_NAME
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}



// MAIN CONTENT

export async function savePicture({ photo, scale, contents, kept, shownWidth }) {
  const fit = Math.min(1, Math.sqrt(MAX_AREA / (photo.naturalWidth * photo.naturalHeight)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(photo.naturalWidth * fit)
  canvas.height = Math.round(photo.naturalHeight * fit)

  const context = canvas.getContext('2d')
  context.drawImage(photo, 0, 0, canvas.width, canvas.height)
  drawLines(context, contents, fit / scale, canvas.width)
  drawLabels(context, contents, kept, shownWidth)
  drawMark(context, canvas.width, canvas.height)

  const file = new File([await jpegOf(canvas)], FILE_NAME, { type: 'image/jpeg' })

  if (navigator.canShare?.({ files: [file] }) && (await share(file))) return 'shared'

  download(file)

  return 'downloaded'
}
