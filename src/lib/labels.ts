import type { EventColor, GoalStatus, Priority, ProjectStatus, Schedule, Status } from './types'
import { t } from './i18n'

/** Etiketter är funktioner, eftersom språket kan bytas medan appen körs. */
export const statusLabel = (s: Status) => ({ todo: t('Att göra'), progress: t('Pågår'), done: t('Klar'), cancelled: t('Avbruten') })[s]
export const priorityLabel = (p: Priority) => ({ low: t('Låg'), medium: t('Medel'), high: t('Hög'), urgent: t('Akut') })[p]
export const projectStatusLabel = (s: ProjectStatus) => ({ planned: t('Planerat'), active: t('Aktivt'), paused: t('Pausat'), done: t('Klart') })[s]
export const goalStatusLabel = (s: GoalStatus) => ({ active: t('Aktivt'), paused: t('Pausat'), done: t('Uppnått') })[s]
export const colorLabel = (c: EventColor) => ({ blue: t('Blå'), green: t('Grön'), amber: t('Gul'), rose: t('Röd'), gray: t('Grå') })[c]

export const STATUSES: Status[] = ['todo', 'progress', 'done', 'cancelled']
export const PRIORITIES: Priority[] = ['urgent', 'high', 'medium', 'low']
export const PROJECT_STATUSES: ProjectStatus[] = ['planned', 'active', 'paused', 'done']
export const GOAL_STATUSES: GoalStatus[] = ['active', 'paused', 'done']
export const COLORS: EventColor[] = ['blue', 'green', 'amber', 'rose', 'gray']
/** Kategorierna lagras på svenska och översätts när de visas. */
export const GOAL_CATEGORIES = ['Ekonomi', 'Träning', 'Studier', 'Företagande', 'Personlig utveckling']
export const goalCategoryLabel = (c: string) => ({ Ekonomi: t('Ekonomi'), Träning: t('Träning'), Studier: t('Studier'), Företagande: t('Företagande'), 'Personlig utveckling': t('Personlig utveckling') })[c] ?? c
export const weekdays = () => [t('Mån'), t('Tis'), t('Ons'), t('Tor'), t('Fre'), t('Lör'), t('Sön')]
export function scheduleLabel(s: Schedule) {
  if (s.type === 'daily') return t('Varje dag')
  if (s.type === 'weekly') return t('{n} gånger i veckan', { n: s.times })
  return s.days.length ? [...s.days].sort().map((d) => weekdays()[d]).join(', ') : t('Inga dagar valda')
}
