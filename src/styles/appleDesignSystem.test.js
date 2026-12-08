import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

/**
 * Guards the Apple-style design system so it cannot silently regress:
 * system font stack, neutral greys + a single accent, no decorative
 * gradients, no all-caps micro labels, no hover-lift, readable type sizes.
 */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const SRC = join(ROOT, 'src')
const css = readFileSync(join(SRC, 'index.css'), 'utf8')
const html = readFileSync(join(ROOT, 'index.html'), 'utf8')

function collectSourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return collectSourceFiles(full)
    const isSource = /\.(jsx|js)$/.test(name) && !/\.(test|spec)\./.test(name)
    return isSource ? [full] : []
  })
}

const sourceFiles = collectSourceFiles(SRC)

function filesMatching(pattern) {
  return sourceFiles
    .filter((file) => pattern.test(readFileSync(file, 'utf8')))
    .map((file) => file.replace(SRC, 'src'))
}

describe('Apple design system — tokens', () => {
  it('uses the platform system font first and loads no web fonts', () => {
    expect(html).not.toContain('fonts.googleapis.com')
    expect(css).not.toContain('Newsreader')
    expect(css).toMatch(/--font-sans:\s*-apple-system/)
  })

  it('uses Apple neutral greys for text and surfaces', () => {
    expect(css).toMatch(/--color-slate-900:\s*#1d1d1f/i)
    expect(css).toMatch(/--color-slate-100:\s*#f5f5f7/i)
    expect(css).toMatch(/--color-text:\s*#1d1d1f/i)
    expect(css).toMatch(/--color-bg:\s*#f5f5f7/i)
  })

  it('uses one contrast-safe accent (brand-600 passes AA with white text)', () => {
    expect(css).toMatch(/--color-brand-600:\s*#007c8c/i)
    expect(css).not.toMatch(/#2d8b8b/i)
    expect(css).not.toMatch(/#8bcfb4/i)
  })

  it('has no decorative brand gradients', () => {
    expect(css).not.toMatch(/--gradient-(eduwell|brand|glass|hero-wash|cta)\b/)
  })

  it('keeps accessibility fallbacks for transparency, contrast and motion', () => {
    expect(css).toContain('prefers-reduced-transparency')
    expect(css).toContain('prefers-contrast: more')
    expect(css).toContain('prefers-reduced-motion')
  })

  it('synchronizes both breathing rings with the 4–7–8 second guidance', () => {
    expect(css).toMatch(/animation: ed-breathe 19s ease-in-out infinite/)
    expect(css).toMatch(/animation: ed-breathe-outer 19s ease-in-out infinite/)
    for (const name of ['ed-breathe', 'ed-breathe-outer']) {
      const keyframes = css.slice(css.indexOf(`@keyframes ${name} {`))
      expect(keyframes.slice(0, keyframes.indexOf('\n@keyframes', 1))).toMatch(
        /21\.0526%,\s*57\.8947%/,
      )
    }
  })

  it('has no colour glow shadows and no bounce easing', () => {
    expect(css).not.toMatch(/--ease-bounce/)
    expect(css).not.toMatch(/--shadow-glow-emerald/)
  })
})

describe('Apple design system — components', () => {
  it('buttons and cards do not lift on hover', () => {
    const button = readFileSync(join(SRC, 'components/ui/button.jsx'), 'utf8')
    const card = readFileSync(join(SRC, 'components/ui/card.jsx'), 'utf8')
    expect(button).not.toContain('hover:-translate-y')
    expect(card).not.toContain('hover:-translate-y')
    expect(button).toContain('active:scale-[0.97]')
  })

  it('inputs meet the 44px touch target', () => {
    const input = readFileSync(join(SRC, 'components/ui/input.jsx'), 'utf8')
    expect(input).toContain('h-11')
  })
})

describe('Apple design system — source hygiene', () => {
  it('has no all-caps micro labels (Vietnamese diacritics get unreadable)', () => {
    expect(filesMatching(/['"`][^'"`\n]*(?<![\w-])uppercase(?![\w-])[^'"`\n]*['"`]/)).toEqual([])
  })

  it('has no serif font usage', () => {
    expect(filesMatching(/font-serif/)).toEqual([])
  })

  it('has no gradient text', () => {
    expect(filesMatching(/bg-clip-text/)).toEqual([])
  })

  it('has no type below 11px', () => {
    expect(filesMatching(/text-\[(?:8|9|10)px\]/)).toEqual([])
  })
})
