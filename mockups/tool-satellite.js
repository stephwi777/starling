// SETUP

const HOME = { lat: 38.627, lon: -90.199, timeZone: 'America/Chicago' }
const W = 1120
const H = 700
const METERS_PER_PIXEL = 1250
const R = 6378137
const REACH_MILES = 150
const HOUR = 3600000

const COLORS = { snow: [185, 173, 228], frost: [238, 240, 251], moon: [246, 234, 208] }
const GROUND = [17, 20, 58]
const LIGHTS = [232, 190, 120]

const PLACES = [
  { name: 'Hidden Lake', lat: 37.55, lon: -91.95, certified: true },
  { name: 'Prairie Star Reserve', lat: 40.2, lon: -88.9, certified: true },
  { name: 'Ozark Ridge Sanctuary', lat: 36.7, lon: -92.9, certified: true },
  { name: 'Cedar Bluff State Park', lat: 39.6, lon: -91.3, certified: false },
  { name: 'Shawnee Hills Overlook', lat: 37.5, lon: -88.9, certified: false },
  { name: 'Big River Viewpoint', lat: 38.1, lon: -90.75, certified: false },
]

const CITIES = [
  ['Kansas City', 39.1, -94.58], ['Columbia', 38.95, -92.33], ['Springfield', 37.21, -93.29],
  ['Springfield', 39.78, -89.65], ['Peoria', 40.69, -89.59], ['Indianapolis', 39.77, -86.16],
  ['Louisville', 38.25, -85.76], ['Evansville', 37.97, -87.57], ['Nashville', 36.16, -86.78], ['Tulsa', 36.15, -95.99],
]

const GRID = { lat0: 35, lat1: 42, lon0: -97, lon1: -83.5, step: 0.5 }

const state = { color: 'snow', look: 'smooth', timeline: 't1', frames: [], nowIndex: 0, tools: [] }



// MAP MATH

const rad = d => d * Math.PI / 180
const deg = r => r * 180 / Math.PI

function mercX(lon) { return R * rad(lon) }
function mercY(lat) { return R * Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2)) }

const CX = mercX(HOME.lon)
const CY = mercY(HOME.lat)
const BBOX = [CX - W / 2 * METERS_PER_PIXEL, CY - H / 2 * METERS_PER_PIXEL, CX + W / 2 * METERS_PER_PIXEL, CY + H / 2 * METERS_PER_PIXEL]

function toPixel(lat, lon) {
  return { x: (mercX(lon) - BBOX[0]) / METERS_PER_PIXEL, y: (BBOX[3] - mercY(lat)) / METERS_PER_PIXEL }
}

function lonAt(x) { return deg((BBOX[0] + x * METERS_PER_PIXEL) / R) }
function latAt(y) { return deg(2 * Math.atan(Math.exp((BBOX[3] - y * METERS_PER_PIXEL) / R)) - Math.PI / 2) }

function miles(a, b) {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

function compass(a, b) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat))
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon))
  const words = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
  return words[Math.round(((deg(Math.atan2(y, x)) + 360) % 360) / 45) % 8]
}

function ringPoints(crop) {
  const d = REACH_MILES / 3958.8
  const points = []

  for (let b = 0; b <= 360; b += 5) {
    const lat1 = rad(HOME.lat)
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(rad(b)))
    const lon2 = rad(HOME.lon) + Math.atan2(Math.sin(rad(b)) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2))
    const p = toPixel(deg(lat2), deg(lon2))
    points.push(`${(p.x - crop.x).toFixed(1)},${(p.y - crop.y).toFixed(1)}`)
  }

  return `M${points.join('L')}Z`
}



// SUN

