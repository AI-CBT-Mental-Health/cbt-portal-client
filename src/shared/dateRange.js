import { format } from 'date-fns'

export function todayRange() {
  const today = format(new Date(), 'yyyy-MM-dd')
  return { from: today, to: today }
}
