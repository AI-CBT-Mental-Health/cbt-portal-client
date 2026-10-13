/**
 * @file Role guard cho HTML tĩnh — check localStorage 'cbt-mock-user' trước
 * khi render portal. Nếu sai role hoặc chưa đăng nhập → redirect /login.
 */
(function (global) {
  'use strict'

  function getUser() {
    try {
      const raw = localStorage.getItem('cbt-mock-user')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  /**
   * Check role từ location.pathname. Trả về:
   *  - 'public'  : trang public, không cần auth
   *  - 'auth'    : trang login/register, không cần auth
   *  - 'client'  : cần role client
   *  - 'therapist'/'supervisor'/'admin' tương tự
   */
  function expectedRole() {
    const p = location.pathname
    if (/^\/(login|register)/.test(p)) return 'auth'
    if (/^\/client(\/|$)/.test(p)) return 'client'
    if (/^\/therapist(\/|$)/.test(p)) return 'therapist'
    if (/^\/supervisor(\/|$)/.test(p)) return 'supervisor'
    if (/^\/admin(\/|$)/.test(p)) return 'admin'
    return 'public'
  }

  function guard() {
    const expected = expectedRole()
    if (expected === 'public' || expected === 'auth') return

    const user = getUser()
    if (!user) {
      location.href = '/login.html?next=' + encodeURIComponent(location.pathname)
      return
    }
    if (user.role !== expected) {
      // Sai role → redirect về portal đúng của user
      const home = {
        client: '/client/dashboard.html',
        therapist: '/therapist/dashboard.html',
        supervisor: '/supervisor/dashboard.html',
        admin: '/admin/dashboard.html',
      }[user.role] || '/login.html'
      location.href = home
    }
  }

  function logout() {
    localStorage.removeItem('cbt-mock-user')
    location.href = '/login.html'
  }

  function currentUser() {
    return getUser()
  }

  // Auto-run khi DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', guard)
  } else {
    guard()
  }

  global.CBTauth = { guard, logout, currentUser, getUser }
})(window)
