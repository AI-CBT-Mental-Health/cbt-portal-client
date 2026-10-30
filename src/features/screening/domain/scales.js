import {
  GAD7_OPTIONS,
  GAD7_QUESTIONS,
  gad7SeverityFromScore,
} from '@/features/gad7/domain/questions'
import { PHQ9_OPTIONS, PHQ9_QUESTIONS, phq9SeverityFromScore } from '@/features/phq9/domain/scoring'

/**
 * Screening scales shown on the client screening page.
 * `bandEnds` are the inclusive upper scores of each severity band, so the
 * severity scale can be drawn from the same functions that label the results.
 */
export const SCALES = {
  phq9: {
    key: 'phq9',
    label: 'PHQ-9',
    name: 'Trầm cảm',
    max: 27,
    bandEnds: [4, 9, 14, 19, 27],
    minutes: 2,
    questions: PHQ9_QUESTIONS,
    options: PHQ9_OPTIONS,
    severity: phq9SeverityFromScore,
    supportQuestionId: 'q9',
  },
  gad7: {
    key: 'gad7',
    label: 'GAD-7',
    name: 'Lo âu',
    max: 21,
    bandEnds: [4, 9, 14, 17, 21],
    minutes: 1,
    questions: GAD7_QUESTIONS,
    options: GAD7_OPTIONS,
    severity: gad7SeverityFromScore,
    supportQuestionId: null,
  },
}

export const SCALE_KEYS = ['phq9', 'gad7']

const clampScore = (scale, score) => Math.min(Math.max(Number(score) || 0, 0), scale.max)

/** Severity bands with their share (0-1) of the full score range. */
export function getSeverityBands(scale) {
  const totalValues = scale.max + 1
  let previousEnd = -1
  return scale.bandEnds.map((end) => {
    const share = (end - previousEnd) / totalValues
    previousEnd = end
    return { end, share, ...scale.severity(end) }
  })
}

/** Index of the band containing `score`. */
export function getBandIndex(scale, score) {
  const value = clampScore(scale, score)
  return scale.bandEnds.findIndex((end) => value <= end)
}

/** Marker position as a percentage of the severity scale width. */
export function getMarkerPosition(scale, score) {
  return ((clampScore(scale, score) + 0.5) / (scale.max + 1)) * 100
}

/** "27 tháng 10", with the year only when it differs from the current one. */
export function formatLongDate(value, now = new Date()) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const options =
    date.getFullYear() === now.getFullYear()
      ? { day: 'numeric', month: 'long' }
      : { day: 'numeric', month: 'long', year: 'numeric' }
  return date.toLocaleDateString('vi-VN', options)
}

/** Most measurements the trend chart draws (newest ones win). */
export const MAX_TREND_POINTS = 12

/** Plain-language comparison against a reference measurement. */
export function describeChange(delta, reference = 'lần trước') {
  if (delta < 0)
    return { direction: 'down', text: `Giảm ${Math.abs(delta)} điểm so với ${reference}` }
  if (delta > 0) return { direction: 'up', text: `Tăng ${delta} điểm so với ${reference}` }
  return { direction: 'flat', text: `Không đổi so với ${reference}` }
}