function sunAltitude(ms, lat, lon) {
  const d = ms / 86400000 - 10957.5
  const g = rad(357.529 + 0.98560028 * d)
  const ecliptic = rad(280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g))
  const tilt = rad(23.439 - 0.00000036 * d)
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic))
  const dec = Math.asin(Math.sin(tilt) * Math.sin(ecliptic))
  const hourAngle = rad(((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lon) - ra
  return deg(Math.asin(Math.sin(rad(lat)) * Math.sin(dec) + Math.cos(rad(lat)) * Math.cos(dec) * Math.cos(hourAngle)))
}

function crossing(from, to, level, falling) {
  let before = sunAltitude(from, HOME.lat, HOME.lon)

  for (let t = from + 120000; t <= to; t += 120000) {
    const now = sunAltitude(t, HOME.lat, HOME.lon)
    if (falling ? before >= level && now < level : before < level && now >= level) return t
    before = now
  }

  return null
}

function tonight(now) {
  let start = now - 16 * HOUR

  while (true) {
    const sunset = crossing(start, start + 30 * HOUR, -0.833, true)
    const sunrise = crossing(sunset, sunset + 20 * HOUR, -0.833, false)

    if (sunrise > now) {
      const darkStart = crossing(sunset, sunrise, -18, true)
      const darkEnd = darkStart && crossing(darkStart, sunrise, -18, false)
      return { sunset, sunrise, darkStart, darkEnd }
    }

    start = sunrise
  }
}

function isDark(ms, place) {
  return sunAltitude(ms + HOUR / 2, place.lat, place.lon) < -18
}



// WORDS

function clock(ms, withMinutes = true) {
  const text = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: withMinutes ? '2-digit' : undefined, timeZone: HOME.timeZone }).format(ms)
  return text.replace(' AM', 'am').replace(' PM', 'pm').replace(':00', '')
}

function cloudWord(cover) {
  if (cover < 20) return 'Clear'
  if (cover < 40) return 'Mostly clear'
  if (cover < 70) return 'Partly cloudy'
  if (cover < 90) return 'Mostly cloudy'
  return 'Cloudy'
}



// DATA

function loadPixels(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      const canvas = new OffscreenCanvas(W, H)
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0, W, H)
      resolve(context.getImageData(0, 0, W, H).data)
    }
    image.onerror = reject
    image.src = url
  })
}

function wms(base, layer, time) {
  const query = new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: layer, styles: '', crs: 'EPSG:3857', bbox: BBOX.join(','), width: W, height: H, format: 'image/png', transparent: 'true' })
  if (time) query.set('time', time)
  return `${base}?${query}`
}

async function satelliteTimes() {
  const response = await fetch('https://nowcoast.noaa.gov/geoserver/satellite/goes_longwave_imagery/wms?service=WMS&request=GetCapabilities&version=1.3.0')
  const xml = new DOMParser().parseFromString(await response.text(), 'text/xml')
  const dimension = [...xml.getElementsByTagName('Dimension')].find(node => node.getAttribute('name') === 'time')
  return dimension.textContent.trim().split(',').map(text => Date.parse(text)).sort((a, b) => a - b)
}

