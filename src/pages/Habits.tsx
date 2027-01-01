import { Flame, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Heatmap, StreakText } from '../components/habit'
import { Button, Card, Checkbox, cx, Empty, IconButton, Page } from '../components/ui'
import { addDays, formatLong, range, startOfWeek, today, weekdayShort } from '../lib/dates'
import { completion, isScheduled } from '../lib/habits'
import { t } from '../lib/i18n'
import { scheduleLabel } from '../lib/labels'
import type { Habit } from '../lib/types'
import { toggleHabit, useData } from '../store/data'
import { openDialog } from '../store/ui'

const pct = (n: number | null) => (n === null ? t('Ingen data') : `${n} %`)

function Detail({ h }: { h: Habit }) {
  const now = today(), ws = useData((s) => s.settings.weekStart)
  const stats: [string, React.ReactNode][] = [[t('Nuvarande svit'), <StreakText h={h} />], [t('Längsta svit'), <StreakText h={h} best />], [t('Senaste 7 dagarna'), pct(completion(h, addDays(now, -6), now))], [t('Senaste 30 dagarna'), pct(completion(h, addDays(now, -29), now))]]
  const weeks = Array.from({ length: 8 }, (_, i) => { const from = addDays(startOfWeek(now, ws), -7 * (7 - i)); const end = addDays(from, 6); return { from, v: completion(h, from, end > now ? now : end) } })
  return (
    <Card title={h.name} action={<IconButton icon={Pencil} label={t('Redigera {x}', { x: h.name })} className="-mr-2" onClick={() => openDialog({ type: 'habit', id: h.id })} />}>
      {h.description && <p className="mb-4 text-mute">{h.description}</p>}
      <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">{stats.map(([k, v]) => <div key={k}><dt className="text-[13px] text-mute">{k}</dt><dd className="text-lg font-semibold tracking-tight">{v}</dd></div>)}</dl>
      <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className="min-w-0"><h3 className="mb-1 text-mute">{t('Historik')}</h3><Heatmap h={h} /><p className="mt-2 text-[13px] text-faint">{t('Tryck på en ruta för att ändra en dag.')}</p></div>
        <div className="min-w-0"><h3 className="mb-3 text-mute">{t('Genomfört per vecka')}</h3>
          <div className="flex h-[136px] gap-2">{weeks.map((w) => <div key={w.from} title={`${weekLabel(w.from)}: ${pct(w.v)}`} className="flex flex-1 flex-col items-center justify-end gap-1"><span className="text-[13px] text-mute tabular-nums">{w.v ?? ''}</span><span className="w-full max-w-8 rounded-t-[4px] bg-accent" style={{ height: `${(w.v ?? 0) * 0.84}px`, minHeight: 2 }} /><span className="text-[13px] text-faint tabular-nums">{`${+w.from.slice(8)}/${+w.from.slice(5, 7)}`}</span></div>)}</div>
        </div>
      </div>
    </Card>
  )
}
const weekLabel = (from: string) => t('Veckan från {x}', { x: formatLong(from) })

export default function Habits() {
  const habits = useData((s) => s.habits), now = today(), days = range(addDays(now, -6), 7)
  const [sel, setSel] = useState<string | null>(null), current = habits.find((h) => h.id === sel) ?? habits[0]
  const add = <Button kind="primary" icon={Plus} onClick={() => openDialog({ type: 'habit' })}>{t('Ny vana')}</Button>
  const plan = habits.filter((h) => isScheduled(h, now)), done = plan.filter((h) => h.log.includes(now)).length
  return (
    <Page title={t('Vanor')} sub={habits.length ? t('{a} av {b} gjorda idag', { a: done, b: plan.length }) : undefined} actions={add}>
      {!habits.length ? <Card pad={false}><Empty icon={Flame} title={t('Inga vanor ännu')} text={t('Välj något litet som du vill göra ofta och bocka av det här.')} action={add} /></Card> : (
        <div className="space-y-4">
          <Card pad={false}>
            <div className="flex items-center border-b border-line px-4 py-2 text-[13px] text-mute"><span className="flex-1" />{days.map((d, i) => <span key={d} className={cx('w-9 text-center', i < 2 && 'max-sm:hidden', d === now && 'text-ink')}>{weekdayShort(d)}</span>)}<span className="w-20 text-right max-sm:hidden">{t('Svit')}</span></div>
            {habits.map((h) => (
              <div key={h.id} className={cx('flex min-h-14 items-center border-b border-line px-4 last:border-0', current.id === h.id && 'bg-raised')}>
                <button type="button" aria-pressed={current.id === h.id} onClick={() => setSel(h.id)} className="min-w-0 flex-1 py-2 pr-2 text-left"><span className="block truncate">{h.name}</span><span className="block truncate text-[13px] text-faint">{scheduleLabel(h.schedule)}</span></button>
                {days.map((d, i) => <span key={d} className={cx('flex w-9 justify-center', i < 2 && 'max-sm:hidden', !isScheduled(h, d) && !h.log.includes(d) && 'opacity-30')}><Checkbox round on={h.log.includes(d)} label={`${h.name}, ${formatLong(d)}`} onChange={() => toggleHabit(h.id, d)} /></span>)}
                <span className="w-20 text-right text-mute max-sm:hidden"><StreakText h={h} /></span>
              </div>
            ))}
          </Card>
          <Detail key={current.id} h={current} />
        </div>
      )}
    </Page>
  )
}
