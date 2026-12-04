// Hide print pagination in the UI while retaining citations in source records.
export function withoutBookPages(text) {
  return String(text || '')
    .replace(/\*?\(tr\.\s*\d+(?:\s*[–—-]\s*\d+)?(?:\s*—[^)]*)?\)\*?/gi, '')
    .replace(/[,;·]?\s*tr\.\s*\d+(?:\s*[–—-]\s*\d+)?/gi, '')
    .trim()
}
