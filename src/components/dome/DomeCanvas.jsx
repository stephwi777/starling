import { useEffect, useRef, useState } from 'react'
import { paintBackground } from '../../sky/dome/background.js'
import { buildDrawList } from '../../sky/dome/drawList.js'
import { camera } from '../../sky/dome/view.js'
import { circleRadius } from '../../sky/print/projections.js'
import { dragView, isTap, keyView, pickAtCenter, pinchView, wheelView } from './gestures.js'
import { iconImage, zoomsIn } from './iconImages.js'
import { milkyWayLevel } from './milkyWayGrid.js'
import { horizonLine, labelFont, paintDome } from './paintDome.js'
import PlanetZoom from './PlanetZoom.jsx'
import './DomeCanvas.css'



// SETTINGS

const QUICK = 3
const SETTLE = 160
const DAYTIME = -0.8
const LINE_PIXELS = 16
const ENTER_REACH = 60
const ZOOM_MARGIN = 100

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

function DomeCanvas({ view, onView, sky, prepared, layers, selected, gear, onPick, onHits, pickCenter, label, latitude, morning }) {
  const box = useRef(null)
  const canvas = useRef(null)
  const hits = useRef([])
  const last = useRef(null)
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const viewNow = useRef(view)
  const onViewNow = useRef(onView)
  const onHitsNow = useRef(onHits)
  const [width, height] = useSize(box)
  const tokens = useTokens()
  const [loaded, setLoaded] = useState(0)
  const [zooms, setZooms] = useState([])

  useEffect(() => {
    viewNow.current = view
    onViewNow.current = onView
    onHitsNow.current = onHits
  }, [view, onView, onHits])

  useEffect(() => {
    let live = true

    document.fonts?.ready.then(() => live && setLoaded(n => n + 1))

    return () => {
      live = false
    }
  }, [])


  // DRAWING

  useEffect(() => {
    if (!width || !height) return

    const before = last.current
    const moving = before && (before.view !== view || before.sky !== sky || before.width !== width || before.height !== height)
    const images = object => iconImage(object, tokens, sky.moon.angle, () => setLoaded(n => n + 1))

    last.current = { view, sky, width, height }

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
      const spot = list.ring ?? { x: width / 2, y: height / 2 }
      const background = paintBackground({ cam, sky, tokens, layers, width, height, step, milkyWayLevel, latitude, morning })

      paintDome(ctx, {
        ...list,
        labels: besideZooms(list.labels, zoomed),
        horizon: layers.ground ? [] : horizonLine(cam),
        gear: gear ? { ...spot, radius: circleRadius(view.fov, width, gear.field) } : null,
      }, { ...background, step }, tokens, images, dpr)

      hits.current = list.hits.map(hit => {
        const body = zoomed.find(zoom => zoom.item === hit.item)

        return body ? { ...hit, r: Math.max(hit.r, body.radiusPx) } : hit
      })
      setZooms(current => sameZooms(current, zoomed) ? current : zoomed)
      onHitsNow.current?.(hits.current, width, height)
    }

    const frame = requestAnimationFrame(() => draw(moving ? QUICK : 1))
    const settle = moving ? setTimeout(() => draw(1), SETTLE) : null

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [view, sky, prepared, layers, selected, gear, latitude, morning, tokens, width, height, loaded])


  // GESTURES

  useEffect(() => {
    const element = canvas.current

    function wheel(event) {
      event.preventDefault()

      const next = wheelView(viewNow.current, event.deltaMode === 1 ? event.deltaY * LINE_PIXELS : event.deltaY)

      viewNow.current = next
      onViewNow.current(next)
    }

    element.addEventListener('wheel', wheel, { passive: false })

    return () => element.removeEventListener('wheel', wheel)
  }, [])

  const down = event => {
    canvas.current.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, [event.clientX, event.clientY])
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

      g.moved = Math.max(g.moved, Math.abs(dx) + Math.abs(dy))
      viewNow.current = next
      onView(next)
    } else if (points.length === 2 && g.start.length === 2) {
      const before = Math.hypot(g.start[0][0] - g.start[1][0], g.start[0][1] - g.start[1][1])
      const after = Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1])

      g.moved = Infinity

      if (before > 0 && after > 0) {
        const next = pinchView(g.view, before, after)

        viewNow.current = next
        onView(next)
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
    }

    gesture.current = pointers.current.size ? { view: viewNow.current, start: [...pointers.current.values()], moved: Infinity } : null
  }

  const key = event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return

    if (event.key === 'Enter') {
      const reach = Math.max(ENTER_REACH, gear ? circleRadius(view.fov, width, gear.field) : 0)
      const item = pickCenter ? pickCenter(hits.current, width, height) : pickAtCenter(hits.current, width / 2, height / 2, reach)

      if (item) {
        event.preventDefault()
        onPick(item)
      }

      return
    }

    const next = keyView(view, event.key)

    if (next) {
      event.preventDefault()
      onView(next)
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
