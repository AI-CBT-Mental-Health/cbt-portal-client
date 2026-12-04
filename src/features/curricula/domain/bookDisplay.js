// Preserve only explicit line breaks from the source; other HTML stays disabled.
export function remarkBookLineBreaks() {
  return function transform(tree) {
    function visit(node) {
      if (!node.children) return
      node.children = node.children.map((child) => {
        // Printed glyphs duplicate the marker already supplied by Markdown lists.
        if (node.type === 'listItem' && child.type === 'paragraph') {
          const first = child.children?.[0]
          if (first?.type === 'text') first.value = first.value.replace(/^[•»]\s+/, '')
        }
        if (child.type === 'html' && /^<br\s*\/?\s*>$/i.test(child.value.trim())) {
          return { type: 'break' }
        }
        visit(child)
        return child
      })
    }
    visit(tree)
  }
}

// Hide print pagination in the UI while retaining citations in source records.
export function withoutBookPages(text) {
  return (
    String(text || '')
      // A leading ellipsis after a page marker continues the preceding paragraph.
      .replace(
        /\r?\n\s*\r?\n\*\(tr\.\s*\d+(?:\s*[–—-]\s*\d+)?\)\*\s*\r?\n\s*\r?\n(?:\.{3}|…)\s*/g,
        ' ',
      )
      .replace(/\*?\(tr\.\s*\d+(?:\s*[–—-]\s*\d+)?(?:\s*—[^)]*)?\)\*?/gi, '')
      .replace(/[,;·]?\s*tr\.\s*\d+(?:\s*[–—-]\s*\d+)?/gi, '')
      .trim()
  )
}
