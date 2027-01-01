import { Flame } from 'lucide-react'
import { addDays, formatDate, monthShort, startOfWeek, today } from '../lib/dates'
import { isScheduled, streaks } from '../lib/habits'
import { t } from '../lib/i18n'
import type { Habit } from '../lib/types'
import { toggleHabit } from '../store/data'
import { Checkbox, cx } from './ui'

export function StreakText({ h, best }: { h: Habit; best?: boolean }) {
  const s = streaks(h, today()), n = best ? s.best : s.current
  return <>{s.unit === 'week' ? (n === 1 ? t('1 vecka') : t('{n} veckor', { n })) : n === 1 ? t('1 dag') : t('{n} dagar', { n })}</>
}

export function HabitToday({ h }: { h: Habit }) {
  const now = today(), on = h.log.includes(now)
  return (
    <div className="flex min-h-11 items-center gap-3 border-b border-line px-4 last:border-0">
      <Checkbox round on={on} label={h.name} onChange={() => toggleHabit(h.id, now)} />
      <span className={cx('min-w-0 flex-1 truncate', on && 'text-mute')}>{h.name}</span>
      <span className="flex items-center gap-1 text-[13px] text-mute"><Flame size={13} /><StreakText h={h} /></span>
    </div>
  )
}

/** Historik vecka för vecka. Varje ruta är en knapp, så att äldre dagar kan rättas. */
export function Heatmap({ h, weeks = 20 }: { h: Habit; weeks?: number }) {
  const now = today(), first = addDays(startOfWeek(now), -7 * (weeks - 1)), log = new Set(h.log)
  return (
    <div className="overflow-x-auto pb-1" ref={(el) => { if (el) el.scrollLeft = el.scrollWidth }}>
      <div className="flex w-max gap-[3px]">
        {Array.from({ length: weeks }, (_, w) => {
          const mon = addDays(first, w * 7), label = mon.slice(8) <= '07' || w === 0
          return (
            <div key={mon} className="flex w-[15px] flex-col gap-[3px]">
              <span className="h-5 text-[13px] whitespace-nowrap text-faint">{label && monthShort(mon)}</span>
              {Array.from({ length: 7 }, (_, i) => {
                const d = addDays(mon, i), on = log.has(d)
                if (d > now) return <span key={d} className="size-[15px]" />
                const text = `${formatDate(d)}: ${on ? t('gjord') : isScheduled(h, d) ? t('inte gjord') : t('inte planerad')}`
                return <button key={d} type="button" title={text} aria-label={text} aria-pressed={on} onClick={() => toggleHabit(h.id, d)} className={cx('size-[15px] rounded-[3px] transition hover:outline-1 hover:outline-ink', on ? 'bg-accent' : isScheduled(h, d) ? 'bg-hover' : 'border border-line')} />
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
