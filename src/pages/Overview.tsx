import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, LayoutDashboard, Plus, RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { HabitToday } from '../components/habit'
import { byDue, byPrio, isOpen, TaskRow } from '../components/tasks'
import { Button, Card, cx, IconButton, Page, Progress } from '../components/ui'
import { clock, diffDays, duration, formatLong, relative, today, weekdayShort } from '../lib/dates'
import { defaultWidgets, newNote } from '../lib/factory'
import { isScheduled } from '../lib/habits'
import { t } from '../lib/i18n'
import { goalProgress, projectProgress } from '../lib/progress'
import { focusOn, series, totals } from '../lib/stats'
import type { WidgetId, WidgetPref } from '../lib/types'
import { put, saveSettings, useData } from '../store/data'
import { openDialog } from '../store/ui'

const More = ({ to }: { to: string }) => <Link to={to} className="text-[13px] text-mute hover:text-ink">{t('Visa alla')}</Link>
const None = ({ children }: { children: ReactNode }) => <p className="px-4 py-5 text-mute">{children}</p>

export const widgetNames = (): Record<WidgetId, string> => ({
  stats: t('Dagen i siffror'), today: t('Dagens uppgifter'), events: t('Dagens kalender'), habits: t('Dagens vanor'),
  deadlines: t('Kommande deadlines'), projects: t('Aktiva projekt'), goals: t('Aktiva mål'), week: t('Veckans produktivitet'),
})

