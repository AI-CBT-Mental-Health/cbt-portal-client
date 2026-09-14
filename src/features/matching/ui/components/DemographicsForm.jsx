/**
 * Form nhập thông tin nhân khẩu học.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.defaultValues - Giá trị mặc định
 * @param {(data: Object) => void} props.onNext - Callback khi nhấn "Tiếp tục"
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { demographicsSchema } from '../../domain/matchingSchemas'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const SYMPTOM_DURATION_OPTIONS = [
  { value: 1, label: 'Dưới 1 tháng' },
  { value: 3, label: '1-3 tháng' },
  { value: 6, label: '3-6 tháng' },
  { value: 12, label: '6-12 tháng' },
  { value: 24, label: '1-2 năm' },
  { value: 60, label: 'Trên 2 năm' },
]

export function DemographicsForm({ defaultValues, onNext }) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(demographicsSchema),
    defaultValues: defaultValues || {
      gender: '',
      dateOfBirth: '',
      symptomDurationMonths: 0,
    },
  })

  const selectedDuration = watch('symptomDurationMonths')

  const onSubmit = (data) => {
    onNext(data)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thông tin cá nhân</CardTitle>
        <CardDescription>
          Vui lòng cung cấp một số thông tin cơ bản để chúng tôi có thể hỗ trợ bạn tốt hơn
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Gender */}
          <div className="space-y-2">
            <Label htmlFor="gender" className="required">
              Giới tính <span className="text-destructive">*</span>
            </Label>
            <div className="flex gap-4">
              {[
                { value: 'male', label: 'Nam', icon: '👨' },
                { value: 'female', label: 'Nữ', icon: '👩' },
                { value: 'other', label: 'Khác', icon: '🧑' },
              ].map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 transition-colors has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5 hover:bg-muted"
                >
                  <input
                    type="radio"
                    value={option.value}
                    {...register('gender')}
                    className="sr-only"
                    data-state={watch('gender') === option.value ? 'checked' : 'unchecked'}
                  />
                  <span className="text-lg">{option.icon}</span>
                  <span className="text-sm font-medium">{option.label}</span>
                </label>
              ))}
            </div>
            {errors.gender && <p className="text-sm text-destructive">{errors.gender.message}</p>}
          </div>

          {/* Date of Birth */}
          <div className="space-y-2">
            <Label htmlFor="dateOfBirth" className="required">
              Ngày sinh <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dateOfBirth"
              type="date"
              max={new Date().toISOString().split('T')[0]}
              {...register('dateOfBirth')}
              aria-invalid={errors.dateOfBirth ? 'true' : 'false'}
            />
            {errors.dateOfBirth && (
              <p className="text-sm text-destructive">{errors.dateOfBirth.message}</p>
            )}
          </div>

          {/* Symptom Duration */}
          <div className="space-y-2">
            <Label htmlFor="symptomDurationMonths" className="required">
              Thời gian xuất hiện triệu chứng <span className="text-destructive">*</span>
            </Label>
            <select
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
              {...register('symptomDurationMonths', { valueAsNumber: true })}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10)
                setValue('symptomDurationMonths', val, { shouldValidate: true })
              }}
              value={selectedDuration || 0}
            >
              <option value={0}>-- Chọn thời gian --</option>
              {SYMPTOM_DURATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.symptomDurationMonths && (
              <p className="text-sm text-destructive">{errors.symptomDurationMonths.message}</p>
            )}
          </div>

          {/* Submit */}
          <div className="flex justify-end pt-2">
            <Button type="submit">Tiếp tục</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
