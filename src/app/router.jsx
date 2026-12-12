/**
 * @file Router — toàn bộ routes trỏ tới React components.
 * Đã port xong Phase 1-5, không còn HtmlRedirect.
 */
import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AccountDeletionPage } from '@/features/account-deletion/ui/AccountDeletionPage'
import { AssignmentComposerPage } from '@/features/curricula/ui/AssignmentComposerPage'
import { AssignmentEditorPage } from '@/features/curricula/ui/AssignmentEditorPage'
import { ClientAssignmentWorkPage } from '@/features/curricula/ui/ClientAssignmentWorkPage'
import { TherapistAssignmentDetailPage } from '@/features/treatment/ui/TherapistAssignmentDetailPage'
import { NotificationInboxPage } from '@/features/notification-preferences/ui/NotificationInboxPage'
import { NotificationSettingsPage } from '@/features/notification-preferences/ui/NotificationSettingsPage'
import { AboutPage } from '@/pages/AboutPage'
import { AdminAiManagementPage } from '@/pages/AdminAiManagementPage'
import { AdminAlertsPage } from '@/pages/AdminAlertsPage'
import { AdminArticlesPage } from '@/pages/AdminArticlesPage'
import { AdminAuditLogsPage } from '@/pages/AdminAuditLogsPage'
import { AdminAuditStatsPage } from '@/pages/AdminAuditStatsPage'
import { AdminCounselorsPage } from '@/pages/AdminCounselorsPage'
import { AdminCoursesMarketingPage } from '@/pages/AdminCoursesMarketingPage'
import { AdminCrisisResourcesPage } from '@/pages/AdminCrisisResourcesPage'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { AdminFaqPage } from '@/pages/AdminFaqPage'
import { AdminHomeVideosPage } from '@/pages/AdminHomeVideosPage'
import { AdminHowItWorksPage } from '@/pages/AdminHowItWorksPage'
import { AdminLibraryPage } from '@/pages/AdminLibraryPage'
import { AdminMonitoringPage } from '@/pages/AdminMonitoringPage'
import { AdminPartnersPage } from '@/pages/AdminPartnersPage'
import { AdminRateLimitPage } from '@/pages/AdminRateLimitPage'
import { AdminReportsPage } from '@/pages/AdminReportsPage'
import { AdminSessionsPage } from '@/pages/AdminSessionsPage'
import { AdminStatsPage } from '@/pages/AdminStatsPage'
import { AdminTestimonialsPage } from '@/pages/AdminTestimonialsPage'
import { AdminUserDetailPage } from '@/pages/AdminUserDetailPage'
import { AdminUsersPage } from '@/pages/AdminUsersPage'
import { ArticleDetailPage } from '@/pages/ArticleDetailPage'
import { ArticlesPage } from '@/pages/ArticlesPage'
import { ClientArticlesPage } from '@/pages/ClientArticlesPage'
import { ClientChatInboxPage } from '@/pages/ClientChatInboxPage'
import { ClientChatPage } from '@/pages/ClientChatPage'
import { ClientChatThreadPage } from '@/pages/ClientChatThreadPage'
import { ClientCounselorsPage } from '@/pages/ClientCounselorsPage'
import { ClientCrisisSupportPage } from '@/pages/ClientCrisisSupportPage'
import { LegacyCurriculumRedirect } from '@/pages/ClientCurriculumPage'
import { ClientDashboardPage } from '@/pages/ClientDashboardPage'
import { ClientExercisesPage } from '@/pages/ClientExercisesPage'
import { ClientIntakePage } from '@/pages/ClientIntakePage'
import { ClientMoodPage } from '@/pages/ClientMoodPage'
import { ClientMyRequestsPage } from '@/pages/ClientMyRequestsPage'
import { ClientProfilePage } from '@/pages/ClientProfilePage'
import { ClientSessionsPage } from '@/pages/ClientSessionsPage'
import { ContactPage } from '@/pages/ContactPage'
import { CounselorChatInboxPage } from '@/pages/CounselorChatInboxPage'
import { CounselorChatThreadPage } from '@/pages/CounselorChatThreadPage'
import { CounselorDetailPage } from '@/pages/CounselorDetailPage'
import { CounselorsPage } from '@/pages/CounselorsPage'
import { HomePage } from '@/pages/HomePage'
import { LegacyExerciseRedirect } from '@/pages/LegacyExerciseRedirect'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { SupervisorClientsPage } from '@/pages/SupervisorClientsPage'
import { SupervisorDashboardPage } from '@/pages/SupervisorDashboardPage'
import { SupervisorQueuePage } from '@/pages/SupervisorQueuePage'
import { SupervisorReportsPage } from '@/pages/SupervisorReportsPage'
import { SupervisorSessionsPage } from '@/pages/SupervisorSessionsPage'
import { SupervisorThreadsPage } from '@/pages/SupervisorThreadsPage'
import { TherapistClientsPage } from '@/pages/TherapistClientsPage'
import { TherapistCoursesPage } from '@/pages/TherapistCoursesPage'
import { TherapistDashboardPage } from '@/pages/TherapistDashboardPage'
import { TherapistInboxPage } from '@/pages/TherapistInboxPage'
import { TherapistLearningResourcesPage } from '@/pages/TherapistLearningResourcesPage'
import { TherapistNotesPage } from '@/pages/TherapistNotesPage'
import { TherapistProfilePage } from '@/pages/TherapistProfilePage'
import { TherapistSchedulePage } from '@/pages/TherapistSchedulePage'
import { TherapyLearningPage } from '@/pages/TherapyLearningPage'
import { AuthLayout } from '@/shared/components/AuthLayout'
import { DashboardShell } from '@/shared/components/DashboardShell'
import { IntakeGuard } from '@/shared/components/IntakeGuard'
import { PublicLayout } from '@/shared/components/PublicLayout'
import { RoleGuard } from '@/shared/components/RoleGuard'
import { ROLE_ADMIN, ROLE_CLIENT, ROLE_SUPERVISOR, ROLE_THERAPIST } from '@/shared/constants/roles'

