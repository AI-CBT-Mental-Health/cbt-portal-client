/**
 * @file Home page JS — render hotline phones + nav active state.
 */
(function () {
  'use strict'

  // Hotline phones
  const HOTLINES = [
    { name: 'Tổng đài quốc gia bảo vệ trẻ em', phone: '111', desc: '24/7 - Miễn phí - Toàn quốc', icon: 'fa-shield-alt' },
    { name: 'Cấp cứu y tế', phone: '115', desc: '24/7 - Khẩn cấp', icon: 'fa-ambulance' },
    { name: 'Đường dây tư vấn tâm lý', phone: '1900 6868', desc: '24/7 - Hỗ trợ tâm lý', icon: 'fa-phone-alt' },
    { name: 'Ngày mai (Hà Nội)', phone: '0984 738 738', desc: '8h-22h - Hỗ trợ khủng hoảng', icon: 'fa-hands-helping' },
  ]

  const el = document.getElementById('hotline-phones')
  if (el) {
    el.innerHTML = HOTLINES.map((h) => `
      <div class="col-lg-6">
        <div class="hotline-card">
          <div class="icon"><i class="fas ${h.icon}"></i></div>
          <div>
            <h5>${h.name}</h5>
            <div class="phone">${h.phone}</div>
            <div class="desc">${h.desc}</div>
          </div>
        </div>
      </div>
    `).join('')
  }

  // Smooth scroll active nav
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', function (e) {
      const id = this.getAttribute('href')
      if (id === '#') return
      const target = document.querySelector(id)
      if (target) {
        e.preventDefault()
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  })
})()
