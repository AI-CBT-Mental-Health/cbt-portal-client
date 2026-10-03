import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button, Card, CardContent } from '@/components/ui'

/**
 * @file TherapistSessionRoomPage — live session với countdown.
 */
export function TherapistSessionRoomPage() {
  const navigate = useNavigate()
  const [timeLeft, setTimeLeft] = useState(600) // 10 phút demo

  useEffect(() => {
    if (timeLeft <= 0) return
    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [timeLeft])

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Phòng phiên trực tuyến</h1>
      <Card>
        <CardContent className="space-y-3 p-5 text-center">
          <div className="text-6xl font-bold">{mm}:{ss}</div>
          <p className="text-[var(--color-muted)]">Phiên bắt đầu khi countdown = 00:00</p>
          <div className="flex justify-center gap-2">
            <Button variant="brand">Bắt đầu phiên</Button>
            <Button variant="outline" onClick={() => navigate('/therapist/dashboard')}>Rời phòng</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}