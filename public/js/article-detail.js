/**
 * @file Articles detail — render single article theo ?id=art-001.
 * Tái sử dụng chung articles.html kèm hash: /articles#art-001
 */
(function () {
  'use strict'

  function escapeHtml(s) {
    if (s == null) return ''
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  async function init() {
    const params = new URLSearchParams(location.search)
    const id = params.get('id')
    if (!id) return // không phải detail view — show grid như bình thường

    // Hide list, show detail
    const grid = document.getElementById('articlesGrid')
    const filter = document.getElementById('filterBar')
    if (grid) grid.style.display = 'none'
    if (filter) filter.style.display = 'none'
    const detail = document.getElementById('articleDetail')
    if (detail) detail.classList.add('active')

    const data = await window.CBTai.api.get('articles')
    const article = (data.articles || []).find((a) => a.id === id)
    if (!article) {
      if (detail) {
        detail.innerHTML =
          '<div class="empty-state"><i class="fa fa-exclamation-circle" style="font-size:48px;color:#ddd;display:block;margin-bottom:12px"></i>Không tìm thấy bài viết.</div>'
      }
      return
    }

    document.title = article.title + ' - CBT Portal'
    document.getElementById('articleDetail').innerHTML = `
      <div class="article-hero" style="background-image:url('${escapeHtml(article.image)}')">
        <div class="overlay">
          <span class="category">${escapeHtml(article.category)}</span>
          <h1>${escapeHtml(article.title)}</h1>
          <div class="meta">
            <span><i class="fa fa-user"></i> ${escapeHtml(article.author)}</span>
            <span><i class="fa fa-clock"></i> ${article.readTime} phút đọc</span>
          </div>
        </div>
      </div>
      <div class="article-body">
        <p class="excerpt">${escapeHtml(article.excerpt)}</p>
        <div class="content">${escapeHtml(article.content)}</div>
        ${article.tags && article.tags.length ? `
          <div class="tags">
            <strong>Tags:</strong>
            ${article.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join(' ')}
          </div>
        ` : ''}
        <div style="margin-top:40px;text-align:center">
          <a href="/articles.html" class="btn-cbt-primary">← Quay lại danh sách bài viết</a>
        </div>
      </div>
    `
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
