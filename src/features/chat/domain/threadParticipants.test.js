import { describe, expect, it } from 'vitest'

import {
  callPeerOf,
  clientDisplayName,
  isObserverThread,
  peerDisplayName,
  senderDisplayName,
} from './threadParticipants'

const care = {
  id: 't1',
  kind: 'care',
  clientId: 'c1',
  counselorId: 'b1',
  supervisorId: null,
  clientAlias: 'rpj6',
  clientName: 'Nguyễn Văn A',
  counselorName: 'Trần Hà',
  supervisorName: null,
  access: 'member',
}

const supervision = {
  ...care,
  id: 't2',
  kind: 'supervision',
  counselorId: null,
  counselorName: null,
  supervisorId: 's1',
  supervisorName: 'Lê Giám Sát',
}

describe('clientDisplayName', () => {
  it('ưu tiên tên thật khi BE trả clientName', () => {
    expect(clientDisplayName(care)).toBe('Nguyễn Văn A')
  })

  it('fallback alias khi không có tên thật', () => {
    expect(clientDisplayName({ ...care, clientName: null })).toBe('Bệnh nhân #RPJ6')
  })
})

describe('isObserverThread', () => {
  it('true chỉ khi access = observer', () => {
    expect(isObserverThread({ ...care, access: 'observer' })).toBe(true)
    expect(isObserverThread(care)).toBe(false)
    expect(isObserverThread(null)).toBe(false)
  })
})

describe('callPeerOf', () => {
  it('bác sĩ gọi → client', () => {
    expect(callPeerOf(care, 'b1')).toBe('c1')
  })

  it('client gọi trong thread chăm sóc → bác sĩ', () => {
    expect(callPeerOf(care, 'c1')).toBe('b1')
  })

  it('client gọi trong thread giám sát → giám sát viên', () => {
    expect(callPeerOf(supervision, 'c1')).toBe('s1')
  })

  it('observer không gọi được', () => {
    expect(callPeerOf({ ...care, access: 'observer' }, 's9')).toBeNull()
  })

  it('người ngoài thread không gọi được', () => {
    expect(callPeerOf(care, 'x')).toBeNull()
  })
})

describe('peerDisplayName', () => {
  it('nhân viên thấy tên client', () => {
    expect(peerDisplayName(care, 'b1')).toBe('Nguyễn Văn A')
    expect(peerDisplayName(supervision, 's1')).toBe('Nguyễn Văn A')
  })

  it('client thấy tên bác sĩ / giám sát viên', () => {
    expect(peerDisplayName(care, 'c1')).toBe('Trần Hà')
    expect(peerDisplayName(supervision, 'c1')).toBe('Lê Giám Sát')
  })
})

describe('senderDisplayName', () => {
  it('đặt tên theo vai trò người gửi', () => {
    expect(senderDisplayName({ senderRole: 'client' }, care)).toBe('Nguyễn Văn A')
    expect(senderDisplayName({ senderRole: 'counselor' }, care)).toBe('Trần Hà')
    expect(senderDisplayName({ senderRole: 'supervisor' }, supervision)).toBe('Lê Giám Sát')
  })

  it('fallback nhãn chung khi thiếu tên', () => {
    expect(senderDisplayName({ senderRole: 'counselor' }, { ...care, counselorName: null })).toBe(
      'Tham vấn viên',
    )
    expect(senderDisplayName({ senderRole: 'supervisor' }, care)).toBe('Giám sát viên')
  })
})
