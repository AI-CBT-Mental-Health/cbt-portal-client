/**
 * @file Test AI matching rationale trên ClientCounselorsPage.
 *
 * LLM (`/ai/matching/suggest`) đề xuất specialty/population + matchRationale
 * từ intakeText. Trang này tự gọi khi mount nếu có intakeText từ state.
 */
import { test, expect } from '@playwright/test'
import { loginAs, expectAiSuccess } from './_helpers.js'

test.describe.serial('ClientCounselorsPage — AI Matching Rationale', () => {
  test('matchRationale + suggestedSpecialties từ kimi-k3', async ({ page }) => {
    await loginAs(page, 'client')

    // Đặt listener TRƯỚC khi navigate (matching mutate ngay khi mount).
    const rationalePromise = expectAiSuccess(page, '/ai/matching/suggest')

    // Truyền intakeText qua location.state (giả lập flow từ ClientIntakePage).
    await page.goto('/client/counselors', {
      state: {
        intakeText:
          'Mình 28 tuổi, dạo này thường xuyên mất ngủ và lo lắng về công việc. Mình cảm thấy căng thẳng kéo dài 3 tháng nay, đôi khi có suy nghĩ tiêu cực.',
        ageGroup: '26-35',
        specialtyNeeded: 'anxiety',
        populations: ['adults', 'professionals'],
        phqResult: { score: 14, crisis: false },
      },
    })

    const matching = await rationalePromise

    expect(Array.isArray(matching.suggestedSpecialties)).toBe(true)
    expect(matching.suggestedSpecialties.length).toBeGreaterThan(0)
    expect(typeof matching.matchRationale).toBe('string')
    expect(matching.matchRationale.length).toBeGreaterThan(20)
    expect(Array.isArray(matching.suggestedPopulations ?? [])).toBe(true)

    // UI phải render rationale trong card "AI gợi ý".
    await expect(page.getByText(/AI gợi ý|AI đang phân tích/i).first()).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByText(matching.matchRationale.substring(0, 30))).toBeVisible({
      timeout: 15_000,
    })
  })
})