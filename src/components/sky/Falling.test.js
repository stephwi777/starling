import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'



// STYLES

const css = readFileSync(new URL('./Falling.css', import.meta.url), 'utf8')
const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
const scene = readFileSync(new URL('./SkyScene.jsx', import.meta.url), 'utf8')



// TESTS

test('with reduced motion the rain freezes where it is instead of vanishing', () => {
  expect(reduced).toContain('animation-play-state: paused')
  expect(reduced).not.toContain('animation: none')
})

test('the rain clears a soft rectangle around the words', () => {
  for (const edge of ['--words-left', '--words-right', '--words-top', '--words-bottom']) expect(css).toContain(`var(${edge},`)
  expect(css).not.toContain('radial-gradient(ellipse')
})

test('new rain or snow fades in with its sky instead of appearing at full strength', () => {
  expect(css).toMatch(/\.sky-layer\.arriving \.falling \{\s*animation: fall-arrive 2s ease both;/)
  expect(css).toMatch(/@keyframes fall-arrive \{\s*from \{\s*opacity: 0;/)
  expect(scene).toContain('arriving={Boolean(leaving)}')
})

test('the new rain shows at once when motion is reduced or paused, because no fade starts', () => {
  expect(scene).toContain('setLeaving(calm() ? null : shown)')
})
