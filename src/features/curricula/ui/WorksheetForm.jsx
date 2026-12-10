import { Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea } from '@/components/ui'

export function WorksheetForm({ snapshot, answers, onChange, readOnly = false }) {
  if (!snapshot?.fields?.length) return null

  const fields = snapshot.fields
  const fieldById = new Map(fields.map((field) => [field.id, field]))
  const layout = snapshot.layout?.type === 'table' ? snapshot.layout : null
  const tableFieldIds = new Set((layout?.columns || []).map((column) => column.id))
  const renderField = (field) => (
    <Field
      key={field.id}
      field={field}
      value={answers?.[field.id] ?? ''}
      onChange={(value) => onChange(field.id, value)}
      readOnly={readOnly}
    />
  )

  if (!layout) return <div className="space-y-5">{fields.map(renderField)}</div>

  const rows = layout.rows?.length ? layout.rows : [{ id: 'response', label: '' }]
  return (
    <div className="max-w-full overflow-x-auto rounded-md border border-slate-200">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead className="bg-slate-50">
          <tr>
            {rows.length > 1 && <th scope="col" className="border-b p-3 font-semibold">Bước</th>}
            {layout.columns.map((column) => (
              <th key={column.id} scope="col" className="border-b p-3 font-semibold">{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {rows.length > 1 && <th scope="row" className="w-40 border-b p-3 align-top font-medium">{row.label}</th>}
              {layout.columns.map((column) => {
                const field = fieldById.get(column.id)
                return (
                  <td key={column.id} className="min-w-48 border-b p-3 align-top">
                    {field ? renderField(field) : <span className="text-slate-400">—</span>}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {fields.filter((field) => !tableFieldIds.has(field.id)).length > 0 && (
        <div className="space-y-4 border-t p-4">{fields.filter((field) => !tableFieldIds.has(field.id)).map(renderField)}</div>
      )}
    </div>
  )
}

function Field({ field, value, onChange, readOnly }) {
  const id = `worksheet-field-${field.id}`
  const hint = field.min != null || field.max != null
    ? `Khoảng ${field.min ?? '−∞'} – ${field.max ?? '∞'}`
    : null

  return (
    <div className="min-w-40 space-y-1.5">
      <Label htmlFor={id} className="block whitespace-normal text-sm font-medium">
        {field.label}{field.required && <span className="ml-1 text-rose-600" aria-hidden="true">*</span>}
      </Label>
      {readOnly ? (
        <p id={id} className="min-h-10 whitespace-pre-wrap break-words rounded border border-slate-200 bg-slate-50 p-2 text-sm text-slate-700">
          {value || '— Không có nội dung —'}
        </p>
      ) : field.type === 'textarea' ? (
        <Textarea id={id} value={value} required={field.required === true} aria-required={field.required === true} maxLength={20000} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} className="min-h-24" />
      ) : field.type === 'select' || field.type === 'radio' ? (
        <Select value={value} onValueChange={onChange} required={field.required === true}>
          <SelectTrigger id={id} aria-label={field.label} aria-required={field.required === true}><SelectValue placeholder="— Chọn —" /></SelectTrigger>
          <SelectContent>{(field.options || []).map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent>
        </Select>
      ) : (
        <Input id={id} type={field.type === 'number' ? 'number' : 'text'} value={value} required={field.required === true} aria-required={field.required === true} min={field.min} max={field.max} maxLength={field.type === 'number' ? undefined : 20000} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
