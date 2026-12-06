import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { BookScene, ElevatorScene, GalaxyScene, OrbitScene } from './ShelfScenes.jsx'



// SCENES

test('every shelf scene is a decorative 16:9 picture', () => {
  for (const Scene of [ElevatorScene, OrbitScene, GalaxyScene, BookScene]) {
    const markup = renderToStaticMarkup(<Scene />)

    expect(markup).toMatch(/^<svg[^>]*aria-hidden="true"/)
    expect(markup).toContain('viewBox="0 0 320 180"')
  }
})

test('each scene marks the parts that move on hover', () => {
  expect(renderToStaticMarkup(<ElevatorScene />)).toContain('class="shelf-pod"')
  expect(renderToStaticMarkup(<ElevatorScene />)).toContain('class="shelf-speed"')
  expect(renderToStaticMarkup(<OrbitScene />)).toContain('class="shelf-probe"')
  expect(renderToStaticMarkup(<GalaxyScene />)).toContain('class="shelf-lens"')
  expect(renderToStaticMarkup(<BookScene />)).toContain('class="shelf-earth"')
  expect(renderToStaticMarkup(<BookScene />)).toContain('class="shelf-progress"')
  expect(renderToStaticMarkup(<BookScene />)).toContain('class="shelf-scrub"')
})

test('two Saturn pictures on one page clip with their own ids', () => {
  const markup = renderToStaticMarkup(<><OrbitScene /><OrbitScene /></>)
  const ids = [...markup.matchAll(/<clipPath id="([^"]+)"/g)].map(match => match[1])

  expect(ids).toHaveLength(2)
  expect(ids[0]).not.toBe(ids[1])
  expect(ids[0]).toMatch(/^[\w-]+$/)
  expect(markup).toContain(`clip-path="url(#${ids[0]})"`)
})
