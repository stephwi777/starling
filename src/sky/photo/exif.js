// SETTINGS

const EXIF_POINTER = 0x8769
const TAKEN = 0x9003
const OFFSET = 0x9011
const FOCAL35 = 0xa405

const NOTHING = { taken: null, offset: null, focal35: null }



// READING

function textAt(view, start, count) {
  if (start < 0 || count < 1 || start + count > view.byteLength) return null

  let text = ''

  for (let i = 0; i < count; i += 1) {
    const code = view.getUint8(start + i)
    if (code === 0) break
    text += String.fromCharCode(code)
  }

  return text
}

function valueOf(view, tiff, little, entry) {
  const type = view.getUint16(entry + 2, little)
  const count = view.getUint32(entry + 4, little)

  if (type === 3) return view.getUint16(entry + 8, little)
  if (type === 4) return view.getUint32(entry + 8, little)

  if (type === 2) {
    const start = count > 4 ? tiff + view.getUint32(entry + 8, little) : entry + 8
    return textAt(view, start, count)
  }

  return null
}

function entriesOf(view, tiff, little, ifd) {
  const found = {}
  const start = tiff + ifd

  if (start < 0 || start + 2 > view.byteLength) return found

  const count = view.getUint16(start, little)

  for (let i = 0; i < count; i += 1) {
    const entry = start + 2 + i * 12
    if (entry + 12 > view.byteLength) break

    const tag = view.getUint16(entry, little)
    if (tag === EXIF_POINTER || tag === TAKEN || tag === OFFSET || tag === FOCAL35) {
      found[tag] = valueOf(view, tiff, little, entry)
    }
  }

  return found
}

function findExifSegment(view) {
  let at = 2

  while (at + 4 <= view.byteLength) {
    if (view.getUint8(at) !== 0xff) return null

    const marker = view.getUint8(at + 1)
    const length = view.getUint16(at + 2)

    if (marker === 0xda || marker === 0xd9) return null

    if (marker === 0xe1 && textAt(view, at + 4, 4) === 'Exif') {
      return at + 10
    }

    at += 2 + length
  }

  return null
}

export function readExif(buffer) {
  try {
    const view = new DataView(buffer)

    if (view.byteLength < 12 || view.getUint16(0) !== 0xffd8) return { ...NOTHING }

    const tiff = findExifSegment(view)
    if (tiff === null || tiff + 8 > view.byteLength) return { ...NOTHING }

    const little = view.getUint16(tiff) === 0x4949
    const ifd0 = entriesOf(view, tiff, little, view.getUint32(tiff + 4, little))

    if (typeof ifd0[EXIF_POINTER] !== 'number') return { ...NOTHING }

    const exif = entriesOf(view, tiff, little, ifd0[EXIF_POINTER])

    return {
      taken: typeof exif[TAKEN] === 'string' ? exif[TAKEN] : null,
      offset: typeof exif[OFFSET] === 'string' ? exif[OFFSET] : null,
      focal35: typeof exif[FOCAL35] === 'number' ? exif[FOCAL35] : null,
    }
  } catch {
    return { ...NOTHING }
  }
}



// TIME

function zoneOffsetMinutes(utcMs, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(utcMs))

  const get = (type) => Number(parts.find((p) => p.type === type).value)
  const asIfUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))

  return (asIfUtc - Math.floor(utcMs / 1000) * 1000) / 60000
}

export function takenAt(exif, timeZone) {
  const match = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(exif.taken || '')
  if (!match) return null

  const [year, month, day, hour, minute, second] = match.slice(1).map(Number)
  const wallMs = Date.UTC(year, month - 1, day, hour, minute, second)

  const offsetMatch = /^([+-])(\d{2}):(\d{2})$/.exec(exif.offset || '')

  if (offsetMatch) {
    const sign = offsetMatch[1] === '-' ? -1 : 1
    const minutes = sign * (Number(offsetMatch[2]) * 60 + Number(offsetMatch[3]))
    return new Date(wallMs - minutes * 60000)
  }

  if (!timeZone) return null

  try {
    const firstGuess = wallMs - zoneOffsetMinutes(wallMs, timeZone) * 60000
    return new Date(wallMs - zoneOffsetMinutes(firstGuess, timeZone) * 60000)
  } catch {
    return null
  }
}



// LENS

export function widthHint(focal35) {
  if (!focal35) return null

  const fov = (2 * Math.atan(36 / (2 * focal35)) * 180) / Math.PI

  return { lower: Math.floor(fov * 0.5), upper: Math.ceil(fov * 1.3) }
}
