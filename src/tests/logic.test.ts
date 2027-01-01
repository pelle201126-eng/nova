import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, parseBackup } from '../lib/backup'
import { layoutDay } from '../lib/calendar'
import { addDays, addMonths, dayOf, isoWeek, setDatePrefs, startOfWeek, weekday } from '../lib/dates'
import { defaultSettings, newEvent, newGoal, newHabit, newProject, newTask } from '../lib/factory'
import { completion, streaks } from '../lib/habits'
import { deriveNotices } from '../lib/notify'
import { goalProgress, projectProgress } from '../lib/progress'
import { sampleData } from '../lib/sample'
import { byPriority, byWeekday, series, totals } from '../lib/stats'
import { emptyData } from '../lib/types'
import { nextPhase } from '../store/focus'

beforeEach(() => setDatePrefs({ timezone: 'Europe/Stockholm', dateFormat: 'long' }))
const ts = (s: string) => Date.parse(s)

describe('datum', () => {
  it('räknar över sommartid, skottår och årsskifte', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15')
  })
  it('följer vald tidszon', () => {
    expect(dayOf(ts('2027-01-01T23:30:00Z'))).toBe('2027-01-02')
    setDatePrefs({ timezone: 'America/New_York', dateFormat: 'long' })
    expect(dayOf(ts('2027-01-01T23:30:00Z'))).toBe('2027-01-01')
  })
  it('hanterar veckostart och ISO-vecka', () => {
    expect(weekday('2027-01-01')).toBe(4)
    expect(startOfWeek('2027-01-01')).toBe('2026-12-28')
    expect(startOfWeek('2027-01-01', 1)).toBe('2026-12-27')
    expect(startOfWeek('2027-01-03', 1)).toBe('2027-01-03')
    expect(isoWeek('2027-01-01')).toBe(53)
    expect(isoWeek('2027-01-04')).toBe(1)
  })
})

describe('framsteg', () => {
  const p = newProject({ goalIds: ['g'] })
  it('räknar projekt utan avbrutna uppgifter och med deluppgifter', () => {
    const sub = [{ id: '1', title: '', done: true }, { id: '2', title: '', done: false }]
    const tasks = [newTask({ projectId: p.id, status: 'done' }), newTask({ projectId: p.id, subtasks: sub }), newTask({ projectId: p.id, status: 'cancelled' })]
    expect(projectProgress(p, tasks)).toBe(75)
    expect(projectProgress(p, [])).toBe(0)
  })
  it('når inte 100 % förrän alla uppgifter är klara', () => {
    expect(projectProgress(p, [newTask({ projectId: p.id, subtasks: [{ id: '1', title: '', done: true }] })])).toBe(99)
  })
  it('räknar mål på tre sätt', () => {
    const d = { projects: [p], tasks: [newTask({ projectId: p.id, status: 'done' }), newTask({ projectId: p.id })] }
    expect(goalProgress(newGoal({ id: 'g', measure: 'projects' }), d)).toBe(50)
    expect(goalProgress(newGoal({ target: 20, current: 5 }), d)).toBe(25)
    expect(goalProgress(newGoal({ target: 0, current: 5 }), d)).toBe(0)
    expect(goalProgress(newGoal({ measure: 'milestones', milestones: [{ id: 'a', title: '', done: true }, { id: 'b', title: '', done: false }] }), d)).toBe(50)
  })
})

