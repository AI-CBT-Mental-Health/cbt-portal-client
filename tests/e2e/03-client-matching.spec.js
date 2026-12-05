import { test, expect } from '@playwright/test'

const user = { id: 'test-client', role: 'client', fullName: 'Người dùng kiểm thử' }
const profile = (id, specialty = ['Lo âu']) => ({
  id,
  fullName: `Chuyên gia ${id} (@TESTCODE)`,
  nickname: `Chuyên gia ${id}`,
  title: 'Tham vấn viên',
  specialty,
  pricePerSession: 500000,
  aiExplanation: `AI chọn ${id} vì chuyên môn lo âu phù hợp với đánh giá của bạn.`,
})

async function prepare(page, result) {
  await page.addInitScript((account) => {
    localStorage.setItem('cbt-auth', JSON.stringify({ state: { user: account }, version: 0 }))
  }, user)
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    let body = {}
    if (path.endsWith('/auth/me')) body = user
    if (path.endsWith('/dashboard/client')) body = { profile: null, phq9History: [], counts: {} }
    // IntakeGuard dùng `GET /intake` làm dấu hiệu đã làm đánh giá.
    if (path.endsWith('/intake')) body = { intake: { id: 'i-1', completedAt: '2026-10-01' } }
    if (path.endsWith('/counselors/match/ai')) body = result
    if (path.endsWith('/counselors/t-4')) body = profile('t-4', ['Gia đình'])
    if (path.endsWith('/connection-requests')) body = { requests: [] }
    await route.fulfill({ json: body })
  })
  await page.goto('/client/counselors')
}

test('three AI explanations survive reload and other specialty is clear before connecting', async ({
  page,
}) => {
  await prepare(page, {
    status: 'ready',
    counselors: ['t-1', 't-2', 't-3'].map((id) => profile(id)),
    otherCounselors: [profile('t-4', ['Gia đình'])],
    specialtyNeeded: ['Lo âu'],
  })
  await expect(
    page.getByRole('heading', { name: '3 chuyên gia phù hợp nhất do AI đề xuất' }),
  ).toBeVisible()
  for (const id of ['t-1', 't-2', 't-3'])
    await expect(page.getByText(profile(id).aiExplanation)).toBeVisible()
  await expect(page.getByRole('heading', { name: /TESTCODE/ })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Chuyên gia t-1', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText(profile('t-2').aiExplanation)).toBeVisible()
  await expect(page.getByText('Không thuộc gợi ý của AI')).toBeVisible()
  await expect(page.getByText('Chuyên môn: Gia đình')).toBeVisible()
  await page.getByRole('link', { name: /Chuyên gia t-4/ }).click()
  await page.getByRole('button', { name: 'Yêu cầu kết nối' }).click()
  await expect(page.getByText('Kiểm tra chuyên môn trước khi kết nối')).toBeVisible()
  await expect(page.getByText('Chuyên môn: Gia đình')).toBeVisible()
})

for (const [status, title] of [
  ['ai_unavailable', 'AI hiện không hoạt động'],
  ['no_match', 'Chưa có chuyên gia phù hợp'],
]) {
  test(`explicit reason for empty result: ${status}`, async ({ page }) => {
    await prepare(page, { status, counselors: [], otherCounselors: [profile('t-4', ['Gia đình'])] })
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.getByText('Không thuộc gợi ý của AI')).toBeVisible()
    if (status === 'ai_unavailable')
      await expect(page.getByRole('button', { name: 'Thử lại gợi ý AI' })).toBeVisible()
  })
}
