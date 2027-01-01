import type { Data, ISODate, Priority } from './types'
import { addDays, dayOf, diffDays, startOfWeek, weekday } from './dates'

export type Span = 7 | 30 | 90 | 'all'
export interface Bucket { from: ISODate; to: ISODate; tasks: number; habits: number; focus: number; score: number }

/** Produktivitetspoäng: 1 per uppgift, 1 per vana och 1 per 25 fokusminuter. */
export const scoreOf = (x: { tasks: number; habits: number; focus: number }) => Math.round((x.tasks + x.habits + x.focus / 25) * 10) / 10

function perDay(d: Data) {
  const m = new Map<ISODate, { tasks: number; habits: number; focus: number }>()
  const at = (k: ISODate) => m.get(k) ?? m.set(k, { tasks: 0, habits: 0, focus: 0 }).get(k)!
  for (const x of d.tasks) if (x.status === 'done' && x.completedAt) at(dayOf(x.completedAt)).tasks++
  for (const h of d.habits) for (const day of h.log) at(day).habits++
  for (const s of d.sessions) at(s.date).focus += s.minutes
  return m
}

export function spanStart(d: Data, span: Span, now: ISODate): ISODate {
  if (span !== 'all') return addDays(now, 1 - span)
  return [...perDay(d).keys()].reduce((a, b) => (b < a ? b : a), now)
}

/** Dagliga staplar för korta perioder, veckovisa när det blir fler än 31 dagar. */
export function series(d: Data, span: Span, now: ISODate, weekStart: 0 | 1 = 0): { unit: 'day' | 'week'; buckets: Bucket[] } {
  const from = spanStart(d, span, now)
  const unit = diffDays(now, from) + 1 > 31 ? 'week' : 'day'
  const days = perDay(d)
  const step = unit === 'day' ? 1 : 7
  const buckets: Bucket[] = []
  for (let b = unit === 'day' ? from : startOfWeek(from, weekStart); b <= now; b = addDays(b, step)) {
    const x = { tasks: 0, habits: 0, focus: 0 }
    for (let i = 0; i < step; i++) {
      const day = addDays(b, i)
      const v = day >= from && day <= now ? days.get(day) : undefined
      if (v) { x.tasks += v.tasks; x.habits += v.habits; x.focus += v.focus }
    }
    buckets.push({ from: b, to: addDays(b, step - 1), ...x, score: scoreOf(x) })
  }
  return { unit, buckets }
}

export function totals(b: Bucket[]) {
  const s = b.reduce((a, x) => ({ tasks: a.tasks + x.tasks, habits: a.habits + x.habits, focus: a.focus + x.focus }), { tasks: 0, habits: 0, focus: 0 })
  return { ...s, score: scoreOf(s) }
}

/** Genomsnittlig poäng per veckodag, måndag först. */
export function byWeekday(d: Data, span: Span, now: ISODate): number[] {
  const from = spanStart(d, span, now), days = perDay(d)
  const sum = Array(7).fill(0), n = Array(7).fill(0)
  for (let x = from; x <= now; x = addDays(x, 1)) {
    const w = weekday(x), v = days.get(x)
    n[w]++
    if (v) sum[w] += scoreOf(v)
  }
  return sum.map((s, i) => (n[i] ? Math.round((s / n[i]) * 10) / 10 : 0))
}

/** Uppgifter per prioritet: slutförda i perioden och öppna just nu. */
export function byPriority(d: Data, span: Span, now: ISODate) {
  const from = spanStart(d, span, now)
  return (['urgent', 'high', 'medium', 'low'] as Priority[]).map((priority) => ({
    priority,
    done: d.tasks.filter((x) => x.priority === priority && x.status === 'done' && x.completedAt && dayOf(x.completedAt) >= from).length,
    open: d.tasks.filter((x) => x.priority === priority && (x.status === 'todo' || x.status === 'progress')).length,
  }))
}

export const focusOn = (d: Data, day: ISODate) => d.sessions.reduce((s, x) => s + (x.date === day ? x.minutes : 0), 0)
