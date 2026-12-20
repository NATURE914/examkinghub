import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

export const assetFiles = {
  '/assets/site.css': { url: new URL('../../public/assets/site.css', import.meta.url), type: 'text/css; charset=utf-8' },
  '/assets/site.js': { url: new URL('../../public/assets/site.js', import.meta.url), type: 'application/javascript; charset=utf-8' },
  '/assets/subject-picker.js': { url: new URL('../../public/assets/subject-picker.js', import.meta.url), type: 'application/javascript; charset=utf-8' },
  '/assets/exam-king.jpg': { url: new URL('../../public/assets/exam-king.jpg', import.meta.url), type: 'image/jpeg' },
  '/assets/htmx.min.js': { url: new URL('../../node_modules/htmx.org/dist/htmx.min.js', import.meta.url), type: 'application/javascript; charset=utf-8' },
}

type AssetPath = keyof typeof assetFiles

const versions = new Map<AssetPath, string>()

/** Asset URL with a content hash, so a deploy is picked up despite browser caching. */
export function asset(path: AssetPath) {
  let version = versions.get(path)
  if (version === undefined) {
    try {
      version = createHash('sha256').update(readFileSync(assetFiles[path].url)).digest('hex').slice(0, 10)
    } catch {
      version = ''
    }
    versions.set(path, version)
  }
  return version ? `${path}?v=${version}` : path
}