async function loadGrid() {
  const lats = []
  const lons = []

  for (let lat = GRID.lat0; lat <= GRID.lat1; lat += GRID.step) {
    for (let lon = GRID.lon0; lon <= GRID.lon1; lon += GRID.step) {
      lats.push(lat)
      lons.push(lon)
    }
  }

  const key = `starling.mockup.grid.${Math.floor(Date.now() / HOUR)}`

  try {
    const saved = sessionStorage.getItem(key)
    if (saved) return JSON.parse(saved)
  } catch {}

  const query = `latitude=${lats.join(',')}&longitude=${lons.join(',')}&hourly=cloud_cover&forecast_hours=36&timeformat=unixtime&timezone=GMT`
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`)
  if (!response.ok) throw new Error('forecast')
  const points = await response.json()
  const grid = { times: points[0].hourly.time.map(t => t * 1000), cover: points.map(point => point.hourly.cloud_cover) }

  try {
    sessionStorage.setItem(key, JSON.stringify(grid))
  } catch {}

  return grid
}

function coverAt(grid, hour, lat, lon) {
  const columns = Math.round((GRID.lon1 - GRID.lon0) / GRID.step) + 1
  const rows = Math.round((GRID.lat1 - GRID.lat0) / GRID.step) + 1
  const fy = Math.min(Math.max((lat - GRID.lat0) / GRID.step, 0), rows - 1.001)
  const fx = Math.min(Math.max((lon - GRID.lon0) / GRID.step, 0), columns - 1.001)
  const r = Math.floor(fy)
  const c = Math.floor(fx)
  const tx = fx - c
  const ty = fy - r
  const at = (row, column) => grid.cover[row * columns + column][hour] ?? 0
  const top = at(r, c) + (at(r, c + 1) - at(r, c)) * tx
  const bottom = at(r + 1, c) + (at(r + 1, c + 1) - at(r + 1, c)) * tx
  return top + (bottom - top) * ty
}



// PICTURES

function groundFrom(pixels) {
  const ground = new Uint8ClampedArray(W * H * 3)

  for (let i = 0; i < W * H; i++) {
    const light = Math.min(1, (Math.max(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]) / 255) ** 1.3 * 1.2) * 0.8

    for (let k = 0; k < 3; k++) ground[i * 3 + k] = GROUND[k] + (LIGHTS[k] - GROUND[k]) * light
  }

  return ground
}

function cloudsFromSatellite(pixels) {
  const clouds = new Uint8ClampedArray(W * H)

  for (let i = 0; i < W * H; i++) {
    if (pixels[i * 4 + 3] === 0) continue
    const t = Math.min(Math.max((pixels[i * 4] / 255 - 0.45) / 0.4, 0), 1)
    clouds[i] = t * t * (3 - 2 * t) * 255
  }

  return clouds
}

function coverField(grid, hour) {
  const field = new Uint8ClampedArray(W * H)
  const lons = Array.from({ length: W }, (_, x) => lonAt(x + 0.5))

  for (let y = 0; y < H; y++) {
    const lat = latAt(y + 0.5)
    for (let x = 0; x < W; x += 4) {
      const value = coverAt(grid, hour, lat, lons[x])
      for (let k = x; k < Math.min(x + 4, W); k++) field[y * W + k] = value
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    blur(field, 1, H, W, 18)
    blur(field, W, W, H, 18)
  }

  return field
}

function blur(field, stride, lines, length, radius) {
  const lineStride = stride === 1 ? W : 1
  const copy = new Float32Array(length)

  for (let line = 0; line < lines; line++) {
    const start = line * lineStride
    for (let i = 0; i < length; i++) copy[i] = field[start + i * stride]

    let sum = 0
    for (let i = -radius; i <= radius; i++) sum += copy[Math.min(Math.max(i, 0), length - 1)]

    for (let i = 0; i < length; i++) {
      field[start + i * stride] = sum / (2 * radius + 1)
      sum += copy[Math.min(i + radius + 1, length - 1)] - copy[Math.max(i - radius, 0)]
    }
  }
}

const smooth = (a, b, v) => {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

function forecastAlpha(cover, x, y, look) {
  if (look === 'steps') return 0.3 * smooth(37, 43, cover) + 0.26 * smooth(67, 73, cover) + 0.26 * smooth(87, 93, cover)

  const alpha = Math.max(0, (cover - 15) / 85) ** 1.1 * 0.85
  if (look === 'lines' && alpha > 0.04) return (x - y + 4000) % 11 < 2 ? Math.min(1, alpha + 0.18) : alpha * 0.78
  return alpha
}

function frameFor(index) {
  const frame = state.frames[index]
  if (frame.kind === 'forecast' && !frame.field) frame.field = coverField(state.grid, frame.hour)
  return frame
}

function paint(canvas, frame, crop, color = state.color, look = state.look) {
  canvas.width = crop.w
  canvas.height = crop.h
  const context = canvas.getContext('2d')
  const image = context.createImageData(crop.w, crop.h)
  const out = image.data
  const tint = COLORS[color]

  for (let y = 0; y < crop.h; y++) {
    for (let x = 0; x < crop.w; x++) {
      const sx = crop.x + x
      const sy = crop.y + y
      const i = sy * W + sx
      const o = (y * crop.w + x) * 4
      const alpha = !frame ? 0 : frame.kind === 'satellite' ? frame.clouds[i] / 255 * 0.92 : forecastAlpha(frame.field[i], sx, sy, look)

      for (let k = 0; k < 3; k++) out[o + k] = state.ground[i * 3 + k] + (tint[k] - state.ground[i * 3 + k]) * alpha
      out[o + 3] = 255
    }
  }

  context.putImageData(image, 0, 0)
}



// ANSWER

function clearRuns(place) {
  const hours = state.grid.times.map((time, hour) => ({ time, hour })).filter(({ time }) => time >= state.night.sunset - HOUR && time < state.night.sunrise && isDark(time, place))
  const runs = []
  let run = null

  hours.forEach(({ time, hour }, i) => {
    const clear = coverAt(state.grid, hour, place.lat, place.lon) < 40
    if (clear && !run) run = { from: time, to: time + HOUR, first: i === 0 }
    if (clear) run.to = time + HOUR
    if ((!clear || i === hours.length - 1) && run) {
      run.last = clear && i === hours.length - 1
      runs.push(run)
      run = null
    }
  })

  return { hours, runs }
}

function answer() {
  if (!state.grid) return { line: 'We couldn’t get the cloud forecast just now.' }

  const { hours, runs } = clearRuns(HOME)
  if (!hours.length) return { line: 'It doesn’t get fully dark tonight.' }

  const longest = runs.reduce((best, run) => (!best || run.to - run.from > best.to - best.from ? run : best), null)

  if (longest?.first && longest.last) return { line: 'Clear skies here all night!' }
  if (longest?.first) return { line: `Clear here until about ${clock(longest.to)}, then clouds move in.` }
  if (longest?.last) return { line: `Clouds should clear here around ${clock(longest.from)}.` }
  if (longest) return { line: `Clear here from about ${clock(longest.from)} to ${clock(longest.to)}.` }

  const best = clearPlaces()[0]
  if (!best) return { line: `Cloudy here and within ${REACH_MILES} miles all night. Maybe tomorrow?`, tomorrow: true }

  return {
    line: `Cloudy here all night. Clear and dark at ${best.name}, ${Math.round(best.miles)} miles ${best.direction}, from ${clock(best.run.from)}.`,
    note: best.certified ? '' : 'Check it’s open at night before you go.',
    place: best,
  }
}

function clearPlaces() {
  return PLACES
    .map(place => ({ ...place, miles: miles(HOME, place), direction: compass(HOME, place), run: clearRuns(place).runs.find(run => run.to - run.from >= 2 * HOUR) }))
    .filter(place => place.miles <= REACH_MILES && place.run)
    .sort((a, b) => b.certified - a.certified || a.miles - b.miles)
}

function directions(place) {
  return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`
}



