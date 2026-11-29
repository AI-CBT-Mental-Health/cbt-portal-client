import { Button, Input } from '@/components/ui'

export function AssignmentRubricEditor({ value, onChange }) {
  return (
    <fieldset className="space-y-3 rounded-lg border p-3">
      <legend className="px-1 text-sm font-medium">Tiêu chí chấm bài (tùy chọn)</legend>
      <p className="text-xs text-slate-500">
        Để trống để chấm điểm tổng 0–100. Tiêu chí được giữ nguyên sau lần nộp đầu.
      </p>
      {value.map((criterion, index) => (
        <div key={criterion.id} className="flex gap-2">
          <Input
            aria-label={`Tiêu chí ${index + 1}`}
            value={criterion.label}
            onChange={(e) =>
              onChange(
                value.map((c) => (c.id === criterion.id ? { ...c, label: e.target.value } : c)),
              )
            }
            placeholder="Tên tiêu chí"
            maxLength={200}
          />
          <Input
            aria-label={`Điểm tối đa tiêu chí ${index + 1}`}
            type="number"
            min="1"
            max="100"
            value={criterion.maxScore}
            onChange={(e) =>
              onChange(
                value.map((c) =>
                  c.id === criterion.id
                    ? { ...c, maxScore: Math.max(1, Math.min(100, Number(e.target.value))) }
                    : c,
                ),
              )
            }
            className="w-24"
          />
          <Button
            variant="ghost"
            onClick={() => onChange(value.filter((c) => c.id !== criterion.id))}
          >
            Bỏ
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        disabled={value.length >= 20}
        onClick={() => onChange([...value, { id: crypto.randomUUID(), label: '', maxScore: 10 }])}
      >
        Thêm tiêu chí
      </Button>
    </fieldset>
  )
}
