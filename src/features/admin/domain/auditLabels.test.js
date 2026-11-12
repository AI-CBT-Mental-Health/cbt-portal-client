import { describe, expect, it } from 'vitest'

import { actionLabel, entityLabel, isKnownAction, isKnownEntity } from './auditLabels'

describe('actionLabel', () => {
  it('dịch action kỹ thuật sang tiếng Việt', () => {
    expect(actionLabel('crypto_setup')).toBe('Thiết lập khoá mã hoá')
    expect(actionLabel('chat_message_sent')).toBe('Gửi tin nhắn trò chuyện')
    expect(actionLabel('delete')).toBe('Xoá')
    expect(actionLabel('create')).toBe('Tạo')
    expect(actionLabel('update')).toBe('Cập nhật')
  })

  it('fallback về chính khoá gốc khi chưa có nhãn', () => {
    expect(actionLabel('some_new_action')).toBe('some_new_action')
    expect(actionLabel('')).toBe('Hệ thống')
    expect(actionLabel(undefined)).toBe('Hệ thống')
  })

  it('báo biết action đã có nhãn hay chưa', () => {
    expect(isKnownAction('crypto_setup')).toBe(true)
    expect(isKnownAction('some_new_action')).toBe(false)
  })
})

describe('entityLabel', () => {
  it('dịch entity kỹ thuật sang tiếng Việt', () => {
    expect(entityLabel('user_e2e_key')).toBe('Khoá mã hoá E2E')
    expect(entityLabel('chat_message')).toBe('Tin nhắn')
    expect(entityLabel('handouts')).toBe('Tài liệu handout')
  })

  it('fallback về chính khoá gốc khi chưa có nhãn', () => {
    expect(entityLabel('brand_new_table')).toBe('brand_new_table')
    expect(entityLabel('')).toBe('—')
    expect(entityLabel(undefined)).toBe('—')
  })

  it('báo biết entity đã có nhãn hay chưa', () => {
    expect(isKnownEntity('user_e2e_key')).toBe(true)
    expect(isKnownEntity('brand_new_table')).toBe(false)
  })
})
