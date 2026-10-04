/**
 * Convert the raw StockSnap downloads in `public/images/home/` into
 * production-ready WebP + a tiny blurred LQIP placeholder.
 *
 * Why: the raw 960w JPEGs are 16 KB - 1 MB each, which blows the marketing
 * page image budget. WebP at the exact render size lands each card between
 * 6-40 KB, and the LQIP lets us paint a blurred preview immediately instead of
 * a white flash while the photo decodes.
 *
 * `withoutEnlargement: true` is deliberate: StockSnap's largest CDN variant is
 * 960w, so asking for 1200px would silently upscale and soften the photo.
 * We downscale to the slot size and record the true output dimensions.
 *
 * Source images are fetched by `fetch-home-images.mjs` (CC0 / StockSnap).
 *
 * Run:  node tools/optimize-home-images.mjs
 */
import { readFile, writeFile, stat } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = dirname(fileURLToPath(import.meta.url))
const IMG_DIR = join(__dirname, '..', 'public', 'images', 'home')
const MANIFEST = join(IMG_DIR, 'manifest.json')

const kb = (n) => `${(n / 1024).toFixed(1)} KB`

async function main() {
  const manifest = JSON.parse(await readFile(MANIFEST, 'utf8'))
  const lqip = {}

  for (const [name, meta] of Object.entries(manifest)) {
    const src = join(IMG_DIR, `${name}.jpg`)
    try {
      await stat(src)
    } catch {
      console.log(`- ${name}: missing source .jpg, skipped`)
      continue
    }

    const targetW = meta.width
    const before = (await stat(src)).size
    const probe = sharp(src).rotate()
    const { width: ow, height: oh } = await probe.metadata()

    const out = join(IMG_DIR, `${name}.webp`)
    const info = await probe
      .resize({
        width: targetW,
        height: meta.height,
        fit: 'cover',
        position: 'attention',
        withoutEnlargement: true,
      })
      .webp({ quality: 76, effort: 5 })
      .toFile(out)

    // True output aspect, so <img width/height> never causes layout shift.
    meta.width = info.width
    meta.height = info.height
    meta.bytes = info.size

    const tiny = await sharp(src)
      .rotate()
      .resize(24, 16, { fit: 'cover' })
      .blur(1.6)
      .webp({ quality: 28 })
      .toBuffer()
    lqip[name] = `data:image/webp;base64,${tiny.toString('base64')}`

    console.log(
      `- ${name.padEnd(20)} ${String(ow).padStart(4)}x${String(oh).padEnd(4)} -> ` +
        `${String(info.width).padStart(4)}x${String(info.height).padEnd(4)}  ` +
        `${kb(before).padStart(9)} -> ${kb(info.size).padStart(8)}  ` +
        `(${Math.round((info.size / before) * 100)}%)`,
    )
  }

  await writeFile(join(IMG_DIR, 'lqip.json'), `${JSON.stringify(lqip, null, 2)}\n`, 'utf8')
  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')

  const total = Object.values(manifest).reduce((s, m) => s + (m.bytes || 0), 0)
  console.log(`\ntotal webp payload: ${kb(total)} across ${Object.keys(manifest).length} images`)
  console.log('lqip.json + manifest.json updated')
}

main()
