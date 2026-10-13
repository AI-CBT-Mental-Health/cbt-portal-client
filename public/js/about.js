/**
 * @file About page JS — render danh sách counselors ở NACC team pattern.
 */
(function () {
  'use strict'

  async function init() {
    const data = await window.CBTai.api.get('counselors')
    const counselors = (data.counselors || []).slice(0, 5)

    const thumbsEl = document.getElementById('counselor-thumbs')
    const listEl = document.getElementById('counselor-list')

    if (!thumbsEl || !listEl) return

    thumbsEl.innerHTML = counselors.map((c, i) => `
      <div class="${i === 0 ? 'active' : ''} gradient-border">
        <img src="${c.avatar}" alt="${c.fullName}" style="width:60px;height:60px;border-radius:50%;margin-right:10px;vertical-align:middle;object-fit:cover">
        <span>${c.fullName}</span>
      </div>
    `).join('')

    listEl.innerHTML = counselors.map((c, i) => `
      <li class="${i === 0 ? 'active' : ''}">
        <div>
          <div class="left-image">
            <img src="${c.avatar}" alt="${c.fullName}">
          </div>
          <div class="right-content">
            <h4>${c.fullName}</h4>
            <p><em>${c.title}</em></p>
            <p>${c.bio}</p>
            <p><strong>Chuyên môn:</strong> ${c.specialty.join(', ')}</p>
            <p><strong>Kinh nghiệm:</strong> ${c.experience} (${c.totalSessions} phiên)</p>
            <p><strong>Rating:</strong> ${c.rating}/5 ⭐</p>
            <div class="text-button">
              <a href="/counselors/detail.html?id=${c.id}">Xem chi tiết</a>
            </div>
          </div>
        </div>
      </li>
    `).join('')
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
