/**
 * @file Counselors list — filter + render grid.
 */
(function () {
  'use strict'

  let allCounselors = []
  let activeFilter = 'all'

  function render() {
    const grid = document.getElementById('counselorGrid')
    if (!grid) return

    const filtered = activeFilter === 'all'
      ? allCounselors
      : allCounselors.filter((c) =>
          c.specialty.some((s) => s.toLowerCase().includes(activeFilter.toLowerCase())),
        )

    if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state"><i class="fa fa-search" style="font-size:48px;color:#ddd;display:block;margin-bottom:12px"></i>Không tìm thấy tham vấn viên phù hợp với bộ lọc này.</div>'
      return
    }

    grid.innerHTML = filtered.map((c) => `
      <div class="col-lg-4 col-md-6">
        <div class="counselor-card">
          <img class="avatar" src="${c.avatar}" alt="${c.fullName}" />
          <div class="body">
            <h4>${c.fullName}</h4>
            <div class="title">${c.title}</div>
            <div class="rating">
              ${'★'.repeat(Math.floor(c.rating))}${'☆'.repeat(5 - Math.floor(c.rating))}
              <span style="color:#888">(${c.rating} · ${c.totalSessions} phiên)</span>
            </div>
            <div class="specialty-tags">
              ${c.specialty.slice(0, 3).map((s) => `<span class="tag">${s}</span>`).join('')}
            </div>
            <div class="price">${window.CBTui.formatVND(c.pricePerSession)}<span style="font-size:12px;color:#888;font-weight:400"> / buổi</span></div>
            <a href="/counselors/detail.html?id=${c.id}" class="btn-detail">Xem chi tiết</a>
          </div>
        </div>
      </div>
    `).join('')
  }

  function bindFilters() {
    document.querySelectorAll('.cbt-filter-pill').forEach((p) => {
      p.addEventListener('click', () => {
        document.querySelectorAll('.cbt-filter-pill').forEach((x) => x.classList.remove('active'))
        p.classList.add('active')
        activeFilter = p.dataset.filter
        render()
      })
    })
  }

  async function init() {
    const data = await window.CBTai.api.get('counselors')
    allCounselors = data.counselors || []
    bindFilters()
    render()
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
