import type { ISODate, Settings } from './types'
import { getLang, t } from './i18n'

const DAY = 86_400_000
let prefs: Pick<Settings, 'timezone' | 'dateFormat'> = { timezone: 'auto', dateFormat: 'long' }
export const setDatePrefs = (p: Pick<Settings, 'timezone' | 'dateFormat'>) => { prefs = p }

const zone = () => (prefs.timezone === 'auto' ? undefined : prefs.timezone)
const locale = () => (getLang() === 'sv' ? 'sv-SE' : 'en-GB')
const pad = (n: number) => String(n).padStart(2, '0')

/** Kalenderräkning sker i UTC, så att sommartid aldrig kan flytta en dag. */
const utc = (d: ISODate) => Date.parse(d + 'T00:00:00Z')
const fromUtc = (ms: number): ISODate => new Date(ms).toISOString().slice(0, 10)

/** Vilken kalenderdag en tidsstämpel hör till i användarens tidszon. */
export function dayOf(ts: number): ISODate {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: zone(), year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ts)
  const g = (k: string) => p.find((x) => x.type === k)!.value
  return `${g('year')}-${g('month')}-${g('day')}`
}
export const today = () => dayOf(Date.now())
export function clock(ts = Date.now()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: zone(), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ts)
  return `${p.find((x) => x.type === 'hour')!.value}:${p.find((x) => x.type === 'minute')!.value}`
}

export const addDays = (d: ISODate, n: number) => fromUtc(utc(d) + n * DAY)
export const diffDays = (a: ISODate, b: ISODate) => Math.round((utc(a) - utc(b)) / DAY)
/** 0 = måndag … 6 = söndag */
export const weekday = (d: ISODate) => (new Date(utc(d)).getUTCDay() + 6) % 7
export const startOfWeek = (d: ISODate, weekStart: 0 | 1 = 0) => addDays(d, -((weekday(d) + weekStart) % 7))
export const startOfMonth = (d: ISODate) => d.slice(0, 8) + '01'
export function addMonths(d: ISODate, n: number): ISODate {
  const [y, m, day] = d.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1 + n, 1))
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  return `${first.getUTCFullYear()}-${pad(first.getUTCMonth() + 1)}-${pad(Math.min(day, last))}`
}
export const range = (from: ISODate, count: number) => Array.from({ length: count }, (_, i) => addDays(from, i))
export function isoWeek(d: ISODate) {
  const thursday = addDays(d, 3 - weekday(d))
  return Math.floor(diffDays(thursday, thursday.slice(0, 4) + '-01-01') / 7) + 1
}

const fmt = (d: ISODate, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { ...o, timeZone: 'UTC' }).format(utc(d)).replaceAll('.', '')
export function formatDate(d: ISODate): string {
  if (prefs.dateFormat === 'iso') return d
  if (prefs.dateFormat === 'numeric') return `${+d.slice(8)}/${+d.slice(5, 7)} ${d.slice(0, 4)}`
  return fmt(d, d.slice(0, 4) === today().slice(0, 4) ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
}
export const formatLong = (d: ISODate) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })
export const formatMonth = (d: ISODate) => { const s = fmt(d, { month: 'long', year: 'numeric' }); return s[0].toUpperCase() + s.slice(1) }
export const monthShort = (d: ISODate) => fmt(d, { month: 'short' })
export const weekdayShort = (d: ISODate) => fmt(d, { weekday: 'short' })

export function relative(d: ISODate): string {
  const n = diffDays(d, today())
  if (n === 0) return t('Idag')
  if (n === 1) return t('Imorgon')
  if (n === -1) return t('Igår')
  if (n > 1 && n < 7) { const s = fmt(d, { weekday: 'long' }); return s[0].toUpperCase() + s.slice(1) }
  return formatDate(d)
}
export function duration(min: number): string {
  const h = Math.floor(min / 60), m = Math.round(min % 60)
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`
}
