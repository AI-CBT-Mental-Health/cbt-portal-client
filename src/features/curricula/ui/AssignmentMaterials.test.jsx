import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AssignmentMaterials } from './AssignmentMaterials'
vi.mock('./MaterialViewer', () => ({
  MaterialViewer: ({ material }) => <p>Đang xem {material.name}</p>,
}))
describe('AssignmentMaterials', () => {
  it('opens attached Office and video files inside the assignment', () => {
    render(
      <AssignmentMaterials
        materials={[
          { name: 'Hướng dẫn.docx', url: 'https://example.org/a.docx' },
          { name: 'Video.mp4', url: 'https://example.org/a.mp4' },
        ]}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Hướng dẫn.docx' }))
    expect(screen.getByText('Đang xem Hướng dẫn.docx')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Video.mp4' }))
    expect(screen.getByText('Đang xem Video.mp4')).toBeInTheDocument()
  })
})
