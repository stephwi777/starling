// SIZE

export function fitSize(width, height, longest = 2000) {
  const scale = Math.min(1, longest / Math.max(width, height))

  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
    scale,
  }
}



// SHRINKING

export async function shrinkPhoto(file) {
  let bitmap

  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('notphoto')
  }

  const { width, height, scale } = fitSize(bitmap.width, bitmap.height)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))

  return { blob, width, height, scale }
}
