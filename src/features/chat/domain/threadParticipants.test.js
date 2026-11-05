import { describe, expect, it } from 'vitest'

import {
  clientDisplayName,
  peerDisplayName,
  senderDisplayName,
} from './threadParticipants.js'

const careThread = {
  id: 't1',
  kind: 'care',
  clientId: 'c1',
  counselorId: 'b1',
  supervisorId: null,
  clientAlias: 'rpj6',
  clientName: 'Nguyễn Văn A',
  counselorName: 'Trần Hà',
  access: 'member',
}

const supervisionThread = {
  id: 't2',
  kind: 'supervision',
  clientId: 'c1',
  counselorId: null,
  supervisorId: 's1',
  clientAlias: 'rpj6',
  clientName: 'Nguyễn Văn A',
  counselorName: null,
  supervisorName: 'Đỗ V.F',
  access: 'member',
}

describe('clientDisplayName', () => {
  it('có clientName → dùng tên', () => {
    expect(clientDisplayName(careThread)).toBe('Nguyễn Văn A')
  })

  it('không có clientName → fallback alias', () => {
    expect(clientDisplayName({ ...careThread, clientName: null })).toBeTruthy()
  })
})

describe('peerDisplayName', () => {
  it('client xem → tên bác sĩ', () => {
    expect(peerDisplayName(careThread, 'c1')).toBe('Trần Hà')
  })

  it('client xem thread giám sát → tên giám sát viên', () => {
    expect(peerDisplayName(supervisionThread, 'c1')).toBe('Đỗ V.F')
  })

  it('client KHÔNG BAO GIỜ thấy fallback là tên pháp lý của bác sĩ', () => {
    // Không có counselorName → fallback phải là nhãn chức danh, không phải tên.
    const noName = { ...careThread, counselorName: null }
    const label = peerDisplayName(noName, 'c1')
    expect(label).toBe('Tham vấn viên')
    expect(label).not.toMatch(/Trần Hà/)
  })

  it('client xem thread giám sát không có tên → fallback "Giám sát viên"', () => {
    const noName = { ...supervisionThread, supervisorName: null }
    expect(peerDisplayName(noName, 'c1')).toBe('Giám sát viên')
  })

  it('nhân viên xem → tên client', () => {
    expect(peerDisplayName(careThread, 'b1')).toBe('Nguyễn Văn A')
  })
})

describe('senderDisplayName', () => {
  it('tin của client → tên client', () => {
    expect(senderDisplayName({ senderRole: 'client' }, careThread)).toBe('Nguyễn Văn A')
  })

  it('tin của bác sĩ → tên bác sĩ', () => {
    expect(senderDisplayName({ senderRole: 'counselor' }, careThread)).toBe('Trần Hà')
  })

  it('tin của bác sĩ khi không có tên → "Tham vấn viên"', () => {
    expect(senderDisplayName({ senderRole: 'counselor' }, { ...careThread, counselorName: null })).toBe(
      'Tham vấn viên',
    )
  })

  it('tin của giám sát viên → tên giám sát viên', () => {
    expect(senderDisplayName({ senderRole: 'supervisor' }, supervisionThread)).toBe('Đỗ V.F')
  })

  it('role lạ → chuỗi rỗng', () => {
    expect(senderDisplayName({ senderRole: 'system' }, careThread)).toBe('')
  })
})
