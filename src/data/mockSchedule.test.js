/**
 * @file mockSchedule.test.js — unit test overlay lịch (P2.4).
 *
 * Nguyên tắc quan trọng nhất: `schedule.json` là dữ liệu gốc read-only, còn
 * module này chỉ lưu phần chênh lệch. Nếu overlay ghi đè sai, lịch sẽ mất dữ
 * liệu gốc.
 */

import { beforeEach, describe, expect, it } from 'vitest'

import {
  clearScheduleOverlay,
  createScheduleSession,
  getSchedule,
  removeScheduleSession,
  updateScheduleSession,
} from '@/data/mockSchedule'

/** Seed giống cấu trúc schedule.json. */
const SEED = {
  sessions: [
    { id: 'ses-001', title: 'Buổi 1', counselorId: 'counselor-1', type: 'video' },
    { id: 'ses-002', title: 'Buổi 2', counselorId: 'counselor-1', type: 'in_person' },
  ],
  recurringRules: [{ id: 'rec-1' }],
}

beforeEach(() => {
  localStorage.clear()
})

describe('getSchedule', () => {
  it('trả về seed nguyên vẹn khi chưa có overlay', () => {
    const { sessions, recurringRules } = getSchedule(SEED)
    expect(sessions).toHaveLength(2)
    expect(sessions[0].title).toBe('Buổi 1')
    expect(recurringRules).toHaveLength(1)
  })

  it('không mutate seed gốc', () => {
    const seed = { sessions: [{ id: 'a', title: 'A' }] }
    getSchedule(seed)
    expect(seed.sessions[0].title).toBe('A')
    expect(seed.sessions).toHaveLength(1)
  })

  it('chịu được seed undefined', () => {
    expect(getSchedule(undefined).sessions).toEqual([])
  })
})

describe('createScheduleSession', () => {
  it('thêm buổi mới vào cuối danh sách và đọc lại được', () => {
    const created = createScheduleSession({ title: 'Buổi chat', type: 'chat' })
    const { sessions } = getSchedule(SEED)

    expect(sessions).toHaveLength(3)
    expect(sessions[2].id).toBe(created.id)
    expect(sessions[2].title).toBe('Buổi chat')
    // Giá trị mặc định khi không truyền.
    expect(sessions[2].duration).toBe(50)
    expect(sessions[2].status).toBe('scheduled')
  })

  it('giữ type chat đã chọn', () => {
    createScheduleSession({ title: 'Chat ẩn danh', type: 'chat' })
    const { sessions } = getSchedule(SEED)
    expect(sessions.some((s) => s.type === 'chat')).toBe(true)
  })
})

describe('updateScheduleSession', () => {
  it('sửa được buổi đến từ seed (ghi đè lên bản gốc)', () => {
    // base = bản session hiện tại lấy từ seed, mô phỏng store gửi vào.
    const base = getSchedule(SEED).sessions[0]
    updateScheduleSession('ses-001', { type: 'chat' }, base)

    const { sessions } = getSchedule(SEED)
    const updated = sessions.find((s) => s.id === 'ses-001')
    expect(updated.type).toBe('chat')
    // Các trường khác phải giữ nguyên.
    expect(updated.title).toBe('Buổi 1')
    expect(sessions).toHaveLength(2)
  })

  it('trả null khi không có base', () => {
    expect(updateScheduleSession('ses-001', { type: 'chat' }, undefined)).toBeNull()
  })
})

describe('removeScheduleSession', () => {
  it('xoá được buổi đến từ seed bằng cách đánh dấu removed', () => {
    removeScheduleSession('ses-001', SEED.sessions)
    const { sessions } = getSchedule(SEED)
    expect(sessions).toHaveLength(1)
    expect(sessions[0].id).toBe('ses-002')
  })

  it('xoá hẳn buổi chỉ tồn tại trong overlay', () => {
    const created = createScheduleSession({ title: 'Nháp' })
    removeScheduleSession(created.id, SEED.sessions)

    const { sessions } = getSchedule(SEED)
    expect(sessions).toHaveLength(2)
    expect(sessions.some((s) => s.id === created.id)).toBe(false)
  })
})

describe('clearScheduleOverlay', () => {
  it('xoá overlay và quay về seed gốc', () => {
    createScheduleSession({ title: 'Buổi chat', type: 'chat' })
    removeScheduleSession('ses-001', SEED.sessions)
    clearScheduleOverlay()

    const { sessions } = getSchedule(SEED)
    expect(sessions).toHaveLength(2)
    expect(sessions[0].title).toBe('Buổi 1')
  })
})