function Stats() {
  const d = useData(), now = today()
  const week = totals(series(d, 7, now).buckets)
  const due = d.tasks.filter((x) => x.due && x.due <= now && isOpen(x)).length
  const done = series(d, 7, now).buckets.at(-1)!.tasks
  const habits = d.habits.filter((h) => isScheduled(h, now))
  const cells = [
    { label: t('Kvar idag'), value: String(due), sub: t('{n} klara idag', { n: done }) },
    { label: t('Vanor idag'), value: `${habits.filter((h) => h.log.includes(now)).length}/${habits.length}`, sub: t('{n} gjorda på 7 dagar', { n: week.habits }) },
    { label: t('Fokus idag'), value: duration(focusOn(d, now)), sub: t('{n} på 7 dagar', { n: duration(week.focus) }) },
    { label: t('Klara på 7 dagar'), value: String(week.tasks), sub: t('{n} poäng', { n: week.score }) },
  ]
  return (
    <div className="card grid grid-cols-2 lg:grid-cols-4">
      {cells.map((c, i) => (
        <div key={c.label} className={cx('border-line p-4', i % 2 === 1 && 'border-l', i > 1 && 'border-t lg:border-t-0', i === 2 && 'lg:border-l')}>
          <p className="text-mute">{c.label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{c.value}</p>
          <p className="text-[13px] text-faint">{c.sub}</p>
        </div>
      ))}
    </div>
  )
}

function Today() {
  const tasks = useData((s) => s.tasks), now = today()
  const list = tasks.filter((x) => isOpen(x) && ((x.due && x.due <= now) || x.start === now)).sort((a, b) => byPrio(a, b) || byDue(a, b))
  return (
    <Card title={t('Dagens uppgifter')} action={<More to="/tasks/today" />} pad={false}>
      {list.length ? list.slice(0, 7).map((x) => <TaskRow key={x.id} x={x} />) : <None>{t('Inget kvar att göra idag.')}</None>}
      <button type="button" onClick={() => openDialog({ type: 'task', preset: { due: now } })} className={cx('flex h-10 w-full items-center gap-3 border-line px-4 text-mute hover:text-ink', !list.length && 'border-t')}><Plus size={16} />{t('Lägg till för idag')}</button>
    </Card>
  )
}

function Deadlines() {
  const d = useData(), now = today()
  const rows = [
    ...d.tasks.filter((x) => isOpen(x) && x.due && x.due > now).map((x) => ({ id: x.id, title: x.title, date: x.due!, kind: t('Uppgift'), open: () => openDialog({ type: 'task', id: x.id }), to: '' })),
    ...d.projects.filter((x) => !x.archived && x.status !== 'done' && x.due && x.due >= now).map((x) => ({ id: x.id, title: x.name, date: x.due!, kind: t('Projektslut'), open: undefined, to: '/projects/' + x.id })),
    ...d.goals.filter((x) => x.status === 'active' && x.end && x.end >= now).map((x) => ({ id: x.id, title: x.title, date: x.end!, kind: t('Målslut'), open: undefined, to: '/goals/' + x.id })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6)
  return (
    <Card title={t('Kommande deadlines')} action={<More to="/calendar" />} pad={false}>
      {!rows.length && <None>{t('Inga deadlines framöver.')}</None>}
      {rows.map((r) => {
        const body = <><span className="min-w-0 flex-1 truncate">{r.title}</span><span className="text-[13px] text-faint max-sm:hidden">{r.kind}</span><span className={cx('text-right text-[13px]', diffDays(r.date, now) <= 1 ? 'text-warn' : 'text-mute')}>{relative(r.date)}</span></>
        const c = 'flex min-h-10 w-full items-center gap-4 border-b border-line px-4 text-left last:border-0 hover:bg-raised'
        return r.open ? <button key={r.id} type="button" className={c} onClick={r.open}>{body}</button> : <Link key={r.id} to={r.to} className={c}>{body}</Link>
      })}
    </Card>
  )
}

function Bars({ rows, none }: { rows: { id: string; to: string; name: string; value: number; hint: string }[]; none: string }) {
  if (!rows.length) return <None>{none}</None>
  return rows.slice(0, 5).map((r) => (
    <Link key={r.id} to={r.to} className="block border-b border-line px-4 py-3 last:border-0 hover:bg-raised">
      <span className="flex items-baseline gap-3"><span className="min-w-0 flex-1 truncate">{r.name}</span><span className="text-[13px] text-faint">{r.hint}</span><span className="w-10 text-right text-mute tabular-nums">{r.value} %</span></span>
      <Progress value={r.value} label={r.name} className="mt-2" />
    </Link>
  ))
}
function Projects() {
  const d = useData()
  return <Card title={t('Aktiva projekt')} action={<More to="/projects" />} pad={false}><Bars none={t('Inga aktiva projekt.')} rows={d.projects.filter((p) => !p.archived && p.status === 'active').map((p) => ({ id: p.id, to: '/projects/' + p.id, name: p.name, value: projectProgress(p, d.tasks), hint: p.due ? relative(p.due) : '' }))} /></Card>
}
function Goals() {
  const d = useData()
  return <Card title={t('Aktiva mål')} action={<More to="/goals" />} pad={false}><Bars none={t('Inga aktiva mål.')} rows={d.goals.filter((g) => g.status === 'active').map((g) => ({ id: g.id, to: '/goals/' + g.id, name: g.title, value: goalProgress(g, d), hint: g.measure === 'value' ? `${g.current} / ${g.target} ${g.unit}` : '' }))} /></Card>
}
function Habits() {
  const habits = useData((s) => s.habits).filter((h) => isScheduled(h, today()))
  return <Card title={t('Dagens vanor')} action={<More to="/habits" />} pad={false}>{habits.length ? habits.map((h) => <HabitToday key={h.id} h={h} />) : <None>{t('Inga vanor planerade idag.')}</None>}</Card>
}
function Events() {
  const now = today(), time = clock()
  const list = useData((s) => s.events).filter((e) => e.date === now).sort((a, b) => +b.allDay - +a.allDay || a.from.localeCompare(b.from))
  return (
    <Card title={t('Dagens kalender')} action={<More to="/calendar" />} pad={false}>
      {!list.length && <None>{t('Inget inbokat idag.')}</None>}
      {list.map((e) => (
        <button key={e.id} type="button" onClick={() => openDialog({ type: 'event', id: e.id })} className={cx('flex min-h-11 w-full items-center gap-3 border-b border-line px-4 text-left last:border-0 hover:bg-raised', !e.allDay && e.to < time && 'text-faint')}>
          <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--ev-${e.color})` }} />
          <span className="min-w-0 flex-1 truncate">{e.title}</span>
          <span className="text-[13px] text-mute tabular-nums">{e.allDay ? t('Heldag') : `${e.from}–${e.to}`}</span>
        </button>
      ))}
    </Card>
  )
}
function Week() {
  const d = useData(), { buckets } = series(d, 7, today())
  const max = Math.max(1, ...buckets.map((b) => b.score))
  return (
    <Card title={t('Veckans produktivitet')} action={<More to="/analytics" />}>
      <div className="flex h-36 gap-2">
        {buckets.map((b) => {
          const tip = t('{d}: {p} poäng. {a} uppgifter, {h} vanor, {f} fokus', { d: relative(b.from), p: b.score, a: b.tasks, h: b.habits, f: duration(b.focus) })
          return (
            <div key={b.from} title={tip} role="img" aria-label={tip} className="group flex flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[13px] text-mute tabular-nums">{b.score}</span>
              <span className="w-full max-w-9 rounded-t-[4px] bg-accent transition group-hover:brightness-110" style={{ height: `${(b.score / max) * 84}px`, minHeight: 2 }} />
              <span className="text-[13px] text-faint">{weekdayShort(b.from)}</span>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-[13px] text-faint">{t('1 poäng per uppgift, vana och 25 fokusminuter.')}</p>
    </Card>
  )
}

const views: Record<WidgetId, () => ReactNode> = { stats: Stats, today: Today, deadlines: Deadlines, projects: Projects, goals: Goals, habits: Habits, events: Events, week: Week }

function Editor({ widgets, done }: { widgets: WidgetPref[]; done: () => void }) {
  const [over, setOver] = useState<string | null>(null)
  const names = widgetNames()
  const set = (w: WidgetPref[]) => saveSettings({ widgets: w })
  const move = (from: number, to: number) => { const w = [...widgets]; w.splice(to, 0, ...w.splice(from, 1)); set(w) }
  return (
    <Card className="rise mb-4" pad={false} title={t('Anpassa översikten')} action={<span className="flex"><Button kind="ghost" icon={RotateCcw} onClick={() => set(defaultWidgets())}>{t('Återställ')}</Button><Button kind="ghost" onClick={done}>{t('Klar')}</Button></span>}>
      {widgets.map((w, i) => (
        <div
          key={w.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))} onDragOver={(e) => { e.preventDefault(); setOver(w.id) }} onDragEnd={() => setOver(null)}
          onDrop={(e) => { e.preventDefault(); setOver(null); move(+e.dataTransfer.getData('text/plain'), i) }}
          className={cx('flex min-h-11 cursor-grab items-center gap-2 border-b border-line px-3 last:border-0', over === w.id && 'bg-hover')}
        >
          <GripVertical size={15} className="text-faint" />
          <span className={cx('flex-1', !w.visible && 'text-faint')}>{names[w.id]}</span>
          <IconButton icon={ArrowUp} label={t('Flytta upp {x}', { x: names[w.id] })} disabled={i === 0} onClick={() => move(i, i - 1)} />
          <IconButton icon={ArrowDown} label={t('Flytta ned {x}', { x: names[w.id] })} disabled={i === widgets.length - 1} onClick={() => move(i, i + 1)} />
          <IconButton icon={w.visible ? Eye : EyeOff} label={w.visible ? t('Dölj {x}', { x: names[w.id] }) : t('Visa {x}', { x: names[w.id] })} onClick={() => set(widgets.map((x) => (x.id === w.id ? { ...x, visible: !x.visible } : x)))} />
        </div>
      ))}
    </Card>
  )
}

export function CreateMenu() {
  const go = useNavigate(), [open, setOpen] = useState(false)
  const items: [string, () => void][] = [
    [t('Ny uppgift'), () => openDialog({ type: 'task' })], [t('Nytt projekt'), () => openDialog({ type: 'project' })], [t('Nytt mål'), () => openDialog({ type: 'goal' })],
    [t('Ny anteckning'), () => { const n = newNote(); put('notes', n); go('/notes/' + n.id) }],
  ]
  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <Button kind="primary" icon={Plus} aria-expanded={open} onClick={() => setOpen(!open)}>{t('Skapa')}</Button>
      {open && <div className="rise absolute right-0 z-10 mt-1.5 w-40 rounded-lg border border-strong bg-raised p-1 shadow-lg shadow-black/30">{items.map(([l, run]) => <button key={l} type="button" className="block h-8 w-full rounded-md px-2.5 text-left hover:bg-hover pointer-coarse:h-11" onClick={() => { setOpen(false); run() }}>{l}</button>)}</div>}
    </div>
  )
}

export default function Overview() {
  const { name, widgets } = useData((s) => s.settings)
  const [edit, setEdit] = useState(false)
  const h = +clock().slice(0, 2)
  const greet = h < 5 ? t('God natt') : h < 10 ? t('God morgon') : h < 18 ? t('Hej') : t('God kväll')
  const long = formatLong(today())
  const shown = widgets.filter((w) => w.visible)
  // Breda widgets bryter av. Övriga fördelas på två kolumner, så att korten behåller sin egen höjd.
  const groups: WidgetId[][] = []
  for (const { id } of shown) {
    const last = groups.at(-1)
    if (id === 'stats' || !last || last[0] === 'stats') groups.push([id])
    else last.push(id)
  }
  const draw = (id: WidgetId) => { const V = views[id]; return <V key={id} /> }
  return (
    <Page title={name ? `${greet}, ${name}` : greet} sub={long[0].toUpperCase() + long.slice(1)} actions={<><Button icon={LayoutDashboard} onClick={() => setEdit(!edit)}>{t('Anpassa')}</Button><CreateMenu /></>}>
      {edit && <Editor widgets={widgets} done={() => setEdit(false)} />}
      <div className="space-y-4">
        {groups.map((g) => g[0] === 'stats' ? draw('stats') : (
          <div key={g[0]} className="grid gap-4 lg:grid-cols-2">
            {[0, 1].map((c) => <div key={c} className={cx('min-w-0 space-y-4', g.length === 1 && c === 0 && 'lg:col-span-2')}>{g.filter((_, i) => i % 2 === c).map(draw)}</div>)}
          </div>
        ))}
        {!shown.length && <p className="text-mute">{t('Alla widgets är dolda. Tryck på Anpassa för att visa dem igen.')}</p>}
      </div>
    </Page>
  )
}