// TOOL

function makeTool(holder, crop) {
  const root = document.getElementById('tool').content.firstElementChild.cloneNode(true)
  holder.append(root)
  const tool = { root, crop, index: state.nowIndex, timer: null }
  const map = root.querySelector('.map')
  map.querySelector('svg').setAttribute('viewBox', `0 0 ${crop.w} ${crop.h}`)
  map.querySelector('.ring').setAttribute('d', ringPoints(crop))
  map.querySelector('canvas').style.aspectRatio = `${crop.w} / ${crop.h}`

  const place = (lat, lon) => {
    const p = toPixel(lat, lon)
    return { left: `${(p.x - crop.x) / crop.w * 100}%`, top: `${(p.y - crop.y) / crop.h * 100}%`, side: (p.x - crop.x) / crop.w > 0.6 ? 'left' : '', inside: p.x > crop.x + 20 && p.x < crop.x + crop.w - 20 && p.y > crop.y + 12 && p.y < crop.y + crop.h - 12 }
  }

  const pins = root.querySelector('.pins')
  CITIES.forEach(([name, lat, lon]) => {
    const at = place(lat, lon)
    if (!at.inside) return
    pins.insertAdjacentHTML('beforeend', `<span class="city" aria-hidden="true" style="left:${at.left};top:${at.top}">${name}</span>`)
  })

  const homeAt = place(HOME.lat, HOME.lon)
  pins.insertAdjacentHTML('beforeend', `<span class="pin home" style="left:${homeAt.left};top:${homeAt.top}"><svg viewBox="-12 -12 24 24"><circle class="mark" r="8"/></svg>Home</span>`)

  tool.placePins = PLACES.map(p => {
    const at = place(p.lat, p.lon)
    if (!at.inside) return null
    const shape = p.certified ? '<path class="mark" d="M0-10 2.9-3.1 9.5-3.1 4.3 1.2 6.2 8.1 0 4 -6.2 8.1 -4.3 1.2 -9.5-3.1 -2.9-3.1Z"/>' : '<circle class="mark" r="7"/>'
    pins.insertAdjacentHTML('beforeend', `<span class="pin ${at.side}" style="left:${at.left};top:${at.top}"><svg viewBox="-12 -12 24 24">${shape}</svg><span class="name">${p.name}</span><span class="tag" hidden>clear</span></span>`)
    return { place: p, node: pins.lastElementChild }
  }).filter(Boolean)

  root.querySelector('.clouds').addEventListener('click', event => {
    const on = event.currentTarget.getAttribute('aria-pressed') !== 'true'
    event.currentTarget.setAttribute('aria-pressed', on)
    root.classList.toggle('clouds-off', !on)
    draw(tool)
  })

  const slider = root.querySelector('input')
  slider.min = state.frames[0].time
  slider.max = state.frames.at(-1).time
  slider.step = 60000
  slider.addEventListener('input', () => show(tool, nearestFrame(Number(slider.value))))
  slider.addEventListener('keydown', event => {
    const moves = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -4, PageUp: 4 }
    if (event.key === 'Home') show(tool, 0)
    else if (event.key === 'End') show(tool, state.frames.length - 1)
    else if (moves[event.key]) show(tool, tool.index + moves[event.key])
    else return
    event.preventDefault()
  })

  root.querySelector('.earlier').addEventListener('click', () => show(tool, tool.index - 1))
  root.querySelector('.later').addEventListener('click', () => show(tool, tool.index + 1))
  root.querySelector('.play').addEventListener('click', () => (tool.timer ? stop(tool) : play(tool)))

  buildRuler(tool)
  fillAnswer(tool)
  fillTable(tool)
  state.tools.push(tool)
  show(tool, state.nowIndex)
}

