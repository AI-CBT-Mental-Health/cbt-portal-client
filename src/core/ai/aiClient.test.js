/**
 * aiClient — retry khi BE trả `{ result: null }`.
 *
 * Provider đôi khi trả HTTP 200 với `result: null` (model "câm"). Một lần gọi
 * hỏng tạm thời không nên thành toast "AI không trả lời" trên UI, nên client
 * thử lại một lần trước khi trả null.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/http/httpClient', () => ({
  httpClient: { post: vi.fn(), get: vi.fn() },
}))

const { httpClient } = await import('@/core/http/httpClient')
const { coachThoughtRecord, generateQuizLlm } = await import('@/core/ai/aiClient')

const RESULT = {
  distortions: [{ type: 'mind-reading', confidence: 0.8, reason: 'đoán ý người khác' }],
  socraticQuestions: ['Có bằng chứng nào?', 'Còn cách nhìn khác?'],
  balancedThought: 'Mình có thể ưu tiên việc quan trọng trước.',
  reframingPrompt: 'Thử nhìn lại tuần vừa rồi.',
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('coachThoughtRecord', () => {
  it('trả result khi BE trả ngay lần đầu', async () => {
    httpClient.post.mockResolvedValueOnce({ result: RESULT })

    const out = await coachThoughtRecord('Mình không làm kịp đâu.')

    expect(out).toEqual(RESULT)
    expect(httpClient.post).toHaveBeenCalledTimes(1)
  })

  it('thử lại khi lần đầu BE trả result null', async () => {
    httpClient.post
      .mockResolvedValueOnce({ result: null })
      .mockResolvedValueOnce({ result: RESULT })

    const out = await coachThoughtRecord('Mình không làm kịp đâu.')

    expect(out).toEqual(RESULT)
    expect(httpClient.post).toHaveBeenCalledTimes(2)
  })

  it('thử lại khi request thất bại (network/5xx)', async () => {
    httpClient.post
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce({ result: RESULT })

    const out = await coachThoughtRecord('Mình không làm kịp đâu.')

    expect(out).toEqual(RESULT)
    expect(httpClient.post).toHaveBeenCalledTimes(2)
  })

  it('trả null khi cả 2 lần đều rỗng', async () => {
    httpClient.post.mockResolvedValue({ result: null })

    const out = await coachThoughtRecord('Mình không làm kịp đâu.')

    expect(out).toBeNull()
    expect(httpClient.post).toHaveBeenCalledTimes(2)
  })

  it('không gọi BE khi input rỗng', async () => {
    expect(await coachThoughtRecord('   ')).toBeNull()
    expect(httpClient.post).not.toHaveBeenCalled()
  })
})

describe('generateQuizLlm', () => {
  it('thử lại khi lần đầu rỗng', async () => {
    httpClient.post
      .mockResolvedValueOnce({ result: null })
      .mockResolvedValueOnce({ result: { questions: [] } })

    const out = await generateQuizLlm('CBT cơ bản')

    expect(out).toEqual({ questions: [] })
    expect(httpClient.post).toHaveBeenCalledTimes(2)
  })
})