export const router = createBrowserRouter([
  // ====== Public marketing routes ======
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/counselors', element: <CounselorsPage /> },
      { path: '/counselors/:id', element: <CounselorDetailPage /> },
      { path: '/articles', element: <ArticlesPage /> },
      { path: '/articles/:id', element: <ArticleDetailPage /> },
    ],
  },

  // ====== Auth pages ======
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },

  // ====== Client dashboard ======
  {
    path: '/client',
    element: (
      <RoleGuard role={ROLE_CLIENT}>
        <DashboardShell role={ROLE_CLIENT} />
      </RoleGuard>
    ),
    children: [
      { index: true, element: <Navigate to="/client/dashboard" replace /> },
      { path: 'dashboard', element: <ClientDashboardPage /> },
      { path: 'intake', element: <ClientIntakePage /> },
      { path: 'crisis-support', element: <ClientCrisisSupportPage /> },
      {
        path: 'counselors',
        element: (
          <IntakeGuard>
            <ClientCounselorsPage />
          </IntakeGuard>
        ),
      },
      { path: 'counselors/:id', element: <CounselorDetailPage context="client" /> },
      { path: 'curriculum', element: <LegacyCurriculumRedirect /> },
      { path: 'curriculum/courses/:courseId', element: <LegacyCurriculumRedirect /> },
      { path: 'sessions', element: <ClientSessionsPage /> },
      { path: 'sessions/courses/:courseId', element: <TherapyLearningPage /> },
      { path: 'sessions/courses/:courseId/workspace', element: <TherapyLearningPage workspace /> },
      // Trang làm bài riêng của client: tab "Bài tập trị liệu" chỉ liệt kê bài
      // được giao, bấm vào một bài mới mở worksheet ở đây. Cùng mô hình với
      // route sửa bài của tham vấn viên (`/therapist/clients/.../assignments/:id/edit`).
      // `courseId` + `sessionNumber` đi qua query để trang dựng đúng đường quay lại.
      { path: 'assignments/:exerciseId/work', element: <ClientAssignmentWorkPage /> },
      { path: 'chat', element: <ClientChatInboxPage /> },
      { path: 'chat/ai', element: <ClientChatPage /> },
      { path: 'chat/:threadId', element: <ClientChatThreadPage /> },
      { path: 'mood', element: <ClientMoodPage /> },
      { path: 'exercises', element: <ClientExercisesPage /> },
      { path: 'quiz', element: <Navigate to="/client/exercises" replace /> },
      { path: 'exercises/quiz/:assignmentId', element: <LegacyExerciseRedirect /> },
      { path: 'quizzes', element: <Navigate to="/client/exercises" replace /> },
      { path: 'quizzes/:assignmentId', element: <LegacyExerciseRedirect /> },
      { path: 'articles', element: <ClientArticlesPage /> },
      { path: 'articles/:id', element: <ArticleDetailPage /> },
      { path: 'my-requests', element: <ClientMyRequestsPage /> },
      { path: 'profile', element: <ClientProfilePage /> },
      // Notification settings (Phase 9)
      { path: 'notifications', element: <NotificationInboxPage /> },
      { path: 'notification-settings', element: <NotificationSettingsPage /> },
      // Right-to-delete (Phase 10)
      { path: 'delete-account', element: <AccountDeletionPage /> },
    ],
  },

  // ====== Therapist dashboard ======
  {
    path: '/therapist',
    element: (
      <RoleGuard role={ROLE_THERAPIST}>
        <DashboardShell role={ROLE_THERAPIST} />
      </RoleGuard>
    ),
    children: [
      { index: true, element: <Navigate to="/therapist/dashboard" replace /> },
      { path: 'dashboard', element: <TherapistDashboardPage /> },
      { path: 'inbox', element: <TherapistInboxPage /> },
      { path: 'clients', element: <TherapistClientsPage /> },
      { path: 'clients/:clientId', element: <TherapyLearningPage /> },
      { path: 'clients/:clientId/courses/:courseId', element: <TherapyLearningPage /> },
      {
        path: 'clients/:clientId/courses/:courseId/workspace',
        element: <TherapyLearningPage workspace />,
      },
      // Trang soạn bài tập của một buổi — route riêng thay cho popup.
      {
        path: 'clients/:clientId/courses/:courseId/assignments/new',
        element: <AssignmentComposerPage />,
      },
      // Trang sửa chi tiết bài đã giao — sửa được cả bảng worksheet, tài liệu
      // và tiêu chí chấm, không chỉ tiêu đề + hướng dẫn.
      {
        path: 'clients/:clientId/courses/:courseId/assignments/:exerciseId/edit',
        element: <AssignmentEditorPage />,
      },
      { path: 'schedule', element: <TherapistSchedulePage /> },
      { path: 'assignments', element: <TherapistLearningResourcesPage /> },
      // Trang chấm/xem chi tiết một bài thực hành — route riêng thay cho cột
      // chi tiết nhồi trong danh sách (xem `TherapistAssignmentLibrary`).
      {
        path: 'assignments/:exerciseId',
        element: <TherapistAssignmentDetailPage />,
      },
      { path: 'quiz-bank', element: <Navigate to="/therapist/assignments?tab=bank" replace /> },
      { path: 'notes', element: <TherapistNotesPage /> },
      { path: 'profile', element: <TherapistProfilePage /> },
      // Chat inbox + thread (Phase 7)
      { path: 'chat', element: <CounselorChatInboxPage /> },
      { path: 'chat/:threadId', element: <CounselorChatThreadPage /> },
      // Kho chương trình giảng dạy (Phase E) — 2 tab: kho chung (read-only) + kho của tôi.
      { path: 'courses', element: <TherapistCoursesPage /> },
      { path: 'courses/:id', element: <TherapistCoursesPage /> },
      // Khoá E2E được quản lý NGAY TRONG khung chat (/therapist/chat).
      // Giữ redirect cho bookmark cũ.
      { path: 'crypto-setup', element: <Navigate to="/therapist/chat" replace /> },
      { path: 'crypto-recovery', element: <Navigate to="/therapist/chat" replace /> },
      { path: 'crypto-rotate', element: <Navigate to="/therapist/chat" replace /> },
      // Notification settings (Phase 9)
      { path: 'notifications', element: <NotificationInboxPage /> },
      { path: 'notification-settings', element: <NotificationSettingsPage /> },
      // Right-to-delete (Phase 10)
      { path: 'delete-account', element: <AccountDeletionPage /> },
    ],
  },

  // ====== Supervisor dashboard ======
  {
    path: '/supervisor',
    element: (
      <RoleGuard role={ROLE_SUPERVISOR}>
        <DashboardShell role={ROLE_SUPERVISOR} />
      </RoleGuard>
    ),
    children: [
      { index: true, element: <Navigate to="/supervisor/dashboard" replace /> },
      { path: 'dashboard', element: <SupervisorDashboardPage /> },
      { path: 'threads', element: <SupervisorThreadsPage /> },
      // Kênh giám sát client ↔ supervisor (Phase C) — viewpoint supervisor.
      { path: 'chat', element: <CounselorChatInboxPage viewpoint="supervisor" /> },
      // Hàng đợi yêu cầu kết nối (Phase D) — supervisor quyết định bác sĩ.
      // Trước đây tách thành `/review` + `/inbox`: cùng đọc
      // `connection_requests`, cùng bảng, chỉ khác bộ nút — trong đó phần lớn
      // nút của `/inbox` trả 403 vì BE chỉ cho TVV của request phản hồi.
      { path: 'queue', element: <SupervisorQueuePage /> },
      // Link cũ — giữ để bookmark/sidebar cũ không chết.
      { path: 'review', element: <Navigate to="/supervisor/queue" replace /> },
      { path: 'inbox', element: <Navigate to="/supervisor/queue" replace /> },
      { path: 'reports', element: <SupervisorReportsPage /> },
      { path: 'ai-management', element: <AdminAiManagementPage /> },
      { path: 'sessions', element: <SupervisorSessionsPage /> },
      { path: 'sessions/:sessionId', element: <SupervisorSessionsPage /> },
      { path: 'clients', element: <SupervisorClientsPage /> },
      { path: 'clients/:clientId', element: <TherapyLearningPage /> },
      { path: 'clients/:clientId/courses/:courseId', element: <TherapyLearningPage /> },
      {
        path: 'clients/:clientId/courses/:courseId/workspace',
        element: <TherapyLearningPage workspace />,
      },
    ],
  },

  // ====== Admin dashboard ======
  {
    path: '/admin',
    element: (
      <RoleGuard role={ROLE_ADMIN}>
        <DashboardShell role={ROLE_ADMIN} />
      </RoleGuard>
    ),
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'ai-management', element: <AdminAiManagementPage /> },
      { path: 'users', element: <AdminUsersPage /> },
      { path: 'users/:id', element: <AdminUserDetailPage /> },
      { path: 'counselors', element: <AdminCounselorsPage /> },
      { path: 'courses', element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'courses-marketing', element: <AdminCoursesMarketingPage /> },
      { path: 'question-bank', element: <Navigate to="/admin/library" replace /> },
      { path: 'articles', element: <AdminArticlesPage /> },
      { path: 'faq', element: <AdminFaqPage /> },
      { path: 'home-videos', element: <AdminHomeVideosPage /> },
      { path: 'how-it-works', element: <AdminHowItWorksPage /> },
      { path: 'partners', element: <AdminPartnersPage /> },
      { path: 'testimonials', element: <AdminTestimonialsPage /> },
      { path: 'crisis-resources', element: <AdminCrisisResourcesPage /> },
      { path: 'stats', element: <AdminStatsPage /> },
      { path: 'library', element: <AdminLibraryPage /> },
      { path: 'alerts', element: <AdminAlertsPage /> },
      { path: 'sessions', element: <AdminSessionsPage /> },
      { path: 'reports', element: <AdminReportsPage /> },
      { path: 'audit-logs', element: <AdminAuditLogsPage /> },
      { path: 'audit-stats', element: <AdminAuditStatsPage /> },
      { path: 'monitoring', element: <AdminMonitoringPage /> },
      { path: 'rate-limit', element: <AdminRateLimitPage /> },
    ],
  },

  // ====== 404 ======
  { path: '/404', element: <NotFoundPage /> },
  { path: '*', element: <Navigate to="/404" replace /> },
])
