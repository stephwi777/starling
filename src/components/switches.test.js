import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'



// HELPERS

const ROOT = new URL('..', import.meta.url).pathname

function jsxFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const path = join(folder, entry.name)

    if (entry.isDirectory()) return jsxFiles(path)

    return entry.name.endsWith('.jsx') && !entry.name.includes('.test.') ? [path] : []
  })
}

function tagAt(text, start) {
  let depth = 0

  for (let i = start; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1
    if (text[i] === '}') depth -= 1
    if (text[i] === '>' && depth === 0) return text.slice(start, i + 1)
  }

  return text.slice(start)
}

function switchButtons() {
  return jsxFiles(ROOT).flatMap(file => {
    const text = readFileSync(file, 'utf8')

    return [...text.matchAll(/<button\b/g)]
      .map(match => {
        const tag = tagAt(text, match.index)
        const inside = text.slice(match.index + tag.length, match.index + tag.length + 160).split('</button>')[0]

        return { file: file.slice(ROOT.length), tag, inside }
      })
      .filter(({ tag, inside }) => /className="[^"]*switch/.test(tag) || /knob|track/i.test(inside))
  })
}



// TESTS

test('every on/off switch on the site is found by this check', () => {
  const files = switchButtons().map(found => found.file)

  expect(files).toEqual(expect.arrayContaining(['components/RedLightSwitch.jsx', 'components/DetailSwitch.jsx', 'components/solar-system/ViewControls.jsx', 'components/map/LayersMenu.jsx', 'components/photo/PhotoDrawing.jsx', 'pages/MoonMap.jsx']))
  expect(files.filter(file => file === 'pages/MoonMap.jsx')).toHaveLength(2)
})

test('every on/off switch tells screen readers it is a switch that is on or off', () => {
  for (const { file, tag } of switchButtons()) {
    expect(tag, file).toContain('role="switch"')
    expect(tag, file).toContain('aria-checked=')
    expect(tag, file).not.toContain('aria-pressed')
  }
})
