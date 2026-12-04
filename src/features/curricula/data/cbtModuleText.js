import { withoutBookPages } from '../domain/bookDisplay'

import providerGuide from './provider-guide.vi.md?raw'

// Bundle the supplied translation verbatim; each module ends at the next chapter.
const chapters = [...providerGuide.matchAll(/^## MODULE (\d+):[^\n]*/gm)]
const referencesStart = providerGuide.indexOf('\n# TÀI LIỆU THAM KHẢO')

export const CBT_MODULE_CONTENT = Object.freeze(
  Object.fromEntries(
    chapters.map((chapter, index) => [
      `provider-m${chapter[1].padStart(2, '0')}`,
      Object.freeze({
        content: withoutBookPages(
          providerGuide.slice(
            chapter.index,
            chapters[index + 1]?.index ??
              (referencesStart >= 0 ? referencesStart : providerGuide.length),
          ),
        ),
      }),
    ]),
  ),
)
