/**
 * @file Articles list — render grid từ /data/articles.json.
 * Public page, không yêu cầu auth.
 */
(function () {
  'use strict'

  let allArticles = []
  let activeCategory = 'all'

  const CATEGORIES = [
    'Trầm cảm',
    'Lo âu',
    'CBT',
    'Liệu pháp CBT',
    'Mindfulness',
    'Mất ngủ',
    'Tuổi teen',
    'Sau sinh',
    'Căng thẳng',
    'Hỗ trợ gia đình',
    'Cộng đồng',
    'Khủng hoảng',
  ]

  function escapeHtml(s) {
    if (s == null) return ''
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function render() {
    const grid = document.getElementById('articlesGrid')
    if (!grid) return

    const filtered = activeCategory === 'all'
      ? allArticles
      : allArticles.filter((a) => a.category === activeCategory)

    if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;text-align:center;padding:60px 20px;color:#888"><i class="fa fa-newspaper" style="font-size:48px;color:#ddd;display:block;margin-bottom:12px"></i>Chưa có bài viết nào trong chủ đề này.</div>'
      return
    }

    grid.innerHTML = filtered
      .map((a) => `
        <div class="col-lg-4 col-md-6">
          <a href="/articles.html?id=${escapeHtml(a.id)}" class="article-card">
            <div class="image" style="background-image:url('${escapeHtml(a.image)}')"></div>
            <div class="body">
              <span class="category">${escapeHtml(a.category)}</span>
              <h4>${escapeHtml(a.title)}</h4>
              <p>${escapeHtml(a.excerpt)}</p>
              <div class="meta">
                <span><i class="fa fa-user"></i> ${escapeHtml(a.author)}</span>
                <span><i class="fa fa-clock"></i> ${a.readTime} phút đọc</span>
              </div>
            </div>
          </a>
        </div>`)
      .join('')
  }

  function renderCategoryFilter() {
    const bar = document.getElementById('filterBar')
    if (!bar) return

    const cats = ['all', ...Array.from(new Set(allArticles.map((a) => a.category)))]
    bar.innerHTML = cats
      .map((c) => {
        const label = c === 'all' ? 'Tất cả' : c
        const isActive = c === activeCategory ? 'active' : ''
        return `<div class="cbt-filter-pill ${isActive}" data-filter="${escapeHtml(c)}">${escapeHtml(label)}</div>`
      })
      .join('')

    bar.querySelectorAll('.cbt-filter-pill').forEach((p) => {
      p.addEventListener('click', () => {
        activeCategory = p.dataset.filter
        renderCategoryFilter()
        render()
      })
    })
  }

  async function init() {
    const data = await window.CBTai.api.get('articles')
    allArticles = (data.articles || []).filter((a) => a.published)
    allArticles.sort((a, b) => b.ts - a.ts)
    renderCategoryFilter()
    render()
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
