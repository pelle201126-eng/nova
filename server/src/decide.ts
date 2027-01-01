import { addDays, clock, dayOf, diffDays, setDatePrefs, startOfWeek } from '../../src/lib/dates'
import { isScheduled, streaks } from '../../src/lib/habits'
import type { Habit, Schedule } from '../../src/lib/types'
import { write, type Lang, type Tone } from './messages'

export interface PushHabit { id: string; name: string; schedule: Schedule; reminder: string | null; createdAt: number; log: string[] }
export interface Prefs { tone: Tone; time: string; from: string; to: string; max: number; streak: boolean; milestones: boolean; comeback: boolean }
export interface Device { lang: Lang; timezone: string; prefs: Prefs; habits: PushHabit[] }
export interface Sent { key: string; day: string }
/** `also` är nycklar för andra vanor som samma notis täcker. */
export interface Message { key: string; day: string; title: string; body: string; also?: string[] }

export const MILESTONES = [7, 14, 30, 50, 100, 200, 365, 500, 1000]
/** Hur länge efter utsatt tid en notis fortfarande är relevant, om servern har missat några körningar. */
const WINDOW = 60
const min = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5)

export function isQuiet(now: number, from: string, to: string) {
  const a = min(from), b = min(to)
  return a <= b ? now < a || now >= b : now < a && now >= b
}

/** Väljer högst en notis. Rädda sviten går före påminnelser, som går före milstolpar. */
export function decide(d: Device, sent: Sent[], lastSeen: number, ts: number): Message | null {
  setDatePrefs({ timezone: d.timezone, dateFormat: 'iso' })
  const day = dayOf(ts), now = min(clock(ts)), p = d.prefs
  if (isQuiet(now, p.from, p.to)) return null
  if (sent.filter((s) => s.day === day).length >= p.max) return null
  const was = (key: string) => sent.some((s) => s.key === key)
  const at = (t: number) => now >= t && now < t + WINDOW
  const make = (kind: Parameters<typeof write>[0], key: string, vars = {}): Message => ({ key, day, ...write(kind, p.tone, d.lang, day + key, vars) })

  const week = startOfWeek(day)
  const left = d.habits.filter((h) => {
    if (h.log.includes(day) || !isScheduled(h as Habit, day)) return false
    return h.schedule.type !== 'weekly' || h.log.filter((x) => x >= week && x <= day).length < h.schedule.times
  })

  // Borta länge: glesa påminnelser i stället för dagliga, och sedan tyst.
  const away = diffDays(day, dayOf(lastSeen))
  if (away >= 3) {
    if (!d.habits.length || !p.comeback || !at(min(p.time))) return null
    const kind = away === 3 || away === 7 ? 'comeback' : away === 14 ? 'goodbye' : null
    const key = `away:${dayOf(lastSeen)}:${away}`
    return kind && !was(key) ? make(kind, key, { h: d.habits[away % d.habits.length].name }) : null
  }

  if (p.streak) {
    // 20.30, eller en timme före tyst tid om den börjar tidigare.
    const end = min(p.to) > min(p.from) ? min(p.to) : 24 * 60
    const rescue = Math.min(20 * 60 + 30, end - 60)
    const best = left.filter((h) => h.schedule.type !== 'weekly').map((h) => ({ h, n: streaks(h as Habit, day).current })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n)[0]
    if (best && at(rescue) && !was(`streak:${day}`)) return make('rescue', `streak:${day}`, { h: best.h.name, n: best.n })
  }

  const due = left.filter((h) => at(min(h.reminder ?? p.time)) && !was(`habit:${h.id}:${day}`))
  if (due.length) {
    const key = `habit:${due[0].id}:${day}`
    return due.length === 1 ? make('reminder', key, { h: due[0].name }) : { ...make('many', key, { h: due[0].name, n: due.length }), also: due.slice(1).map((h) => `habit:${h.id}:${day}`) }
  }

  if (p.milestones && at(Math.max(9 * 60, min(p.from) < min(p.to) ? min(p.from) : 0))) {
    const yesterday = addDays(day, -1)
    for (const h of d.habits) {
      if (h.schedule.type === 'weekly' || h.log.includes(day) || h.log.at(-1) !== yesterday) continue
      const n = streaks(h as Habit, day).current, key = `mile:${h.id}:${n}:${yesterday}`
      if (MILESTONES.includes(n) && !was(key)) return make('milestone', key, { h: h.name, n })
    }
  }
  return null
}
