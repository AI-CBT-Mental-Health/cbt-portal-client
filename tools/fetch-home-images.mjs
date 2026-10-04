/**
 * Fetch the curated CC0 stock photos used across the marketing home page into
 * `public/images/home/` as raw 960w JPEGs.
 *
 * Source: StockSnap (CC0 — no attribution required), discovered through the
 * keyless Openverse API. StockSnap's largest CDN variant is 960w, so these are
 * the highest-fidelity files we can legally and technically obtain here.
 *
 * After running this, run `node tools/optimize-home-images.mjs` to produce the
 * WebP variants + LQIP and update `manifest.json`.
 *
 * Run:  node tools/fetch-home-images.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dirname, '..', 'public', 'images', 'home')
const THUMB = (id) => `https://cdn.stocksnap.io/img-thumbs/960w/${id}.jpg`

/** output name -> StockSnap image id. */
const IMAGES = {
  'service-therapy': 'AEENLCARXY',
  'service-ai-chat': 'DNROL0GINM',
  'service-assessment': 'YRE7TNGEOW',
  'service-exercises': 'TNXFPX1WIM',
  'step-1-register': '9RANMJTK90',
  'step-2-assess': '4HPYA3C8HE',
  'step-3-match': 'AEENLCARXY',
  'step-4-heal': 'EQXCKIBKT6',
  'hero-counselor': 'YCET0OQVGZ',
  'atmosphere-calm': 'JZYVOLWEUO',
  'atmosphere-plants': 'O1ISP9UOQE',
}

async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'cbt-portal-image-fetch/1.0' } })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return Buffer.from(await res.arrayBuffer())
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })

  for (const [name, id] of Object.entries(IMAGES)) {
    process.stdout.write(`- ${name.padEnd(20)} `)
    try {
      const buf = await download(THUMB(id))
      await writeFile(join(OUT_DIR, `${name}.jpg`), buf)
      console.log(`${(buf.length / 1024).toFixed(1)} KB`)
    } catch (err) {
      console.log(`FAILED (${err.message})`)
    }
  }

  console.log('\nnow run: node tools/optimize-home-images.mjs')
}

main()
