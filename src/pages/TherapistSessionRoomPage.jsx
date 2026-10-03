import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react'

import { Button, Card, CardContent, DecorativeBlob, SectionHeading } from '@/components/ui'

/**
 * @file TherapistSessionRoomPage — live session room với design soul.
 */
export function TherapistSessionRoomPage() {
  const navigate = useNavigate()
  const [timeLeft, setTimeLeft] = useState(600)
  const [micOn, setMicOn] = useState(true)
  const [videoOn, setVideoOn] = useState(true)

  useEffect(() => {
    if (timeLeft <= 0) return
    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [timeLeft])

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')
  const ready = timeLeft <= 0

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Trực tuyến</h6>
        <h4>Phòng phiên <em>trực tuyến</em></h4>
        <p>Phiên trị liệu CBT qua video call — bảo mật end-to-end.</p>
      </div>

      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0c1228] to-[#18233a]" />
        <DecorativeBlob color="primary" size="lg" position="top-right" opacity={0.15} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.12} />
        <CardContent className="relative space-y-6 p-8 text-center text-white">
          <div className="text-7xl font-black tabular-nums tracking-tight">
            {mm}:{ss}
          </div>
          <p className="text-white/80">
            {ready ? 'Phiên đã sẵn sàng bắt đầu' : 'Phiên bắt đầu khi countdown = 00:00'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant={micOn ? 'brand' : 'destructive'}
              size="lg"
              onClick={() => setMicOn((v) => !v)}
              aria-pressed={!micOn}
            >
              {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              {micOn ? 'Mic' : 'Tắt mic'}
            </Button>
            <Button
              variant={videoOn ? 'brand' : 'destructive'}
              size="lg"
              onClick={() => setVideoOn((v) => !v)}
              aria-pressed={!videoOn}
            >
              {videoOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              {videoOn ? 'Camera' : 'Bật camera'}
            </Button>
            <Button variant="brand" size="lg" disabled={!ready}>
              Bắt đầu phiên
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate('/therapist/dashboard')}
              className="bg-white/10 text-white border-white/30 hover:bg-white/20"
            >
              <PhoneOff className="h-4 w-4" /> Rời phòng
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
