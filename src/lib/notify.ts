import type { Data, ISODate, Notice, Settings } from './types'
import { diffDays, relative } from './dates'
import { isScheduled } from './habits'
import { t } from './i18n'
import { goalProgress, projectProgress } from './progress'

const STEPS = [100, 75, 50, 25]

/**
 * Räknar fram vilka notiser som borde finnas. Id:t beskriver händelsen, så samma notis
 * skapas bara en gång hur ofta funktionen än körs.
 */
export function deriveNotices(d: Data, s: Settings, now: ISODate, clock: string): Omit<Notice, 'createdAt' | 'read'>[] {
  const out: Omit<Notice, 'createdAt' | 'read'>[] = []
  if (s.notify.deadline)
    for (const x of d.tasks) {
      if (!x.due || x.status === 'done' || x.status === 'cancelled') continue
      const left = diffDays(x.due, now)
      if (left < 0) out.push({ id: `late:${x.id}:${x.due}`, kind: 'deadline', title: t('Försenad uppgift'), body: x.title, link: `/tasks/today?task=${x.id}` })
      else if (left <= 1) out.push({ id: `due:${x.id}:${x.due}`, kind: 'deadline', title: t('Deadline {when}', { when: relative(x.due).toLowerCase() }), body: x.title, link: `/tasks/today?task=${x.id}` })
    }
  if (s.notify.project)
    for (const p of d.projects) {
      if (p.archived) continue
      const step = STEPS.find((n) => projectProgress(p, d.tasks) >= n)
      if (step) out.push({ id: `project:${p.id}:${step}`, kind: 'project', title: step === 100 ? t('Projektet är klart') : t('Projektet har nått {n} %', { n: step }), body: p.name, link: `/projects/${p.id}` })
    }
  if (s.notify.goal)
    for (const g of d.goals) {
      const step = STEPS.find((n) => goalProgress(g, d) >= n)
      if (step) out.push({ id: `goal:${g.id}:${step}`, kind: 'goal', title: step === 100 ? t('Målet är uppnått') : t('Målet har nått {n} %', { n: step }), body: g.title, link: `/goals/${g.id}` })
    }
  if (s.notify.habit)
    for (const h of d.habits)
      if (h.reminder && clock >= h.reminder && isScheduled(h, now) && !h.log.includes(now))
        out.push({ id: `habit:${h.id}:${now}`, kind: 'habit', title: t('Dags för din vana'), body: h.name, link: '/habits' })
  return out
}
