// SAVE FILE

export function fileName(place, part) {
  const name = place.name.toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '')

  return `starling-almanac-${name || 'place'}-${part}.csv`
}

export function saveFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const link = document.createElement('a')

  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
