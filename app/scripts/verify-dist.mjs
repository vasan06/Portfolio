import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url)
const html = await readFile(new URL('index.html', dist), 'utf8')
const assets = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)]
  .map(([, path]) => new URL(path, 'https://portfolio.invalid/'))
  .filter(url => url.origin === 'https://portfolio.invalid')

assert(assets.some(url => /\.m?js$/.test(url.pathname)), 'Missing JavaScript entry')
for (const url of assets) {
  const file = await stat(new URL(url.pathname.slice(1), dist))
  assert(file.isFile() && file.size > 0, `Empty asset ${url.pathname}`)
}

// Verify the actual model bytes independently of the compression level.
const manifest = new URL('../../world-assembly/revision/asset-checksums.json', import.meta.url)
const { uncompressedModel } = JSON.parse(await readFile(manifest, 'utf8'))
const compressed = await readFile(new URL('world.glb.gz', dist))
const model = gunzipSync(compressed, { maxOutputLength: uncompressedModel.size })
assert.equal(model.length, uncompressedModel.size, 'Incomplete world model')
assert.equal(createHash('sha256').update(model).digest('hex'), uncompressedModel.sha256)
console.log(`Verified ${assets.length} local entry assets and the engineering world model.`)
