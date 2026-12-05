// SETTINGS

const CARD = 80



// READING

function valueOf(text) {
  const trimmed = text.trim()

  if (trimmed.startsWith("'")) {
    const end = trimmed.indexOf("'", 1)
    return trimmed.slice(1, end).trim()
  }

  const raw = trimmed.split('/')[0].trim()
  const number = Number(raw)

  return raw !== '' && Number.isFinite(number) ? number : raw
}

export function readHeader(bytes) {
  const text = new TextDecoder('ascii').decode(bytes)
  const header = {}

  for (let start = 0; start + CARD <= text.length; start += CARD) {
    const card = text.slice(start, start + CARD)
    const key = card.slice(0, 8).trim()

    if (key === 'END') break

    if (card.slice(8, 10) === '= ') {
      header[key] = valueOf(card.slice(10))
    }
  }

  return header
}
