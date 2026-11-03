/**
 * @file HotspotPlayer — click on hotspots in image.
 */

import { useState } from 'react'

import { QuestionPlayerShell } from './QuestionPlayerShell'

import { Button } from '@/components/ui/button'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { cn } from '@/lib/utils'

export function HotspotPlayer({ question, index, userAnswer, onAnswer, showFeedback, isCorrect }) {
  const [hover, setHover] = useState(null)
  const clicked = Array.isArray(userAnswer) ? userAnswer : []

  const handleClick = (hsId) => {
    if (showFeedback) return
    if (clicked.includes(hsId)) {
      onAnswer(clicked.filter((id) => id !== hsId))
    } else {
      onAnswer([...clicked, hsId])
    }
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
      <div
        className="relative inline-block max-w-full overflow-hidden rounded border-2 border-brand-200"
        onMouseLeave={() => setHover(null)}
      >
        <img
          src={toCdnUrl(question.image, { w: 800, c: 'limit' })}
          alt="hotspot"
          className="max-h-96 max-w-full object-contain"
          onError={(e) => {
            e.target.style.background = '#fee'
          }}
        />
        {(question.hotspots ?? []).map((hs) => {
          const isClicked = clicked.includes(hs.id)
          const isCorrectSpot = showFeedback && question.correctHotspotIds.includes(hs.id)
          const isWrong = showFeedback && isClicked && !question.correctHotspotIds.includes(hs.id)
          return (
            <Button
              key={hs.id}
              variant="ghost"
              aria-pressed={isClicked}
              onClick={() => handleClick(hs.id)}
              onMouseEnter={() => setHover(hs.id)}
              disabled={showFeedback}
              className={cn(
                'absolute h-auto rounded border-2 p-0 text-xs font-bold text-white disabled:opacity-100',
                isCorrectSpot && 'border-emerald-500 bg-emerald-500/40',
                isWrong && 'border-red-500 bg-red-500/40',
                !showFeedback && isClicked && 'border-brand-500 bg-brand-500/40',
                !showFeedback &&
                  !isClicked &&
                  'border-amber-400/40 bg-amber-300/10 hover:border-amber-500 hover:bg-amber-300/20',
                showFeedback && 'cursor-default',
              )}
              style={{ left: `${hs.x}%`, top: `${hs.y}%`, width: `${hs.w}%`, height: `${hs.h}%` }}
              aria-label={hs.label}
            >
              {hover === hs.id && hs.label}
            </Button>
          )
        })}
      </div>
    </QuestionPlayerShell>
  )
}