function nearestFrame(time) {
  return state.frames.reduce((best, frame, i) => (Math.abs(frame.time - time) < Math.abs(state.frames[best].time - time) ? i : best), 0)
}

function show(tool, index) {
  tool.index = Math.min(Math.max(index, 0), state.frames.length - 1)
  draw(tool)
}

function draw(tool) {
  const frame = state.frames[tool.index]
  const on = !tool.root.classList.contains('clouds-off')
  paint(tool.root.querySelector('canvas'), on ? frameFor(tool.index) : null, tool.crop)

  const ago = Math.round((Date.now() - frame.time) / 60000)
  const when = frame.kind === 'satellite' ? `${clock(frame.time)}` : clock(frame.time, false)
  const detail = frame.kind === 'forecast' ? 'forecast' : tool.index === state.nowIndex ? `latest satellite picture, ${ago} minutes ago` : `satellite, ${Math.round(ago / 60 * 10) / 10} hours ago`
  const readout = tool.root.querySelector('.readout')
  readout.innerHTML = `${when} <small>${detail}</small>`

  const slider = tool.root.querySelector('input')
  slider.value = frame.time
  slider.setAttribute('aria-valuetext', `${when}, ${detail}`)

  const corner = tool.root.querySelector('.corner')
  corner.textContent = `${frame.kind === 'satellite' ? 'Satellite' : 'Forecast'} · ${when}`
  corner.classList.toggle('forecast', frame.kind === 'forecast')

  tool.placePins.forEach(({ place, node }) => {
    const clear = on && isClearAt(frame, place)
    node.classList.toggle('clear', clear)
    node.querySelector('.tag').hidden = !clear
  })
}

function isClearAt(frame, place) {
  if (frame.kind === 'forecast') return coverAt(state.grid, frame.hour, place.lat, place.lon) < 40
  const p = toPixel(place.lat, place.lon)
  let sum = 0
  let count = 0
  for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) {
    sum += frame.clouds[Math.round(p.y + dy) * W + Math.round(p.x + dx)] ?? 0
    count++
  }
  return sum / count / 255 < 0.25
}

