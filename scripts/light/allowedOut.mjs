import { relative, resolve, sep } from 'node:path'



// ALLOWED OUTPUT FOLDERS

export function allowedOut(out, cwd) {
  if (!out) return false

  const folder = resolve(cwd, out)

  if (folder === resolve(cwd, 'public/light')) return true

  const inside = relative(resolve(cwd, '.cache'), folder)

  return inside !== '' && inside !== '..' && !inside.startsWith(`..${sep}`) && resolve(cwd, '.cache', inside) === folder
}
