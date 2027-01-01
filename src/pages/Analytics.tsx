import { ChartNoAxesColumn } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, Empty, Page, PriorityMark, Progress, Tabs } from '../components/ui'
import { duration, formatDate, today } from '../lib/dates'
import { completion } from '../lib/habits'
import { t } from '../lib/i18n'
import { priorityLabel, weekdays } from '../lib/labels'
import { goalProgress, projectProgress } from '../lib/progress'
import { byPriority, byWeekday, series, spanStart, totals, type Span } from '../lib/stats'
import { useData } from '../store/data'

interface Point { label: string; full: string; value: number }
function Chart({ data, name, format = String, height = 200 }: { data: Point[]; name: string; format?: (n: number) => string; height?: number }) {
  return (
    <div role="img" aria-label={`${name}. ${data.map((p) => `${p.full}: ${format(p.value)}`).join(', ')}`}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--faint)', fontSize: 13 }} minTickGap={14} tickMargin={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--faint)', fontSize: 13 }} />
          <Tooltip cursor={{ fill: 'var(--hover)' }} isAnimationActive={false} content={({ active, payload }) => active && payload?.[0] ? <div className="rounded-lg border border-strong bg-raised px-3 py-2 shadow-lg shadow-black/30"><p className="text-[13px] text-mute">{(payload[0].payload as Point).full}</p><p className="font-medium">{format(Number(payload[0].value))}</p></div> : null} />
          <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const List = ({ rows, none }: { rows: { id: string; name: string; value: number; to: string }[]; none: string }) => rows.length ? (
  <div className="space-y-3.5">{rows.map((r) => <Link key={r.id} to={r.to} className="block hover:text-accent"><span className="mb-1.5 flex justify-between gap-3"><span className="truncate">{r.name}</span><span className="text-mute tabular-nums">{r.value} %</span></span><Progress value={r.value} label={r.name} /></Link>)}</div>
) : <p className="text-mute">{none}</p>

export default function Analytics() {
  const d = useData(), now = today(), [span, setSpan] = useState<'7' | '30' | '90' | 'all'>('30')
  const s: Span = span === 'all' ? 'all' : (+span as 7 | 30 | 90)
  const { unit, buckets } = series(d, s, now, d.settings.weekStart), sum = totals(buckets), from = spanStart(d, s, now)
  const pts = (k: 'tasks' | 'habits' | 'focus' | 'score'): Point[] => buckets.map((b) => ({ label: `${+b.from.slice(8)}/${+b.from.slice(5, 7)}`, full: unit === 'week' ? `${formatDate(b.from)} – ${formatDate(b.to)}` : formatDate(b.from), value: b[k] }))
  const wd = byWeekday(d, s, now), best = Math.max(...wd), prio = byPriority(d, s, now), top = Math.max(1, ...prio.map((p) => p.done + p.open))
  const title = (day: string, week: string) => (unit === 'day' ? day : week)
  const rates = d.habits.map((h) => ({ id: h.id, name: h.name, value: completion(h, from, now), to: '/habits' })).filter((x): x is typeof x & { value: number } => x.value !== null)
  const kpi: [string, string][] = [[t('Slutförda uppgifter'), String(sum.tasks)], [t('Genomförda vanor'), String(sum.habits)], [t('Total fokustid'), duration(sum.focus)], [t('Produktivitetspoäng'), String(sum.score)]]
  const empty = !d.tasks.length && !d.habits.length && !d.sessions.length
  return (
    <Page title={t('Analys')} sub={t('{a} till {b}', { a: formatDate(from), b: formatDate(now) })} actions={<Tabs label={t('Period')} value={span} onChange={setSpan} options={[{ id: '7', label: t('7 dagar') }, { id: '30', label: t('30 dagar') }, { id: '90', label: t('90 dagar') }, { id: 'all', label: t('All tid') }]} />}>
      {empty ? <Card pad={false}><Empty icon={ChartNoAxesColumn} title={t('Ingen statistik ännu')} text={t('Slutför en uppgift, bocka av en vana eller kör ett fokuspass, så börjar graferna fyllas.')} /></Card> : (
        <div className="space-y-4">
          <dl className="card grid grid-cols-2 lg:grid-cols-4">{kpi.map(([k, v], i) => <div key={k} className={['border-line p-4', i % 2 ? 'border-l' : '', i > 1 ? 'border-t lg:border-t-0' : '', i === 2 ? 'lg:border-l' : ''].join(' ')}><dt className="text-mute">{k}</dt><dd className="mt-1 text-2xl font-semibold tracking-tight">{v}</dd></div>)}</dl>
          <Card title={title(t('Produktivitet per dag'), t('Produktivitet per vecka'))}><Chart name={t('Produktivitet')} data={pts('score')} format={(n) => t('{n} poäng', { n })} height={230} /><p className="mt-2 text-[13px] text-faint">{t('1 poäng per uppgift, vana och 25 fokusminuter.')}</p></Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title={title(t('Slutförda uppgifter per dag'), t('Slutförda uppgifter per vecka'))}><Chart name={t('Slutförda uppgifter')} data={pts('tasks')} format={(n) => (n === 1 ? t('1 uppgift') : t('{n} uppgifter', { n }))} /></Card>
            <Card title={title(t('Fokusminuter per dag'), t('Fokusminuter per vecka'))}><Chart name={t('Fokusminuter')} data={pts('focus')} format={duration} /></Card>
            <Card title={title(t('Genomförda vanor per dag'), t('Genomförda vanor per vecka'))}><Chart name={t('Genomförda vanor')} data={pts('habits')} format={(n) => (n === 1 ? t('1 vana') : t('{n} vanor', { n }))} /></Card>
            <Card title={t('Snitt per veckodag')}><Chart name={t('Snitt per veckodag')} data={weekdays().map((label, i) => ({ label, full: label, value: wd[i] }))} format={(n) => t('{n} poäng i snitt', { n })} />{best > 0 && <p className="mt-2 text-[13px] text-faint">{t('Du får mest gjort på: {x}.', { x: weekdays()[wd.indexOf(best)].toLowerCase() })}</p>}</Card>
            <Card title={t('Uppgifter per prioritet')}>
              <div className="space-y-3.5">{prio.map((p) => <div key={p.priority}><p className="mb-1.5 flex items-center gap-2.5"><PriorityMark p={p.priority} /><span className="flex-1">{priorityLabel(p.priority)}</span><span className="text-mute">{t('{a} klara, {b} öppna', { a: p.done, b: p.open })}</span></p><div className="flex h-2 gap-0.5"><span className="rounded-full bg-accent" style={{ width: `${(p.done / top) * 100}%` }} /><span className="rounded-full bg-strong" style={{ width: `${(p.open / top) * 100}%` }} /></div></div>)}</div>
              <p className="mt-4 flex gap-4 text-[13px] text-mute"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-accent" />{t('Klara i perioden')}</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-strong" />{t('Öppna nu')}</span></p>
            </Card>
            <Card title={t('Vanor i perioden')}><List none={t('Inga vanor ännu')} rows={rates} /></Card>
            <Card title={t('Projektframsteg')}><List none={t('Inga projekt ännu')} rows={d.projects.filter((p) => !p.archived).map((p) => ({ id: p.id, name: p.name, value: projectProgress(p, d.tasks), to: '/projects/' + p.id }))} /></Card>
            <Card title={t('Måluppfyllelse')}><List none={t('Inga mål ännu')} rows={d.goals.map((g) => ({ id: g.id, name: g.title, value: goalProgress(g, d), to: '/goals/' + g.id }))} /></Card>
          </div>
        </div>
      )}
    </Page>
  )
}
