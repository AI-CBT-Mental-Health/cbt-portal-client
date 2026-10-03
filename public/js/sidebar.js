/**
 * @file Shared sidebar/navbar cho therapist + admin + supervisor pages.
 * Tự render sidebar dựa trên role và active route.
 */
(function () {
  'use strict'

  const NAVS = {
    therapist: {
      sections: [
        { title: 'Chính', items: [
          { href: '/therapist/dashboard.html', icon: 'fa-th-large', label: 'Dashboard', key: 'dashboard' },
          { href: '/therapist/clients.html', icon: 'fa-users', label: 'Thân chủ', key: 'clients' },
          { href: '/therapist/schedule.html', icon: 'fa-calendar', label: 'Lịch trình', key: 'schedule' },
          { href: '/therapist/courses.html', icon: 'fa-book', label: 'Khóa trị liệu', key: 'courses' },
          { href: '/therapist/notes.html', icon: 'fa-sticky-note', label: 'Ghi chú', key: 'notes' },
        ]},
        { title: 'Cá nhân', items: [
          { href: '/therapist/profile.html', icon: 'fa-user-md', label: 'Hồ sơ', key: 'profile' },
        ]},
      ],
      roleLabel: 'Tham vấn viên',
    },
    supervisor: {
      sections: [
        { title: 'Giám sát', items: [
          { href: '/supervisor/dashboard.html', icon: 'fa-th-large', label: 'Dashboard', key: 'dashboard' },
          { href: '/supervisor/threads.html', icon: 'fa-comments', label: 'Threads', key: 'threads' },
          { href: '/supervisor/reports.html', icon: 'fa-chart-bar', label: 'Báo cáo', key: 'reports' },
        ]},
      ],
      roleLabel: 'Giám sát viên',
    },
    admin: {
      sections: [
        { title: 'Tổng quan', items: [
          { href: '/admin/dashboard.html', icon: 'fa-th-large', label: 'Dashboard', key: 'dashboard' },
          { href: '/admin/reports.html', icon: 'fa-chart-bar', label: 'Báo cáo', key: 'reports' },
          { href: '/admin/alerts.html', icon: 'fa-bell', label: 'Cảnh báo', key: 'alerts' },
        ]},
        { title: 'Quản lý', items: [
          { href: '/admin/users.html', icon: 'fa-users', label: 'Người dùng', key: 'users' },
          { href: '/admin/courses.html', icon: 'fa-book', label: 'Khóa học', key: 'courses' },
          { href: '/admin/articles.html', icon: 'fa-newspaper', label: 'Bài viết', key: 'articles' },
          { href: '/admin/sessions.html', icon: 'fa-calendar', label: 'Phiên', key: 'sessions' },
        ]},
        { title: 'Duyệt & Thư viện', items: [
          { href: '/admin/approvals.html', icon: 'fa-check-circle', label: 'Duyệt counselor', key: 'approvals' },
          { href: '/admin/library.html', icon: 'fa-archive', label: 'Thư viện CBT', key: 'library' },
        ]},
      ],
      roleLabel: 'Quản trị viên',
    },
  }

  window.renderSidebar = function (role, activeKey) {
    const cfg = NAVS[role]
    if (!cfg) return ''
    return `
      <aside class="sidebar">
        <div class="sidebar-header">
          <a href="/${role}/dashboard.html" class="logo"><span class="cbt-logo">🧠 CBT Portal</span></a>
        </div>
        <nav class="sidebar-nav">
          ${cfg.sections.map((s) => `
            <div class="nav-section">
              <span class="nav-section-title">${s.title}</span>
              ${s.items.map((it) => `
                <a href="${it.href}" class="nav-item ${it.key === activeKey ? 'active' : ''}"><i class="fas ${it.icon}"></i> ${it.label}</a>
              `).join('')}
            </div>
          `).join('')}
        </nav>
        <div class="sidebar-footer">
          <div class="user-profile">
            <div class="user-avatar" id="userAvatar">--</div>
            <div class="user-info">
              <div class="user-name" id="userName">—</div>
              <div class="user-role">${cfg.roleLabel}</div>
            </div>
          </div>
        </div>
      </aside>
    `
  }

  window.renderNavbar = function (title) {
    return `
      <nav class="navbar">
        <h1 class="page-title">${title}</h1>
        <div class="navbar-right">
          <div class="search-box"><i class="fas fa-search search-icon"></i><input type="text" class="search-input" placeholder="Tìm kiếm..." /></div>
          <button class="nav-btn" id="theme-toggle"><i class="fas fa-sun"></i></button>
          <button class="nav-btn" id="logoutBtn"><i class="fas fa-sign-out-alt"></i></button>
        </div>
      </nav>
    `
  }
})()