import { useEffect, useRef, useState } from 'react'
import { paintBackground } from '../../sky/dome/background.js'
import { buildDrawList } from '../../sky/dome/drawList.js'
import { camera } from '../../sky/dome/view.js'
import { groundShapes } from '../../sky/dome/groundShapes.js'
import { hexToRgb } from '../../sky/dome/skyColors.js'
import { coast, dragView, flingSpeed, isTap, keyView, pickAtCenter, zoomAt } from './gestures.js'
import { iconImage, zoomsIn } from './iconImages.js'
import { loadMilkyWay, milkyWayColor, stopWaiting } from './milkyWayTexture.js'
import { horizonLine, labelFont, paintDome } from './paintDome.js'
import PlanetZoom from './PlanetZoom.jsx'
import './DomeCanvas.css'



// SETTINGS

const STEP = 3
const DAYTIME = -0.8
const LINE_PIXELS = 16
const ENTER_REACH = 60
const ZOOM_MARGIN = 100
const WHEEL = 0.0012
const LONGEST_FRAME = 32
const SAMPLES = 8

const TOKENS = [
  ...['clear', 'moonlit', 'dusk', 'dawn', 'day'].flatMap(name => [`--${name}-top`, `--${name}-middle`, `--${name}-low`]),
  '--lilac', '--snow-shade', '--far-hills', '--ink', '--teal', '--mist', '--frost', '--bronze', '--beak', '--snow', '--zenith', '--moon',
  '--star-icy', '--star-blue', '--star-cream', '--star-warm', '--star-orange', '--star-red',
]



// TOKENS

function readTokens() {
  const style = getComputedStyle(document.documentElement)

  return Object.fromEntries(TOKENS.map(name => [name, style.getPropertyValue(name).trim()]))
}

function sameTokens(a, b) {
  return TOKENS.every(name => a[name] === b[name])
}

function useTokens() {
  const [tokens, setTokens] = useState(readTokens)

  useEffect(() => {
    const watcher = new MutationObserver(() => {
      const next = readTokens()

      setTokens(current => sameTokens(current, next) ? current : next)
    })

    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-light', 'class', 'style'] })

    return () => watcher.disconnect()
  }, [])

  return tokens
}



// SIZE

function useSize(ref) {
  const [size, setSize] = useState([0, 0])

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setSize([Math.floor(entry.contentRect.width), Math.floor(entry.contentRect.height)]))

    watcher.observe(ref.current)

    return () => watcher.disconnect()
  }, [ref])

  return size
}



// HELPERS

function motionOff() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('still')
}

function midpoint(points, rect) {
  return [(points[0][0] + points[1][0]) / 2 - rect.left, (points[0][1] + points[1][1]) / 2 - rect.top]
}

function nearest(hits, x, y) {
  const distance = hit => Math.hypot(hit.x - x, hit.y - y)

  return hits
    .filter(hit => distance(hit) < hit.r)
    .sort((a, b) => distance(a) - distance(b))[0] ?? null
}

function withoutStars(list) {
  const star = item => item.kind === 'star' || item.kind === 'faint'

  return {
    ...list,
    stars: [],
    labels: list.labels.filter(label => label.style !== 'star'),
    hits: list.hits.filter(hit => !star(hit.item)),
  }
}

function besideZooms(labels, zooms) {
  return labels.map(label => {
    const body = label.style === 'planet' && zooms.find(zoom => zoom.item.name === label.text)

    return body ? { ...label, x: Math.max(label.x, body.x + body.radiusPx + 8) } : label
  })
}

function nearCanvas(body, width, height) {
  const reach = body.radiusPx + ZOOM_MARGIN

  return body.x + reach > 0 && body.x - reach < width && body.y + reach > 0 && body.y - reach < height
}

function sameZooms(a, b) {
  return a.length === b.length && a.every((zoom, i) => zoom.item === b[i].item && zoom.x === b[i].x && zoom.y === b[i].y && zoom.radiusPx === b[i].radiusPx)
}



