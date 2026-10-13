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

  // Plugin URLs — nếu shim phát hiện plugin bị mất (do isotope.min.js
  // reset jQuery.fn), dynamic load lại từ assets. Chỉ áp dụng cho plugin
  // thật của template 573.
  var PLUGIN_URLS = {
    owlCarousel: '/assets/573-eduwell/js/owl-carousel.js',
    lightbox: '/assets/573-eduwell/js/lightbox.js',
    slick: '/assets/569-edumeeting/js/slick-slider.js',
  }

  var _dynamicLoaded = {}

  function dynamicLoadPlugin(name, cb) {
    if (_dynamicLoaded[name]) return cb && cb()
    var url = PLUGIN_URLS[name]
    if (!url) return cb && cb()
    _dynamicLoaded[name] = true
    var s = document.createElement('script')
    s.src = url
    s.onload = function () { cb && cb() }
    s.onerror = function () { cb && cb() }
    document.head.appendChild(s)
  }

  function applyShim() {
    if (typeof window.jQuery === 'undefined' || !window.jQuery.fn) return
    SHIM_PLUGINS.forEach(function (name) {
      var fn = window.jQuery.fn[name]
      var isReal = fn && fn.Constructor
      var isShimFn = fn && fn.toString && fn.toString().indexOf('_noopChain') >= 0
      if (isReal && !window['__cbt_saved_' + name]) {
        // Capture plugin thật
        window['__cbt_saved_' + name] = fn
      }
      if (isShimFn) {
        // Plugin là no-op: nếu đã capture được plugin thật → restore
        if (window['__cbt_saved_' + name]) {
          window.jQuery.fn[name] = window['__cbt_saved_' + name]
        } else if (PLUGIN_URLS[name] && !_dynamicLoaded[name]) {
          // Chưa capture được, có URL → load dynamically
          dynamicLoadPlugin(name)
        }
      } else if (!fn) {
        // Plugin hoàn toàn không tồn tại
        if (PLUGIN_URLS[name] && !_dynamicLoaded[name]) {
          // Có URL → load dynamically (vd: about.html)
          dynamicLoadPlugin(name)
        } else {
          window.jQuery.fn[name] = _noopChain
        }
      }
    })
  }

  // Chạy ngay (nếu jQuery đã load)
  applyShim()
  // Expose cho external scripts có thể force apply sau khi isotope reset
  window.__cbt_applyShim = applyShim

  // Chạy lại sau DOMContentLoaded (cover late-loaded plugins & isotope reset)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      applyShim()
      // Sau khi dynamic load xong các plugin, apply lại 1 lần nữa
      setTimeout(applyShim, 100)
    })
  } else {
    applyShim()
    setTimeout(applyShim, 100)
  }
})()