function play(tool) {
  if (tool.index >= state.nowIndex) show(tool, 0)
  tool.root.querySelector('.play span').textContent = 'Pause'
  tool.root.querySelector('.play svg').innerHTML = '<path d="M3 2h4v12H3zM9 2h4v12H9z"/>'
  tool.timer = setInterval(() => {
    if (tool.index >= state.nowIndex) return stop(tool)
    show(tool, tool.index + 1)
  }, 450)
}

function stop(tool) {
  clearInterval(tool.timer)
  tool.timer = null
  tool.root.querySelector('.play span').textContent = 'Play'
  tool.root.querySelector('.play svg').innerHTML = '<path d="M4 2l10 6-10 6Z"/>'
}

function buildRuler(tool) {
  const start = state.frames[0].time
  const end = state.frames.at(-1).time
  const at = time => `${Math.min(Math.max((time - start) / (end - start), 0), 1) * 100}%`
  const { sunset, sunrise, darkStart, darkEnd } = state.night
  const track = tool.root.querySelector('.track')
  const span = (from, to, name) => `<i class="${name}" style="left:${at(from)};right:calc(100% - ${at(to)})"></i>`

  track.innerHTML = span(sunset, sunrise, 'twilight') + (darkStart ? span(darkStart, darkEnd, 'dark') : '')

  const marks = tool.root.querySelector('.marks')
  const nowTime = state.frames[state.nowIndex].time
  let html = `<span class="now" style="left:${at(nowTime)}">Now</span>`
  const firstHour = Math.ceil(start / HOUR) * HOUR

  for (let t = firstHour; t <= end; t += HOUR) {
    const hourOfDay = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: HOME.timeZone }).format(t))
    if (hourOfDay % 3 !== 0 || Math.abs(t - nowTime) < 1.2 * HOUR) continue
    html += `<span class="${hourOfDay % 6 === 0 ? '' : 'minor'}" style="left:${at(t)}">${clock(t, false)}</span>`
  }

  html += `<span class="part" style="left:${at((start + nowTime) / 2)}">Satellite</span>`
  html += `<span class="part" style="left:${at((nowTime + end) / 2)}">Forecast</span>`
  marks.innerHTML = html
  tool.root.querySelector('.ruler').insertAdjacentHTML('afterbegin', `<span class="now-line" style="left:calc(14px + (100% - 28px) * ${parseFloat(at(nowTime)) / 100})"></span>`)
}

function fillAnswer(tool) {
  const result = answer()
  const box = tool.root.querySelector('.answer')
  box.querySelector('.answer-line').textContent = result.line
  box.querySelector('.answer-note').hidden = !result.note
  box.querySelector('.answer-note').textContent = result.note ?? ''
  const link = box.querySelector('.press')
  link.hidden = !result.place
  if (result.place) link.href = directions(result.place)
  box.querySelector('.soft-link').hidden = !result.tomorrow
}

function fillTable(tool) {
  if (!state.grid) return

  const hours = state.grid.times.map((time, hour) => ({ time, hour })).filter(({ time }) => time >= state.night.sunset - HOUR && time < state.night.sunrise)
  tool.root.querySelector('.hours').innerHTML = hours.map(({ time, hour }) => {
    const cover = Math.round(coverAt(state.grid, hour, HOME.lat, HOME.lon))
    return `<li><strong>${clock(time, false)}</strong>${cloudWord(cover)}<small>${cover}%${isDark(time, HOME) ? '' : ' · twilight'}</small></li>`
  }).join('')

  const places = clearPlaces().slice(0, 3)
  tool.root.querySelector('.places').innerHTML = places.length
    ? places.map(p => `<li><strong>${p.name}</strong><span>${Math.round(p.miles)} miles ${p.direction}</span><span>Clear ${clock(p.run.from, false)}–${clock(p.run.to, false)}</span><a class="soft-link" href="${directions(p)}">Directions</a><small>${p.certified ? 'Certified dark-sky place' : 'Public spot. Check it’s open at night before you go.'}</small></li>`).join('')
    : '<li>None are forecast clear tonight.</li>'
}



