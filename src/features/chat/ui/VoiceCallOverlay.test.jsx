import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { CALL_IDLE } from '../domain/callState.js'

import { VoiceCallOverlay } from './VoiceCallOverlay'

const base = { ...CALL_IDLE, callId: 'k1', threadId: 't1', peerId: 'p1', peerName: 'Client Demo' }

function renderOverlay(state) {
  const handlers = {
    onAccept: vi.fn(),
    onReject: vi.fn(),
    onHangup: vi.fn(),
    onToggleMute: vi.fn(),
  }
  render(<VoiceCallOverlay state={state} {...handlers} />)
  return handlers
}

describe('VoiceCallOverlay', () => {
  it('không render gì khi idle', () => {
    renderOverlay(CALL_IDLE)
    expect(screen.queryByTestId('voice-call-overlay')).toBeNull()
  })

  it('cuộc gọi đến: nút nghe + từ chối', () => {
    const h = renderOverlay({ ...base, status: 'incoming' })
    expect(screen.getByText('Client Demo')).toBeTruthy()
    expect(screen.getByText('Cuộc gọi thoại đến…')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Nghe máy' }))
    fireEvent.click(screen.getByRole('button', { name: 'Từ chối' }))
    expect(h.onAccept).toHaveBeenCalledOnce()
    expect(h.onReject).toHaveBeenCalledOnce()
  })

  it('đang gọi đi: chỉ có nút huỷ', () => {
    const h = renderOverlay({ ...base, status: 'outgoing' })
    expect(screen.getByText('Đang gọi…')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Nghe máy' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Kết thúc cuộc gọi' }))
    expect(h.onHangup).toHaveBeenCalledOnce()
  })

  it('đang nói chuyện: đồng hồ + tắt/bật mic', () => {
    const h = renderOverlay({ ...base, status: 'active', startedAt: Date.now() })
    expect(screen.getByTestId('voice-call-timer').textContent).toBe('00:00')
    fireEvent.click(screen.getByRole('button', { name: 'Tắt micro' }))
    expect(h.onToggleMute).toHaveBeenCalledOnce()
  })

  it('mic đã tắt: nhãn nút đổi thành bật micro', () => {
    renderOverlay({ ...base, status: 'active', startedAt: Date.now(), muted: true })
    expect(screen.getByRole('button', { name: 'Bật micro' })).toBeTruthy()
  })

  it('đã kết thúc: hiện lý do, không còn nút điều khiển', () => {
    renderOverlay({ ...base, status: 'ended', reason: 'rejected' })
    expect(screen.getByText('Cuộc gọi bị từ chối')).toBeTruthy()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
})
