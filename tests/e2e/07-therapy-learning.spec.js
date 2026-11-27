import { test, expect } from '@playwright/test'

// Browser contract tests isolate learning interactions from demo account data.
const lesson = (number, title) => ({
  number,
  title,
  durationMin: 50,
  objectives: ['Hiểu cảm xúc'],
  agenda: ['Thảo luận'],
  materials: [],
  lessonPlan: '<p>Nội dung học liệu an toàn</p>',
})

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`LMS: cuộn danh sách buổi, thư viện và câu hỏi trong khung (${viewport.width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    const user = { id: 'c-scroll', role: 'client', nickname: 'Khách hàng' }
    await page.route('**/api/v1/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      let body = {}
      if (path.endsWith('/auth/me')) body = user
      else if (path.endsWith('/sessions/learning/c-scroll'))
        body = {
          client: user,
          assignments: [],
          quizzes: [],
          programs: [
            {
              enrollment: { id: 'e-scroll', status: 'active', progress: 0 },
              curriculum: {
                id: 'scroll-course',
                title: 'Chương trình cuộn',
                sessionDurationMin: 50,
              },
              sessions: Array.from({ length: 20 }, (_, i) => lesson(i + 1, `Buổi học ${i + 1}`)),
              appointments: [],
            },
          ],
        }
      else if (path.endsWith('/handouts'))
        body = {
          handouts: Array.from({ length: 21 }, (_, i) => ({
            id: `h-${i}`,
            title: `Mẫu thực hành ${i + 1}`,
            category: 'cognitive',
            description: 'Hướng dẫn tham khảo cho bài thực hành CBT.',
          })),
        }
      await route.fulfill({ json: body })
    })
    await page.goto('/client/sessions/courses/scroll-course?tab=library')
    const sessions = page.getByRole('region', { name: 'Danh sách buổi học' })
    const exercises = page.getByRole('region', { name: 'Bài tập và ôn tập của buổi' })
    const assertScrollable = async (region) => {
      expect(
        await region.evaluate((el) => {
          const height = el.clientHeight
          el.scrollTop = el.scrollHeight
          return el.scrollHeight > height && el.scrollTop > 0 && height <= window.innerHeight * 0.71
        }),
      ).toBe(true)
    }
    await expect(sessions).toBeVisible()
    await assertScrollable(sessions)
    await expect(page.getByText('Mẫu thực hành 21', { exact: true })).toBeAttached()
    await assertScrollable(exercises)
    await exercises.evaluate((el) => {
      el.scrollTop = 0
    })
    await page.getByRole('tab', { name: 'Ôn tập nhanh' }).click()
    await page.getByRole('button', { name: /Bắt đầu ôn tập/ }).click()
    await expect(
      page.getByRole('list', { name: 'Câu hỏi quiz' }).locator(':scope > li'),
    ).toHaveCount(5)
    await assertScrollable(exercises)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })

  test(`LMS: chọn chương trình, chọn buổi và lưu chỉnh sửa (${viewport.width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    const user = {
      id: 't-lms',
      role: 'therapist',
      nickname: 'Tham vấn viên',
      fullName: 'Tham vấn viên',
    }
    let title = 'Trầm cảm'
    const payload = () => ({
      client: { id: 'c-lms', nickname: 'Bông', uniqueCode: '@bong' },
      quizzes: [],
      assignments: [],
      programs: [
        {
          enrollment: { id: 'e1', status: 'active', progress: 25 },
          curriculum: {
            id: 'depression',
            title,
            authorCounselorId: user.id,
            sessionDurationMin: 50,
            targetSpecialty: ['Trầm cảm'],
          },
          sessions: [lesson(1, 'Nhận diện cảm xúc'), lesson(2, 'Mô hình ABC')],
          appointments: [],
        },
        {
          enrollment: { id: 'e2', status: 'completed', progress: 100 },
          curriculum: { id: 'breakup', title: 'Vượt qua chia tay' },
          sessions: [],
          appointments: [],
        },
      ],
    })
    await page.route('**/api/v1/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      let body = {}
      if (path.endsWith('/auth/me')) body = user
      else if (path.endsWith('/auth/csrf')) body = { csrfToken: 'browser-contract-token' }
      else if (path.endsWith('/sessions/learning/c-lms')) body = payload()
      else if (path.endsWith('/curricula/depression') && route.request().method() === 'PATCH') {
        title = route.request().postDataJSON().title
        body = { id: 'depression', title }
      } else if (path.endsWith('/chat/threads')) body = { threads: [] }
      await route.fulfill({ json: body })
    })
    await page.goto('/therapist/clients/c-lms')
    await expect(page.getByRole('heading', { name: 'Bông' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Vượt qua chia tay' })).toBeVisible()
    await page.getByRole('link', { name: /Trầm cảm/ }).click()
    await page.getByRole('button', { name: /Mô hình ABC/ }).click()
    await expect(page.getByText('Nội dung học liệu an toàn')).toBeVisible()
    await page.getByRole('button', { name: 'Phòng phiên', exact: true }).click()
    await expect(page.getByText(/Chưa có lịch hẹn/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Gọi thoại' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Chỉnh sửa chương trình' }).click()
    await page
      .getByLabel('Tên chương trình giảng dạy', { exact: true })
      .fill('Trầm cảm đã cập nhật')
    await page.getByRole('button', { name: /Lưu thay đổi/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Trầm cảm đã cập nhật', exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })
}
