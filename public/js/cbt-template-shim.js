/**
 * @file Template shim — cung cấp no-op jQuery plugins khi trang KHÔNG có
 * element tương ứng (vd: trang dashboard không cần owlCarousel, nhưng
 * 569 custom.js vẫn gọi `$().owlCarousel()` gây TypeError).
 *
 * Load file này TRƯỚC custom.js của template.
 *
 * Chạy 2 lần:
 *  1. Ngay khi script load (nếu jQuery đã có sẵn)
 *  2. Sau DOMContentLoaded (cover trường hợp isotope.min.js hoặc plugin
 *     khác load SAU shim nhưng TRƯỚC custom.js — ghi đè plugin thật)
 */
;(function () {
  'use strict'

  function _noopChain() { return this }

  var SHIM_PLUGINS = [
    'owlCarousel', 'slick', 'lightbox', 'magnificPopup',
    'fitVids', 'waypoint', 'counterUp', 'scrollUp',
  ]

  function applyShim() {
    if (typeof window.jQuery === 'undefined' || !window.jQuery.fn) return
    console.log('[cbt-shim] applying shim, plugins:', SHIM_PLUGINS.join(','))
    SHIM_PLUGINS.forEach(function (name) {
      // Force set ngay cả khi plugin đã tồn tại (cover trường hợp plugin
      // thật nhưng thiếu selector)
      window.jQuery.fn[name] = _noopChain
    })
  }

  // Chạy ngay (nếu jQuery đã load)
  applyShim()

  // Chạy lại sau DOMContentLoaded (cover late-loaded plugins)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyShim)
  } else {
    applyShim()
  }
})()
