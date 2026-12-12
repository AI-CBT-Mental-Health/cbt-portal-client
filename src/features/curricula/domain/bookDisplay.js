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

/**
 * Bỏ dấu trang in khỏi văn bản hiển thị.
 *
 * Người dùng làm việc với bài tập, không tra cứu số trang của bản in, nên mọi
 * dạng `(tr. 158)`, `(tr.145, 147)`, `(tr.117–118, 152)` và `tr. 145` đều bị
 * gỡ — cả dạng có dấu `*` in nghiêng của Markdown. Bản ghi nguồn gốc
 * (`cbtReferenceCatalog`) vẫn giữ `printedPage` cho mục đích đối chiếu.
 */
export function withoutBookPages(text) {
  return (
    String(text || '')
      // Dấu trang đứng riêng một đoạn, theo sau là dấu lược "..." nối tiếp đoạn trước.
      .replace(/\r?\n\s*\r?\n\*?\(tr\.[^)]*\)\*?\s*\r?\n\s*\r?\n(?:\.{3}|…)\s*/g, ' ')
      // Dấu trang trong ngoặc: (tr. 158), (trang 158), (p. 158), (pp. 117–118).
      .replace(/\s*\*?\((?:tr|trang|pp|p)\.?\s*\d[^)]*\)\*?/gi, '')
      // Dấu trang trần trong câu: "…, tr. 145", "…; trang 7–8", "… p. 12".
      .replace(/[,;·]?\s*\b(?:tr\.|trang|pp\.|p\.)\s*\d+(?:\s*[,–—-]\s*\d+)*/gi, '')
      .trim()
  )
}
