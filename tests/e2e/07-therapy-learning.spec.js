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

  test(`LMS: tìm chương trình, hủy có lý do và thẩm tra phiên (${viewport.width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    let role = 'client'
    let dropped = false
    const reason = 'Cần thay đổi lịch sinh hoạt'
    const program = (i) => ({
      curriculum: { id: `course-${i}`, title: `Chương trình ${i}`, summary: 'Thực hành CBT' },
      enrollment: {
        id: `en-${i}`,
        status: i === 0 && dropped ? 'dropped' : 'active',
        progress: 0,
        ...(i === 0 && dropped
          ? { cancelledAt: '2026-11-27T01:00:00Z', cancellationReason: reason }
          : {}),
      },
      sessions: [lesson(1, 'Buổi đầu')],
      appointments: Array.from({ length: 4 }, (_, j) => ({
        id: `a-${i}-${j}`,
        courseId: `course-${i}`,
        sessionNumber: 1,
        scheduledAt: `2099-01-${String(j + 1).padStart(2, '0')}T01:00:00Z`,
        durationMin: 50,
        status: i === 0 && dropped ? 'cancelled' : 'scheduled',
      })),
    })
    await page.route('**/api/v1/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      let body = {}
      if (path.endsWith('/auth/me'))
        body = {
          id: role === 'client' ? 'c-flow' : role === 'therapist' ? 't-flow' : 's-flow',
          role,
          nickname: 'Người dùng',
        }
      else if (path.endsWith('/auth/csrf')) body = { csrfToken: 'test-token' }
      else if (path.endsWith('/sessions/learning/c-flow'))
        body = {
          client: { id: 'c-flow', nickname: 'Khách hàng' },
          programs: Array.from({ length: 12 }, (_, i) => program(i)),
          assignments: [],
          quizzes: [],
        }
      else if (path.endsWith('/curricula/enrollments/en-0/cancel')) {
        expect(route.request().postDataJSON().reason).toBe(reason)
        dropped = true
        body = { changed: true, enrollment: program(0).enrollment, cancelledSessionIds: ['a-0-0'] }
      } else if (path.endsWith('/sessions/inspections'))
        body = {
          sessions: [
            {
              id: 'a-0-0',
              courseTitle: 'Chương trình 0',
              clientName: 'Khách hàng',
              therapistName: 'Tham vấn viên',
              sessionNumber: 1,
              status: 'cancelled',
              durationMin: 50,
              scheduledAt: '2099-01-01T01:00:00Z',
            },
          ],
          total: 1,
        }
      else if (path.endsWith('/sessions/inspections/a-0-0'))
        body = {
          session: {
            id: 'a-0-0',
            clientId: 'c-flow',
            courseId: 'course-0',
            sessionNumber: 1,
            status: 'cancelled',
            durationMin: 50,
          },
          curriculum: { title: 'Chương trình 0' },
          client: { nickname: 'Khách hàng' },
          therapist: { nickname: 'Tham vấn viên' },
          enrollment: program(0).enrollment,
          room: null,
          calls: [
            { id: 'call-1', startedAt: '2026-11-26T01:00:00Z', endedAt: '2026-11-26T01:01:00Z' },
          ],
          recordings: [],
        }
      await route.fulfill({ json: body })
    })
    await page.goto('/client/sessions')
    const catalog = page.getByRole('region', { name: 'Danh sách chương trình', exact: true })
    await expect(catalog).toBeVisible()
    expect(await catalog.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
    const appointments = page.getByRole('region', { name: 'Danh sách lịch hẹn', exact: true })
    expect(await appointments.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
    await page.getByRole('textbox', { name: 'Tìm chương trình' }).fill('Chương trình 0')
    await expect(page.getByRole('heading', { name: 'Chương trình 1', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Hủy chương trình', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Xác nhận hủy chương trình' })).toBeDisabled()
    await page.getByLabel('Lý do hủy (bắt buộc)').fill(reason)
    await page.getByRole('button', { name: 'Xác nhận hủy chương trình' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText(`Lý do: ${reason}`)).toBeVisible()
    role = 'therapist'
    await page.goto('/therapist/clients/c-flow/courses/course-0')
    await expect(page.getByText(`Lý do: ${reason}`)).toBeVisible()
    role = 'supervisor'
    await page.goto('/supervisor/sessions')
    await page.getByRole('link', { name: /Chương trình 0 · Buổi 1/ }).click()
    await expect(page.getByText(`Lý do: ${reason}`)).toBeVisible()
    await expect(page.getByText('Phiên này chưa có phòng hội thoại được mở.')).toBeVisible()
    await expect(page.getByText('Cuộc gọi này chưa có bản ghi âm.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Gọi thoại' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Giao bài tập' })).toHaveCount(0)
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