// DOME CANVAS

function DomeCanvas({ view, onView, sky, prepared, layers, selected, onPick, onHits, pickCenter, label, latitude, morning }) {
  const box = useRef(null)
  const canvas = useRef(null)
  const hits = useRef([])
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const viewNow = useRef(view)
  const onViewNow = useRef(onView)
  const onHitsNow = useRef(onHits)
  const coasting = useRef(0)
  const sent = useRef(new WeakSet())
  const samples = useRef([])
  const [width, height] = useSize(box)
  const tokens = useTokens()
  const [loaded, setLoaded] = useState(0)
  const [zooms, setZooms] = useState([])

  useEffect(() => {
    if (!sent.current.has(view)) viewNow.current = view

    onViewNow.current = onView
    onHitsNow.current = onHits
  }, [view, onView, onHits])

  useEffect(() => {
    let live = true

    const ready = () => live && setLoaded(n => n + 1)

    document.fonts?.ready.then(ready)
    loadMilkyWay(ready)

    return () => {
      live = false
      stopWaiting(ready)
    }
  }, [])


  // DRAWING

  useEffect(() => {
    if (!width || !height) return

    const images = object => iconImage(object, tokens, sky.moon.angle, () => setLoaded(n => n + 1))

    const draw = step => {
      const element = canvas.current
      const dpr = window.devicePixelRatio || 1
      const ctx = element.getContext('2d')
      const cam = camera(view, width, height)

      if (element.width !== Math.round(width * dpr) || element.height !== Math.round(height * dpr)) {
        element.width = Math.round(width * dpr)
        element.height = Math.round(height * dpr)
      }

      const measure = (text, style) => {
        ctx.font = labelFont(style)

        return ctx.measureText(text).width
      }

      const built = buildDrawList({ cam, sky, prepared, layers, selected, width, height, measure })
      const list = sky.sun.alt > DAYTIME ? withoutStars(built) : built
      const zoomed = list.bodies.filter(body => zoomsIn(body.item, body.radiusPx) && nearCanvas(body, width, height))
      const red = document.documentElement.dataset.light === 'red'
      const background = paintBackground({ cam, sky, tokens, layers, width, height, step, milkyWay: milkyWayColor, latitude, morning, tint: red ? hexToRgb(tokens['--lilac']) : null })

      paintDome(ctx, {
        ...list,
        labels: besideZooms(list.labels, zoomed),
        horizon: layers.ground ? [] : horizonLine(cam),
        ground: { ...groundShapes(cam, view), faint: !layers.ground },
      }, { ...background, step }, tokens, images, dpr)

      hits.current = list.hits.map(hit => {
        const body = zoomed.find(zoom => zoom.item === hit.item)

        return body ? { ...hit, r: Math.max(hit.r, body.radiusPx) } : hit
      })
      setZooms(current => sameZooms(current, zoomed) ? current : zoomed)
      onHitsNow.current?.(hits.current, width, height)
    }

    const frame = requestAnimationFrame(() => draw(STEP))

    return () => cancelAnimationFrame(frame)
  }, [view, sky, prepared, layers, selected, latitude, morning, tokens, width, height, loaded])


  // GESTURES

  function send(next) {
    sent.current.add(next)
    viewNow.current = next
    onViewNow.current(next)
  }

  useEffect(() => {
    const element = canvas.current

    function wheel(event) {
      event.preventDefault()
      cancelAnimationFrame(coasting.current)

      const rect = element.getBoundingClientRect()
      const delta = event.deltaMode === 1 ? event.deltaY * LINE_PIXELS : event.deltaY
      const next = zoomAt(viewNow.current, Math.exp(delta * WHEEL), event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height)

      send(next)
    }

    element.addEventListener('wheel', wheel, { passive: false })

    return () => {
      element.removeEventListener('wheel', wheel)
      cancelAnimationFrame(coasting.current)
    }
  }, [])

  function coastFrom(velocity) {
    let speed = velocity
    let last = performance.now()
    let current = viewNow.current

    const step = now => {
      const moved = coast(speed, Math.min(LONGEST_FRAME, now - last))

      current = dragView(current, moved.dx, moved.dy, canvas.current.clientWidth)
      last = now
      speed = moved.velocity
      send(current)

      if (speed) coasting.current = requestAnimationFrame(step)
    }

    coasting.current = requestAnimationFrame(step)
  }

  const down = event => {
    cancelAnimationFrame(coasting.current)
    canvas.current.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, [event.clientX, event.clientY])
    samples.current = [{ t: performance.now(), x: event.clientX, y: event.clientY }]
    gesture.current = { view: viewNow.current, start: [...pointers.current.values()], moved: pointers.current.size > 1 ? Infinity : 0 }
  }

  const move = event => {
    const g = gesture.current

    if (!g || !pointers.current.has(event.pointerId)) return

    pointers.current.set(event.pointerId, [event.clientX, event.clientY])

    const points = [...pointers.current.values()]

    if (points.length === 1 && g.start.length === 1) {
      const dx = points[0][0] - g.start[0][0]
      const dy = points[0][1] - g.start[0][1]

      const next = dragView(g.view, dx, dy, canvas.current.clientWidth)

      samples.current = [...samples.current.slice(-SAMPLES), { t: performance.now(), x: points[0][0], y: points[0][1] }]
      g.moved = Math.max(g.moved, Math.abs(dx) + Math.abs(dy))
      send(next)
    } else if (points.length === 2 && g.start.length === 2) {
      const before = Math.hypot(g.start[0][0] - g.start[1][0], g.start[0][1] - g.start[1][1])
      const after = Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1])

      g.moved = Infinity

      if (before > 0 && after > 0) {
        const rect = canvas.current.getBoundingClientRect()
        const [startX, startY] = midpoint(g.start, rect)
        const [nowX, nowY] = midpoint(points, rect)
        const zoomed = zoomAt(g.view, before / after, startX, startY, rect.width, rect.height)
        const next = dragView(zoomed, nowX - startX, nowY - startY, rect.width)

        send(next)
      }
    }
  }

  const end = (event, tapped) => {
    const g = gesture.current

    pointers.current.delete(event.pointerId)

    if (tapped && g && pointers.current.size === 0 && isTap(g.moved)) {
      const rect = canvas.current.getBoundingClientRect()
      const hit = nearest(hits.current, event.clientX - rect.left, event.clientY - rect.top)

      if (hit) onPick(hit.item)
    } else if (tapped && g && g.start.length === 1 && pointers.current.size === 0 && !motionOff()) {
      const velocity = flingSpeed(samples.current, performance.now())

      if (velocity) coastFrom(velocity)
    }

    gesture.current = pointers.current.size ? { view: viewNow.current, start: [...pointers.current.values()], moved: Infinity } : null
  }

  const key = event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return

    if (event.key === 'Enter') {
      const item = pickCenter ? pickCenter(hits.current, width, height) : pickAtCenter(hits.current, width / 2, height / 2, ENTER_REACH)

      if (item) {
        event.preventDefault()
        onPick(item)
      }

      return
    }

    const next = keyView(viewNow.current, event.key)

    if (next) {
      event.preventDefault()
      send(next)
    }
  }

  return (
    <div ref={box} className="dome-canvas">
      <canvas
        ref={canvas}
        role="img"
        tabIndex={0}
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={event => end(event, true)}
        onPointerCancel={event => end(event, false)}
        onKeyDown={key}
      />
      <span className="dome-aim" aria-hidden="true" />

      {zooms.map(zoom => <PlanetZoom key={zoom.item.id} item={zoom.item} x={zoom.x} y={zoom.y} radiusPx={zoom.radiusPx} moonAngle={sky.moon.angle} />)}
    </div>
  )
}

export default DomeCanvas