// OPTIONS

function mixedForecast() {
  const spread = state.grid.times.map((_, hour) => {
    const values = state.grid.cover.map(point => point[hour] ?? 0)
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length
    return values.reduce((sum, v) => sum + (v - mean) ** 2, 0)
  })
  const hour = spread.indexOf(Math.max(...spread))
  return { kind: 'forecast', time: state.grid.times[hour], hour, field: coverField(state.grid, hour) }
}

function fillOptions() {
  const crop = { x: W / 2 - 280, y: H / 2 - 175, w: 560, h: 350 }
  const latest = frameFor(state.nowIndex)
  const names = { snow: '1 Snow (lavender)', frost: '2 Frost (white)', moon: '3 Moon cream' }
  const looks = { smooth: ['A Smooth', 'Like the satellite, only blurrier'], lines: ['B Faint lines', 'A light diagonal pattern says "not a photo"'], steps: ['C Flat steps', 'Three flat bands: partly, mostly, fully cloudy'] }

  document.getElementById('colors').innerHTML = Object.entries(names).map(([key, name]) => `<figure><canvas data-color="${key}"></canvas><figcaption>${name}<small>Satellite · ${clock(latest.time)}</small></figcaption></figure>`).join('')
  document.querySelectorAll('#colors canvas').forEach(canvas => paint(canvas, latest, crop, canvas.dataset.color))

  const looksBox = document.getElementById('looks')
  if (!state.grid) return looksBox.textContent = 'No forecast hours loaded.'
  const forecast = state.mixedFrame ??= mixedForecast()
  const day = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: HOME.timeZone }).format(forecast.time)
  looksBox.innerHTML = Object.entries(looks).map(([key, [name, note]]) => `<figure><canvas data-look="${key}"></canvas><figcaption>${name}<small>${note}. Forecast · ${day} ${clock(forecast.time, false)}</small></figcaption></figure>`).join('')
  looksBox.querySelectorAll('canvas').forEach(canvas => paint(canvas, forecast, { x: 0, y: 0, w: W, h: H }, state.color, canvas.dataset.look))
}



// START

async function start() {
  const status = document.getElementById('status')

  try {
    const [times, base, grid] = await Promise.all([
      satelliteTimes(),
      loadPixels(wms('https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi', 'VIIRS_Black_Marble', '2016-01-01')),
      loadGrid().catch(() => null),
    ])

    state.ground = groundFrom(base)
    state.grid = grid
    state.night = tonight(Date.now())

    const latest = times.at(-1)
    const picked = Array.from({ length: 13 }, (_, k) => times.reduce((best, t) => (Math.abs(t - (latest - (12 - k) * 15 * 60000)) < Math.abs(best - (latest - (12 - k) * 15 * 60000)) ? t : best)))
    const pictures = await Promise.all(picked.map(time => loadPixels(wms('https://nowcoast.noaa.gov/geoserver/satellite/wms', 'goes_longwave_imagery', new Date(time).toISOString()))))

    state.frames = picked.map((time, i) => ({ kind: 'satellite', time, clouds: cloudsFromSatellite(pictures[i]) }))
    state.nowIndex = state.frames.length - 1

    if (grid) {
      grid.times.forEach((time, hour) => {
        if (time > latest && time <= state.night.sunrise + HOUR) state.frames.push({ kind: 'forecast', time, hour })
      })
    }

    makeTool(document.getElementById('wide'), { x: 0, y: 0, w: W, h: H })
    makeTool(document.getElementById('narrow'), { x: W / 2 - 296, y: 0, w: 592, h: H })
    fillOptions()
    status.textContent = grid ? '' : 'The forecast didn’t load, so only the satellite part works.'
  } catch (error) {
    status.textContent = `Something didn’t load (${error.message}). Try reloading.`
  }
}

document.getElementById('switches').addEventListener('change', event => {
  state[event.target.name] = event.target.value
  state.tools.forEach(tool => {
    tool.root.querySelector('.timeline').className = `timeline card ${state.timeline}`
    draw(tool)
  })
  if (state.frames.length) fillOptions()
})

start()
