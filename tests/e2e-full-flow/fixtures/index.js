/**
 * @file Test fixtures — tự động khởi tạo các Page Object Model thường dùng.
 *
 * Dùng Playwright custom fixture (extend `test`) để test chỉ cần:
 *
 *   import { test, expect } from './fixtures/index.js'
 *
 *   test('đăng ký user', async ({ registerPage }) => {
 *     await registerPage.goto()
 *     ...
 *   })
 *
 * Tất cả POM được tạo tự động với `page` được Playwright inject sẵn.
 *
 * Mở rộng: thêm fixture mới → thêm property vào object trả về trong
 * `cbtTest` dưới đây.
 */

import { test as base } from '@playwright/test'

import { RegisterPage } from '../pages/register.page.js'
import { LoginPage } from '../pages/login.page.js'
import { ClientIntakePage } from '../pages/client-intake.page.js'
import { ClientCounselorsPage } from '../pages/client-counselors.page.js'
import { CounselorDetailPage } from '../pages/counselor-detail.page.js'
import { RequestConnectionModal } from '../pages/request-connection-modal.page.js'
import { ChatThreadPage } from '../pages/chat-thread.page.js'
import { TherapistInboxPage } from '../pages/therapist-inbox.page.js'
import { AdminCounselorsPage } from '../pages/admin-counselors.page.js'
import { DashboardPage } from '../pages/dashboard.page.js'

export const test = base.extend({
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  intakePage: async ({ page }, use) => use(new ClientIntakePage(page)),
  counselorsPage: async ({ page }, use) => use(new ClientCounselorsPage(page)),
  counselorDetailPage: async ({ page }, use) => use(new CounselorDetailPage(page)),
  requestModal: async ({ page }, use) => use(new RequestConnectionModal(page)),
  chatThreadPage: async ({ page }, use) => use(new ChatThreadPage(page)),
  therapistInboxPage: async ({ page }, use) => use(new TherapistInboxPage(page)),
  adminCounselorsPage: async ({ page }, use) => use(new AdminCounselorsPage(page)),

  /**
   * Fixture `dashboard` tạo theo `role` — dùng khi cần parametrized.
   * Mặc định = 'client'. Có thể override: `test('...', async ({ dashboard }) => {})`
   * hoặc dùng `test.use({ dashboardRole: 'therapist' })`.
   */
  dashboard: async ({ page }, use) => {
    // default role = client; test cần role khác sẽ tự new DashboardPage(page, role).
    await use(new DashboardPage(page, 'client'))
  },
})

export { expect } from '@playwright/test'
