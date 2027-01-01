import { ChevronLeft, ChevronRight, Flag, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { isOpen } from '../components/tasks'
import { Button, cx, IconButton, Page, StatusMark, Tabs } from '../components/ui'
import { layoutDay, toClock, toMin } from '../lib/calendar'
import { addDays, addMonths, clock, formatLong, formatMonth, isoWeek, range, startOfMonth, startOfWeek, today, weekday, weekdayShort } from '../lib/dates'
import { t } from '../lib/i18n'
import type { CalEvent, ISODate, Task } from '../lib/types'
import { patch, useData } from '../store/data'
import { openDialog } from '../store/ui'

const HOUR = 48
const tint = (c: CalEvent['color']) => ({ background: `color-mix(in srgb, var(--ev-${c}) 20%, var(--panel))`, borderLeft: `3px solid var(--ev-${c})` })
const drag = (kind: string, id: string) => ({ draggable: true, onDragStart: (e: React.DragEvent) => { e.stopPropagation(); e.dataTransfer.setData('text/plain', `${kind}:${id}`) } })
const drop = (e: React.DragEvent, date: ISODate) => {
  e.preventDefault()
  const [kind, id] = e.dataTransfer.getData('text/plain').split(':')
  if (kind === 'task') patch('tasks', id, { due: date })
  if (kind === 'event') patch('events', id, { date })
}
const chip = 'block w-full truncate rounded-[5px] px-1.5 text-left text-[13px] leading-[21px]'

const TaskChip = ({ x }: { x: Task }) => <button type="button" {...drag('task', x.id)} title={x.title} onClick={(e) => { e.stopPropagation(); openDialog({ type: 'task', id: x.id }) }} className={cx(chip, '!flex items-center gap-1.5 hover:bg-hover', isOpen(x) && x.due! < today() ? 'text-danger' : !isOpen(x) && 'text-faint line-through')}><StatusMark s={x.status} size={12} /><span className="truncate">{x.title}</span></button>
const EventChip = ({ e }: { e: CalEvent }) => <button type="button" {...drag('event', e.id)} title={e.title} onClick={(ev) => { ev.stopPropagation(); openDialog({ type: 'event', id: e.id }) }} className={chip} style={tint(e.color)}>{!e.allDay && <span className="mr-1 text-mute tabular-nums">{e.from}</span>}{e.title}</button>

function useDay() {
  const d = useData(), go = useNavigate()
  return (date: ISODate) => ({
    events: d.events.filter((e) => e.date === date).sort((a, b) => +b.allDay - +a.allDay || a.from.localeCompare(b.from)),
    tasks: d.tasks.filter((x) => x.due === date && x.status !== 'cancelled'),
    ends: [...d.projects.filter((p) => !p.archived && p.due === date).map((p) => ({ id: p.id, name: p.name, to: '/projects/' + p.id })), ...d.goals.filter((g) => g.end === date).map((g) => ({ id: g.id, name: g.title, to: '/goals/' + g.id }))]
      .map((x) => <button key={x.id} type="button" title={t('Deadline: {x}', { x: x.name })} onClick={(e) => { e.stopPropagation(); go(x.to) }} className={cx(chip, '!flex items-center gap-1.5 text-warn hover:bg-hover')}><Flag size={12} className="shrink-0" /><span className="truncate">{x.name}</span></button>),
  })
}

function Month({ date, pick }: { date: ISODate; pick: (d: ISODate) => void }) {
  const ws = useData((s) => s.settings.weekStart), at = useDay(), now = today()
  const first = startOfWeek(startOfMonth(date), ws), days = range(first, 42)
  const shown = days[35].slice(0, 7) === date.slice(0, 7) ? days : days.slice(0, 35)
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-line text-[13px] text-mute">{shown.slice(0, 7).map((d) => <div key={d} className="px-2 py-2">{weekdayShort(d)}</div>)}</div>
      <div className="grid grid-cols-7">
        {shown.map((d, i) => {
          const { events, tasks, ends } = at(d), all = [...ends, ...events.map((e) => <EventChip key={e.id} e={e} />), ...tasks.map((x) => <TaskChip key={x.id} x={x} />)]
          return (
            <div key={d} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, d)} onClick={(e) => { if (innerWidth < 768) pick(d); else if (e.target === e.currentTarget) openDialog({ type: 'event', preset: { date: d } }) }} className={cx('min-h-17 min-w-0 border-line p-1 md:min-h-29', i % 7 > 0 && 'border-l', i > 6 && 'border-t', d.slice(0, 7) !== date.slice(0, 7) && 'bg-side text-faint')}>
              <button type="button" aria-label={formatLong(d)} onClick={(e) => { e.stopPropagation(); pick(d) }} className={cx('mb-0.5 flex size-6 items-center justify-center rounded-full text-[13px] tabular-nums hover:bg-hover', d === now && 'bg-accent font-medium text-on-accent hover:bg-accent')}>{+d.slice(8)}</button>
              <div className="space-y-0.5 max-md:hidden">{all.slice(0, all.length > 4 ? 3 : 4)}{all.length > 4 && <button type="button" onClick={(e) => { e.stopPropagation(); pick(d) }} className={cx(chip, 'text-mute hover:bg-hover')}>{t('{n} till', { n: all.length - 3 })}</button>}</div>
              <div className="flex flex-wrap gap-1 px-1 md:hidden">{[...events.map((e) => `var(--ev-${e.color})`), ...tasks.map(() => 'var(--mute)'), ...ends.map(() => 'var(--warn)')].slice(0, 4).map((c, k) => <span key={k} className="size-1.5 rounded-full" style={{ background: c }} />)}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TimeGrid({ days, pick }: { days: ISODate[]; pick: (d: ISODate) => void }) {
  const at = useDay(), now = today(), box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.scrollTo({ top: HOUR * 7.5 }) }, [])
  const cols = { gridTemplateColumns: `52px repeat(${days.length}, minmax(0, 1fr))` }, data = days.map((d) => ({ d, ...at(d) }))
  return (
    <div className="card overflow-x-auto">
      <div className={days.length > 1 ? 'min-w-[720px]' : ''}>
        <div className="grid border-b border-line" style={cols}>
          <span />
          {data.map(({ d, events, tasks, ends }) => (
            <div key={d} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, d)} className="min-w-0 border-l border-line p-1.5">
              {days.length > 1 && <button type="button" onClick={() => pick(d)} className="mb-1 flex items-center gap-1.5 rounded-md px-1 text-mute hover:text-ink">{weekdayShort(d)}<span className={cx('flex size-6 items-center justify-center rounded-full tabular-nums', d === now && 'bg-accent font-medium text-on-accent')}>{+d.slice(8)}</span></button>}
              <div className="space-y-0.5">{ends}{events.filter((e) => e.allDay).map((e) => <EventChip key={e.id} e={e} />)}{tasks.map((x) => <TaskChip key={x.id} x={x} />)}</div>
            </div>
          ))}
        </div>
        <div ref={box} className="h-[62dvh] overflow-y-auto">
          <div className="relative grid" style={{ ...cols, height: HOUR * 24 }}>
            <div>{Array.from({ length: 23 }, (_, h) => <span key={h} className="absolute w-11 -translate-y-1/2 text-right text-[13px] text-faint tabular-nums" style={{ top: (h + 1) * HOUR }}>{toClock((h + 1) * 60)}</span>)}</div>
            {data.map(({ d, events }) => (
              <div key={d} aria-label={formatLong(d)} onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const [kind, id] = e.dataTransfer.getData('text/plain').split(':'), ev = useData.getState().events.find((x) => x.id === id)
                  if (kind !== 'event' || !ev || ev.allDay) return drop(e, d)
                  e.preventDefault()
                  const len = toMin(ev.to) - toMin(ev.from), from = Math.max(0, Math.min(1439 - len, Math.round(((e.clientY - e.currentTarget.getBoundingClientRect().top) / HOUR) * 4) * 15))
                  patch('events', id, { date: d, from: toClock(from), to: toClock(from + len) })
                }}
                onClick={(e) => { if (e.target !== e.currentTarget) return; const from = Math.min(22 * 60 + 30, Math.floor((e.nativeEvent.offsetY / HOUR) * 2) * 30); openDialog({ type: 'event', preset: { date: d, from: toClock(from), to: toClock(from + 60) } }) }}
                className="relative border-l border-line" style={{ backgroundImage: 'linear-gradient(var(--line) 1px, transparent 1px)', backgroundSize: `100% ${HOUR}px` }}>
                {layoutDay(events).map(({ event: e, lane, lanes }) => {
                  const h = Math.max(20, ((toMin(e.to) - toMin(e.from)) / 60) * HOUR - 2)
                  return <button key={e.id} type="button" {...drag('event', e.id)} onClick={() => openDialog({ type: 'event', id: e.id })} title={`${e.from}–${e.to} ${e.title}`} className="absolute overflow-hidden rounded-[6px] px-1.5 py-0.5 text-left text-[13px] leading-[18px] transition hover:brightness-110" style={{ ...tint(e.color), top: (toMin(e.from) / 60) * HOUR + 1, height: h, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}><span className="block truncate">{e.title}</span>{h > 38 && <span className="block text-mute tabular-nums">{e.from}–{e.to}</span>}</button>
                })}
                {d === now && <div className="pointer-events-none absolute inset-x-0 h-px bg-accent" style={{ top: (toMin(clock()) / 60) * HOUR }}><span className="absolute -top-1 -left-1 size-2 rounded-full bg-accent" /></div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Calendar() {
  const [params] = useSearchParams(), asked = params.get('date'), ws = useData((s) => s.settings.weekStart)
  const [view, setView] = useState<'month' | 'week' | 'day'>('month'), [date, setDate] = useState(asked ?? today())
  useEffect(() => { if (asked && /^\d{4}-\d\d-\d\d$/.test(asked)) setDate(asked) }, [asked])
  const move = (n: number) => setDate(view === 'month' ? addMonths(startOfMonth(date), n) : addDays(date, view === 'week' ? 7 * n : n))
  const pick = (d: ISODate) => { setDate(d); setView('day') }
  const long = formatLong(date), thursday = addDays(date, 3 - weekday(date))
  const title = view === 'month' ? formatMonth(date) : view === 'week' ? `${formatMonth(thursday)}, ${t('vecka {n}', { n: isoWeek(date) })}` : long[0].toUpperCase() + long.slice(1)
  return (
    <Page wide title={t('Kalender')} sub={title} actions={<Button kind="primary" icon={Plus} onClick={() => openDialog({ type: 'event', preset: { date: view === 'month' ? today() : date } })}>{t('Ny händelse')}</Button>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Tabs label={t('Vy')} value={view} onChange={setView} options={[{ id: 'month', label: t('Månad') }, { id: 'week', label: t('Vecka') }, { id: 'day', label: t('Dag') }]} />
        <div className="flex items-center gap-1"><Button onClick={() => setDate(today())}>{t('Idag')}</Button><IconButton icon={ChevronLeft} label={t('Föregående')} onClick={() => move(-1)} /><IconButton icon={ChevronRight} label={t('Nästa')} onClick={() => move(1)} /></div>
      </div>
      {view === 'month' ? <Month date={date} pick={pick} /> : <TimeGrid key={view} days={view === 'day' ? [date] : range(startOfWeek(date, ws), 7)} pick={pick} />}
      <p className="mt-3 text-[13px] text-faint max-md:hidden">{t('Klicka på en tom yta för att boka. Dra uppgifter och händelser för att flytta dem.')}</p>
    </Page>
  )
}