describe('vanor', () => {
  const createdAt = ts('2026-12-01T12:00:00+01:00')
  it('behåller sviten tills dagen är slut', () => {
    const h = newHabit({ createdAt, log: ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-14', '2026-12-15'] })
    expect(streaks(h, '2026-12-16')).toEqual({ current: 2, best: 3, unit: 'day' })
    expect(streaks(h, '2026-12-17').current).toBe(0)
  })
  it('hoppar över dagar utanför schemat', () => {
    const h = newHabit({ createdAt, schedule: { type: 'custom', days: [0, 4] }, log: ['2026-12-11', '2026-12-14', '2026-12-18'] })
    expect(streaks(h, '2026-12-20').current).toBe(3)
  })
  it('räknar veckovanor i veckor', () => {
    const h = newHabit({ createdAt: ts('2026-12-14T12:00:00+01:00'), schedule: { type: 'weekly', times: 2 }, log: ['2026-12-14', '2026-12-16', '2026-12-22', '2026-12-23', '2026-12-28'] })
    expect(streaks(h, '2026-12-29')).toEqual({ current: 2, best: 2, unit: 'week' })
  })
  it('räknar genomförande från startdagen', () => {
    const h = newHabit({ createdAt, log: ['2026-12-01', '2026-12-02'] })
    expect(completion(h, '2026-11-01', '2026-12-04')).toBe(67)
    expect(completion(h, '2026-10-01', '2026-10-31')).toBeNull()
  })
})

describe('statistik', () => {
  const d = emptyData()
  d.tasks = [newTask({ status: 'done', priority: 'high', completedAt: ts('2026-12-31T22:30:00Z') }), newTask({ status: 'done', completedAt: ts('2026-10-01T10:00:00Z') }), newTask({ priority: 'high' })]
  d.habits = [newHabit({ log: ['2026-12-30'] })]
  d.sessions = [{ id: 's', createdAt: 0, taskId: null, date: '2026-12-31', minutes: 50 }]
  const now = '2027-01-01'
  it('placerar händelser på rätt dag och summerar perioden', () => {
    const s = series(d, 7, now)
    expect(s.unit).toBe('day')
    expect(s.buckets).toHaveLength(7)
    expect(s.buckets[5]).toMatchObject({ from: '2026-12-31', tasks: 1, focus: 50, score: 3 })
    expect(totals(s.buckets)).toEqual({ tasks: 1, habits: 1, focus: 50, score: 4 })
  })
  it('går över till veckor och tar med allt i "All tid"', () => {
    const s = series(d, 'all', now)
    expect(s.unit).toBe('week')
    expect(totals(s.buckets).tasks).toBe(2)
  })
  it('delar upp på prioritet och veckodag', () => {
    expect(byPriority(d, 30, now).find((x) => x.priority === 'high')).toMatchObject({ done: 1, open: 1 })
    expect(byWeekday(d, 7, now)[3]).toBe(3)
  })
})

describe('kalender', () => {
  it('lägger överlappande händelser sida vid sida', () => {
    const e = (id: string, from: string, to: string) => newEvent({ id, from, to })
    const r = layoutDay([e('a', '09:00', '11:00'), e('b', '10:00', '12:00'), e('c', '11:00', '12:00'), e('d', '13:00', '14:00')])
    expect(Object.fromEntries(r.map((x) => [x.event.id, [x.lane, x.lanes]]))).toEqual({ a: [0, 2], b: [1, 2], c: [0, 2], d: [0, 1] })
  })
})

describe('notiser', () => {
  it('ger stabila id:n och respekterar inställningarna', () => {
    const d = emptyData(), s = defaultSettings()
    d.tasks = [newTask({ id: 'x', title: 'X', due: '2027-01-02' }), newTask({ id: 'y', due: '2026-12-30' }), newTask({ id: 'z', due: '2027-01-01', status: 'done' })]
    d.goals = [newGoal({ id: 'g', target: 10, current: 6 })]
    d.habits = [newHabit({ id: 'h', reminder: '20:00' })]
    expect(deriveNotices(d, s, '2027-01-01', '19:59').map((n) => n.id)).toEqual(['due:x:2027-01-02', 'late:y:2026-12-30', 'goal:g:50'])
    expect(deriveNotices(d, s, '2027-01-01', '20:00')).toHaveLength(4)
    s.notify.deadline = false
    expect(deriveNotices(d, s, '2027-01-01', '08:00')).toHaveLength(1)
  })
})

describe('fokus', () => {
  it('växlar mellan pass, kort och lång paus', () => {
    expect(nextPhase('work', 1, 4)).toEqual({ phase: 'short', round: 1 })
    expect(nextPhase('short', 1, 4)).toEqual({ phase: 'work', round: 2 })
    expect(nextPhase('work', 4, 4)).toEqual({ phase: 'long', round: 4 })
    expect(nextPhase('long', 4, 4)).toEqual({ phase: 'work', round: 1 })
  })
})

describe('säkerhetskopia', () => {
  it('klarar export och import utan förlust', () => {
    const d = sampleData(), s = { ...defaultSettings(), name: 'Test' }
    expect(parseBackup(exportBackup(d, s))).toEqual({ data: d, settings: s })
  })
  it('avvisar fel filer och lagar trasiga rader', () => {
    expect(() => parseBackup('hej')).toThrow('json')
    expect(() => parseBackup('{"a":1}')).toThrow('format')
    expect(() => parseBackup('{"app":"nova","format":99,"data":{}}')).toThrow('newer')
    const r = parseBackup(JSON.stringify({ app: 'nova', data: { tasks: [{ id: 'a', title: 5, subtasks: 'x' }, { title: 'utan id' }, null] } }))
    expect(r.data.tasks).toHaveLength(1)
    expect(r.data.tasks[0]).toMatchObject({ id: 'a', title: '', subtasks: [], status: 'todo' })
  })
})
