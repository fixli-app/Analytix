import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

const dist = 'dist'
const workerPath = join(dist, 'sw.js')
const worker = await readFile(workerPath, 'utf8')
const files = []

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await collect(path)
    else if (entry.isFile() && path !== workerPath) files.push(path)
  }
}

await collect(dist)
files.sort()
if (!files.includes(join(dist, 'index.html')) || !files.some((file) => file.endsWith('.js'))) {
  throw new Error('Offline build requires a complete production build.')
}

const hash = createHash('sha256').update(worker)
const entries = []
for (const file of files) {
  const parts = relative(dist, file).split(sep)
  const url = `/${parts.map(encodeURIComponent).join('/')}`
  const bytes = await readFile(file)
  const fileHash = createHash('sha256').update(bytes).digest('hex')
  entries.push([url, fileHash])
  if (url === '/index.html') entries.push(['/', fileHash])
  hash.update(url).update(fileHash)
}
const revision = hash.digest('hex').slice(0, 20)
const output = worker
  .replace('__REVISION__', revision)
  .replace('const PRECACHE_FILES = []', `const PRECACHE_FILES = ${JSON.stringify(entries)}`)
if (output.includes('__REVISION__') || output.includes('const PRECACHE_FILES = []')) {
  throw new Error('Offline service worker manifest could not be generated.')
}
await writeFile(workerPath, output)
console.log(`Offline build: prepared ${entries.length} local files (${revision}).`)
