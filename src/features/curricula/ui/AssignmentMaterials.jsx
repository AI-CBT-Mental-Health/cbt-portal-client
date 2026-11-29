import { useState } from 'react'

import { MaterialViewer } from './MaterialViewer'

import { Button } from '@/components/ui'

export function AssignmentMaterials({ materials = [] }) {
  const [selected, setSelected] = useState(null)
  if (!materials.length) return null
  return (
    <section aria-label="Tài liệu bài tập" className="space-y-4">
      <h4 className="font-semibold">Tài liệu tham khảo và tệp đề bài</h4>
      <div className="flex flex-wrap gap-2">
        {materials.map((item, index) => (
          <Button
            key={item.publicId || item.url}
            variant={selected === index ? 'brand' : 'outline'}
            onClick={() => setSelected(index)}
          >
            {item.name}
          </Button>
        ))}
      </div>
      {materials[selected] && (
        <MaterialViewer key={materials[selected].url} material={materials[selected]} />
      )}
    </section>
  )
}
