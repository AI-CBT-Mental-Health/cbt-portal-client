/**
 * @file WheelPlayer — spin the wheel picker.
 */

import { RotateCw } from 'lucide-react'
import { useState } from 'react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui'

export function WheelPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [result, setResult] = useState(null)

  const segments = question.segments ?? []
  const totalWeight = segments.reduce((s, x) => s + (x.weight || 1), 0)

  const spin = () => {
    if (spinning || showFeedback) return
    setSpinning(true)
    const targetRotation = rotation + 1440 + Math.random() * 360
    setRotation(targetRotation)

    setTimeout(() => {
      const segmentAngle = 360 / segments.length
      const finalAngle = targetRotation % 360
      const invertedAngle = (360 - finalAngle) % 360
      const idx = Math.floor(invertedAngle / segmentAngle)
      const chosen = segments[idx]
      setResult(chosen)
      setSpinning(false)
      onAnswer(chosen.id)
    }, 2000)
  }

  return (
    <QuestionPlayerShell
      question={question}
      index={index}
      userAnswer={userAnswer}
      onAnswer={onAnswer}
      showFeedback={showFeedback}
      isCorrect={isCorrect}
    >
      <div className="flex flex-col items-center gap-3">
        <div
          className="relative flex h-48 w-48 items-center justify-center rounded-full border-4 border-brand-500 bg-white shadow-glow-brand"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 2s ease-out' : 'none',
          }}
        >
          {segments.map((seg, i) => {
            const angle = (360 / segments.length) * i
            return (
              <div
                key={seg.id}
                className="absolute text-xs font-bold text-brand-900"
                style={{
                  transform: `rotate(${angle}deg) translate(0, -70px)`,
                  transformOrigin: 'center',
                }}
              >
                {seg.text}
              </div>
            )
          })}
          <div className="absolute top-0 h-3 w-3 -translate-y-1/2 rounded-full bg-red-500" />
        </div>
        <Button variant="brand" onClick={spin} disabled={spinning || showFeedback}>
          <RotateCw className={`mr-1.5 h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
          Quay
        </Button>
        {result && (
          <p className="rounded-md border-2 border-brand-300 bg-brand-50 px-3 py-1 text-base font-bold">
            Kết quả: {result.text}
          </p>
        )}
      </div>
    </QuestionPlayerShell>
  )
}
