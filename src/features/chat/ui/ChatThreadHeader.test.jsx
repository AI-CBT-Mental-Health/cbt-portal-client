import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { VoiceCallContext } from '../data/voiceCallContext.js'
import { CALL_IDLE } from '../domain/callState.js'

import { ChatThreadHeader } from './ChatThreadHeader'

vi.mock('./AssignDialog.jsx', () => ({ AssignDialog: () => null }))

const care = {
  id: 't1',
  kind: 'care',
  clientId: 'c1',
  counselorId: 'b1',
  supervisorId: null,
  clientAlias: 'rpj6',
  clientName: 'Client Demo',
  counselorName: 'Trần Hà',
  access: 'member',
}

function renderHeader(props, call = {}) {
  const voice = {
    available: true,
    state: CALL_IDLE,
    startCall: vi.fn(),
    accept: vi.fn(),
    reject: vi.fn(),
    hangup: vi.fn(),
    toggleMute: vi.fn(),
    ...call,
  }
  render(
    <MemoryRouter>
      <VoiceCallContext.Provider value={voice}>
        <ChatThreadHeader {...props} />
      </VoiceCallContext.Provider>
    </MemoryRouter>,
  )
  return voice
}

describe('ChatThreadHeader', () => {
  it('nhân viên thấy tên thật của bệnh nhân', () => {
    renderHeader({ thread: care, currentUserRole: 'therapist', currentUserId: 'b1' })
    expect(screen.getByRole('heading', { name: 'Client Demo' })).toBeTruthy()
  })

  it('bấm gọi thoại → startCall với người bên kia', () => {
    const voice = renderHeader({ thread: care, currentUserRole: 'therapist', currentUserId: 'b1' })
    fireEvent.click(screen.getByRole('button', { name: 'Gọi thoại' }))
    expect(voice.startCall).toHaveBeenCalledWith({
      threadId: 't1',
      peerId: 'c1',
      peerName: 'Client Demo',
    })
  })

  it('client cũng gọi được cho bác sĩ', () => {
    const voice = renderHeader({ thread: care, currentUserRole: 'client', currentUserId: 'c1' })
    fireEvent.click(screen.getByRole('button', { name: 'Gọi thoại' }))
    expect(voice.startCall).toHaveBeenCalledWith(
      expect.objectContaining({ peerId: 'b1', peerName: 'Trần Hà' }),
    )
  })

  it('supervisor trong kênh giám sát gọi được cho client', () => {
    const sup = { ...care, kind: 'supervision', counselorId: null, supervisorId: 's1' }
    const voice = renderHeader({ thread: sup, currentUserRole: 'supervisor', currentUserId: 's1' })
    fireEvent.click(screen.getByRole('button', { name: 'Gọi thoại' }))
    expect(voice.startCall).toHaveBeenCalledWith(expect.objectContaining({ peerId: 'c1' }))
  })

  it('đang trong cuộc gọi khác → nút gọi bị disable', () => {
    renderHeader(
      { thread: care, currentUserRole: 'therapist', currentUserId: 'b1' },
      { state: { ...CALL_IDLE, status: 'active' } },
    )
    expect(screen.getByRole('button', { name: 'Gọi thoại' }).disabled).toBe(true)
  })

  it('observer: nhãn quan sát, không có nút gọi', () => {
    renderHeader({
      thread: { ...care, access: 'observer' },
      currentUserRole: 'supervisor',
      currentUserId: 's9',
    })
    expect(screen.getByTestId('chat-header-observer-badge').textContent).toContain('Trần Hà')
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
  })
})

describe('ChatThreadHeader — presence', () => {
  it('peer online → dot emerald + "Đang hoạt động"', () => {
    renderHeader({
      thread: care,
      currentUserRole: 'therapist',
      currentUserId: 'b1',
      peerPresence: { online: true, lastSeenAt: '2026-11-05T08:00:00.000Z' },
    })
    expect(screen.getByTestId('chat-header-presence').textContent).toContain('Đang hoạt động')
    expect(screen.getByTestId('chat-header-online-dot')).toBeTruthy()
  })

  it('peer offline + lastSeenAt → "Hoạt động X phút trước", không có dot emerald', () => {
    renderHeader({
      thread: care,
      currentUserRole: 'therapist',
      currentUserId: 'b1',
      peerPresence: {
        online: false,
        lastSeenAt: new Date(Date.now() - 5 * 60_000).toISOString(),
      },
    })
    const presence = screen.getByTestId('chat-header-presence')
    expect(presence.textContent).toContain('Hoạt động 5 phút trước')
    expect(screen.queryByTestId('chat-header-online-dot')).toBeNull()
  })

  it('không có dữ liệu presence → "Ngoại tuyến"', () => {
    renderHeader({ thread: care, currentUserRole: 'therapist', currentUserId: 'b1' })
    expect(screen.getByTestId('chat-header-presence').textContent).toContain('Ngoại tuyến')
    expect(screen.queryByTestId('chat-header-online-dot')).toBeNull()
  })
})
