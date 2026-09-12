import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'

import { useStartSessionMutation } from '../../data/sessionQueries'
import { intakeSchema } from '../../domain/sessionSchemas'

import { toast } from '@/app/providers/toastStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

/**
 * Intake page: bước đầu của 1 phiên CBT. User điền mood + concerns.
 * Pattern: RHF + Zod (validation) → mutation → navigate.
 */
export default function IntakePage() {
  const navigate = useNavigate()
  const startSession = useStartSessionMutation()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(intakeSchema),
    defaultValues: { moodScore: 5, sleepHours: 7, hasSuicidalThoughts: false, concerns: '' },
  })

  const onSubmit = handleSubmit((values) =>
    startSession.mutate(values, {
      onSuccess: (session) => {
        toast.success('Đã tạo phiên tư vấn')
        navigate(`/session/${session.id}`, { replace: true })
      },
      onError: (err) => toast.error(err.message || 'Không thể tạo phiên'),
    }),
  )

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <CardTitle>Bắt đầu phiên tư vấn</CardTitle>
          <CardDescription>
            Hãy chia sẻ một chút về trạng thái của bạn trong vài ngày gần đây.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="moodScore">Mức độ tâm trạng (1-10)</Label>
                <Input
                  id="moodScore"
                  type="number"
                  min={1}
                  max={10}
                  {...register('moodScore', { valueAsNumber: true })}
                />
                {errors.moodScore && (
                  <p className="text-sm text-destructive">{errors.moodScore.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="sleepHours">Giờ ngủ trung bình</Label>
                <Input
                  id="sleepHours"
                  type="number"
                  min={0}
                  max={24}
                  {...register('sleepHours', { valueAsNumber: true })}
                />
                {errors.sleepHours && (
                  <p className="text-sm text-destructive">{errors.sleepHours.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="concerns">Điều bạn đang lo lắng</Label>
              <Textarea id="concerns" rows={4} {...register('concerns')} />
              {errors.concerns && (
                <p className="text-sm text-destructive">{errors.concerns.message}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="hasSuicidalThoughts"
                type="checkbox"
                {...register('hasSuicidalThoughts')}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="hasSuicidalThoughts">
                Tôi đã có suy nghĩ tự làm hại bản thân trong 2 tuần qua
              </Label>
            </div>

            <Button type="submit" className="w-full" disabled={startSession.isPending}>
              {startSession.isPending ? 'Đang tạo...' : 'Bắt đầu phiên'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
