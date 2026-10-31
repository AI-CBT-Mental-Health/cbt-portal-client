import { describe, expect, it } from 'vitest'

import { CALL_IDLE, callReducer, formatCallDuration, isCallBusy } from './callState'

const outgoing = {
  type: 'OUTGOING_STARTED',
  callId: 'k1',
  threadId: 't1',
  peerId: 'c1',
  peerName: 'A',
}

describe('callReducer', () => {
  it('idle → outgoing khi bắt đầu gọi', () => {
    const s = callReducer(CALL_IDLE, outgoing)
    expect(s.status).toBe('outgoing')
    expect(s.callId).toBe('k1')
    expect(s.muted).toBe(false)
  })

  it('idle → incoming khi có lời mời', () => {
    const s = callReducer(CALL_IDLE, { ...outgoing, type: 'INCOMING_RECEIVED' })
    expect(s.status).toBe('incoming')
  })

  it('không nhận lời mời mới khi đang bận', () => {
    const busy = callReducer(CALL_IDLE, outgoing)
    const s = callReducer(busy, { ...outgoing, type: 'INCOMING_RECEIVED', callId: 'k2' })
    expect(s).toBe(busy)
  })

  it('accepted → connecting → active với startedAt', () => {
    let s = callReducer(CALL_IDLE, outgoing)
    s = callReducer(s, { type: 'ACCEPTED', callId: 'k1' })
    expect(s.status).toBe('connecting')
    s = callReducer(s, { type: 'CONNECTED', callId: 'k1', at: 1000 })
    expect(s.status).toBe('active')
    expect(s.startedAt).toBe(1000)
  })

  it('bỏ qua event của cuộc gọi khác', () => {
    const s = callReducer(CALL_IDLE, outgoing)
    expect(callReducer(s, { type: 'ACCEPTED', callId: 'other' })).toBe(s)
    expect(callReducer(s, { type: 'ENDED', callId: 'other', reason: 'x' })).toBe(s)
  })

  it('ENDED giữ thông tin cuộc gọi + lý do, RESET về idle', () => {
    let s = callReducer(CALL_IDLE, outgoing)
    s = callReducer(s, { type: 'ENDED', callId: 'k1', reason: 'rejected' })
    expect(s.status).toBe('ended')
    expect(s.reason).toBe('rejected')
    expect(s.peerName).toBe('A')
    expect(callReducer(s, { type: 'RESET' })).toBe(CALL_IDLE)
  })

  it('MUTE_TOGGLED đảo trạng thái mic', () => {
    let s = callReducer(CALL_IDLE, outgoing)
    s = callReducer(s, { type: 'MUTE_TOGGLED' })
    expect(s.muted).toBe(true)
    expect(callReducer(CALL_IDLE, { type: 'MUTE_TOGGLED' })).toBe(CALL_IDLE)
  })
})

describe('isCallBusy', () => {
  it('idle và ended không bận', () => {
    expect(isCallBusy(CALL_IDLE)).toBe(false)
    expect(isCallBusy({ status: 'ended' })).toBe(false)
    expect(isCallBusy({ status: 'active' })).toBe(true)
  })
})

describe('formatCallDuration', () => {
  it('định dạng mm:ss và h:mm:ss', () => {
    expect(formatCallDuration(0)).toBe('00:00')
    expect(formatCallDuration(65_000)).toBe('01:05')
    expect(formatCallDuration(3_725_000)).toBe('1:02:05')
  })
})
