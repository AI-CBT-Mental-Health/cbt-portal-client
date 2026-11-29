import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { ClientPickerField } from './ClientPickerField'

vi.mock('@/features/clients/data/useMyClients', () => ({ useMyClients: () => ({ clients: [] }) }))
const clients = [
  { id: 'c1', nickname: 'Bông', uniqueCode: '@bong-a', anonCode: 'CLIENT-AB12' },
  { id: 'c2', nickname: 'Bông', uniqueCode: '@bong-b', anonCode: 'CLIENT-GH78' },
]
it('shows @ identity codes and filters duplicate nicknames by code', () => {
  render(<ClientPickerField clients={clients} value="c1" onChange={vi.fn()} />)
  expect(screen.getByRole('combobox')).toHaveTextContent('Bông · @bong-a')
  fireEvent.click(screen.getByRole('combobox'))
  expect(screen.queryByText('CLIENT-AB12')).toBeNull()
  fireEvent.change(screen.getByRole('textbox', { name: 'Tìm khách hàng' }), {
    target: { value: '@bong-b' },
  })
  expect(screen.getAllByRole('option')).toHaveLength(1)
  expect(screen.getByRole('option')).toHaveTextContent('@bong-b')
})
