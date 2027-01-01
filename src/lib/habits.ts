import type { Habit, ISODate } from './types'
import { addDays, dayOf, diffDays, startOfWeek, weekday } from './dates'

export function isScheduled(h: Habit, d: ISODate): boolean {
  return h.schedule.type === 'custom' ? h.schedule.days.includes(weekday(d)) : true
}

/** Första dagen som räknas: när vanan skapades, eller tidigare om äldre dagar har markerats. */
export function habitStart(h: Habit): ISODate {
  return h.log.reduce((a, b) => (b < a ? b : a), dayOf(h.createdAt))
}

const weekCount = (log: Set<ISODate>, monday: ISODate) => {
  let n = 0
  for (let i = 0; i < 7; i++) if (log.has(addDays(monday, i))) n++
  return n
}

/** Räknas i dagar, eller i veckor för veckovanor. Dagens (veckans) pågående period bryter inte sviten. */
export function streaks(h: Habit, now: ISODate): { current: number; best: number; unit: 'day' | 'week' } {
  const log = new Set(h.log)
  let run = 0, best = 0
  if (h.schedule.type === 'weekly') {
    const last = startOfWeek(now)
    for (let w = startOfWeek(habitStart(h)); w <= last; w = addDays(w, 7)) {
      if (weekCount(log, w) >= h.schedule.times) best = Math.max(best, ++run)
      else if (w !== last) run = 0
    }
    return { current: run, best, unit: 'week' }
  }
  for (let d = habitStart(h); d <= now; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue
    if (log.has(d)) best = Math.max(best, ++run)
    else if (d !== now) run = 0
  }
  return { current: run, best, unit: 'day' }
}

/** Andel genomförda av planerade tillfällen i perioden. Idag räknas först när den är gjord. */
export function completion(h: Habit, from: ISODate, to: ISODate): number | null {
  const start = from > habitStart(h) ? from : habitStart(h)
  if (start > to) return null
  const log = new Set(h.log)
  const days = diffDays(to, start) + 1
  let done = 0, planned = 0
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i)
    if (!isScheduled(h, d)) continue
    if (log.has(d)) { done++; planned++ } else if (d !== to) planned++
  }
  if (h.schedule.type === 'weekly') planned = Math.max(1, Math.round((days / 7) * h.schedule.times))
  return planned ? Math.min(100, Math.round((done / planned) * 100)) : null
}
