import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import SkyIcon from '../sky-icons/SkyIcon.jsx'



// SETTINGS

const PIXELS = 104
const HALF = 13
const SMALLEST = 8
const ZOOM_FROM = 12
const DISC = { Moon: 10, Mercury: 6.2, Venus: 7.6, Mars: 7, Jupiter: 9.4, Saturn: 6.6, Uranus: 6.4, Neptune: 7 }

let cache = { tokens: null, images: new Map() }



// TOKENS

export function inlineTokens(svgMarkup, tokens) {
  return svgMarkup.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*?))?\s*\)/g, (match, name, fallback) => tokens[name] || fallback || match)
}

function withPageTokens(markup, tokens) {
  const style = getComputedStyle(document.documentElement)
  const filled = { ...tokens }

  for (const [, name] of markup.matchAll(/var\(\s*(--[\w-]+)/g)) {
    if (!filled[name]) filled[name] = style.getPropertyValue(name).trim()
  }

  return filled
}



// SIZES

export function moonStep(angle) {
  return (Math.round(angle / 10) * 10) % 360
}

export function iconKey(object, moonAngle = 90) {
  const angle = object.kind === 'moon' ? moonStep(moonAngle) : ''

  return [object.kind, object.type ?? '', object.id ?? object.name ?? '', object.tint ?? '', angle].join('|')
}

export function iconSize(object, radiusPx) {
  return Math.max(SMALLEST, radiusPx * HALF / (DISC[object.name] ?? 7))
}

export function zoomsIn(item, radiusPx) {
  const kind = item.object.kind

  return radiusPx > ZOOM_FROM && (kind === 'planet' || kind === 'moon')
}



// IMAGES

function makeImage(object, tokens, moonAngle, onLoad) {
  const markup = renderToStaticMarkup(createElement(SkyIcon, { object, moonAngle }))
  const sized = markup.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${PIXELS}" height="${PIXELS}" `)
  const image = new Image()

  if (onLoad) image.onload = onLoad
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(inlineTokens(sized, withPageTokens(sized, tokens)))}`

  return image
}

export function iconImage(item, tokens, moonAngle = 90, onLoad) {
  const object = item.object ?? item
  const key = iconKey(object, moonAngle)

  if (cache.tokens !== tokens) cache = { tokens, images: new Map() }
  if (!cache.images.has(key)) cache.images.set(key, makeImage(object, tokens, moonStep(moonAngle), onLoad))

  return cache.images.get(key)
}
