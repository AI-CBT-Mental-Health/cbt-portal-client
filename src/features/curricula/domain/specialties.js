const LABELS = {
  depression: 'Trầm cảm',
  anxiety: 'Lo âu',
  ptsd: 'PTSD',
  insomnia: 'Mất ngủ',
  stress: 'Căng thẳng',
  ocd: 'Rối loạn ám ảnh cưỡng chế',
  addiction: 'Nghiện chất kích thích',
}

export function specialtyLabel(value) {
  return LABELS[value] || value
}
