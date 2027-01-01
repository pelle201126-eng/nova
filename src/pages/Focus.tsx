import { Pause, Play, RotateCcw, SkipForward, Timer } from 'lucide-react'
import { useEffect } from 'react'
import { FocusClock } from '../components/nav'
import { isOpen } from '../components/tasks'
import { Button, Card, cx, Empty, Field, Page, Select, Tabs } from '../components/ui'
import { dayOf, duration, relative, today, weekdayShort, clock } from '../lib/dates'
import { t } from '../lib/i18n'
import { focusOn, series, totals } from '../lib/stats'
import { saveSettings, useData } from '../store/data'
import { choosePhase, chooseTask, finishEarly, pause, phaseMs, remaining, reset, start, useFocus, type Phase } from '../store/focus'

function Dial() {
  const s = useFocus(), f = useData((d) => d.settings.focus)
  const total = s.total ?? phaseMs(s.phase, f), R = 130, C = 2 * Math.PI * R
  const share = remaining(s, f) / total
  return (
    <div className="relative mx-auto my-8 size-[280px]">
      <svg viewBox="0 0 280 280" className="-rotate-90" aria-hidden>
        <circle cx="140" cy="140" r={R} fill="none" stroke="var(--hover)" strokeWidth="5" />
        <circle key={`${s.endsAt}-${s.phase}`} cx="140" cy="140" r={R} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - share)} style={s.endsAt ? { animation: `drain ${remaining(s, f)}ms linear forwards` } : undefined} />
      </svg>
      <style>{`@keyframes drain { to { stroke-dashoffset: ${C}; } }`}</style>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span role="timer" className="text-6xl font-medium tracking-tight"><FocusClock /></span><span className="mt-1 text-mute">{s.phase === 'work' ? t('Pass {a} av {b}', { a: s.round, b: f.rounds }) : t('Paus')}</span></div>
    </div>
  )
}

export default function Focus() {
  const s = useFocus(), d = useData(), f = d.settings.focus, now = today()
  const running = s.endsAt !== null, begun = s.startedAt !== null
  const week = series(d, 7, now).buckets, max = Math.max(1, ...week.map((b) => b.focus))
  const task = d.tasks.find((x) => x.id === s.taskId)
  const log = [...d.sessions].sort((a, b) => b.createdAt - a.createdAt).slice(0, 12)
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'Space' && !(e.target as HTMLElement).closest('input,select,button,textarea,dialog,a')) { e.preventDefault(); if (useFocus.getState().endsAt) pause(); else start() } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  const num = (key: keyof typeof f, label: string, hi: number) => <Field label={label}><input type="number" min={1} max={hi} className="field" value={f[key]} onChange={(e) => saveSettings({ focus: { ...f, [key]: Math.max(1, Math.min(hi, Math.round(+e.target.value) || 1)) } })} /></Field>
  return (
    <Page title={t('Fokus')}>
      <section className="mx-auto max-w-md pb-8 text-center">
        <div className={cx('flex justify-center transition', running && 'opacity-40 hover:opacity-100 focus-within:opacity-100')}><Tabs<Phase> label={t('Typ av pass')} value={s.phase} onChange={(p) => { if (begun && s.phase === 'work') finishEarly(); choosePhase(p) }} options={[{ id: 'work', label: t('Fokus') }, { id: 'short', label: t('Kort paus') }, { id: 'long', label: t('Lång paus') }]} /></div>
        <Dial />
        {running ? <p className="mb-6 min-h-9 text-[15px]">{task?.title ?? t('Ingen uppgift vald')}</p> : (
          <div className="mx-auto mb-6 max-w-xs"><Select label={t('Uppgift att fokusera på')} value={s.taskId ?? ''} options={[['', t('Välj en uppgift (valfritt)')], ...d.tasks.filter((x) => isOpen(x) || x.id === s.taskId).map((x) => [x.id, x.title] as const)]} onChange={(v) => chooseTask(v || null)} /></div>
        )}
        <div className="flex justify-center gap-2">
          <Button kind="primary" icon={running ? Pause : Play} className="!h-10 min-w-32" onClick={running ? pause : start}>{running ? t('Pausa') : begun ? t('Fortsätt') : t('Starta')}</Button>
          {begun && <><Button icon={SkipForward} className="!h-10" onClick={finishEarly}>{t('Avsluta')}</Button><Button kind="ghost" icon={RotateCcw} className="!h-10" onClick={reset}>{t('Börja om')}</Button></>}
        </div>
        {begun && s.phase === 'work' && <p className="mt-3 text-[13px] text-faint">{t('Avsluta sparar tiden du har jobbat. Börja om sparar inget.')}</p>}
      </section>
      {!running && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card title={t('Fokustid')}>
            <dl className="mb-5 grid grid-cols-3 gap-3">{[[t('Idag'), focusOn(d, now)], [t('7 dagar'), totals(week).focus], [t('Totalt'), d.sessions.reduce((a, x) => a + x.minutes, 0)]].map(([k, v]) => <div key={k}><dt className="text-[13px] text-mute">{k}</dt><dd className="text-lg font-semibold tracking-tight">{duration(v as number)}</dd></div>)}</dl>
            <div className="flex h-32 gap-2">{week.map((b) => <div key={b.from} title={`${relative(b.from)}: ${duration(b.focus)}`} className="flex flex-1 flex-col items-center justify-end gap-1"><span className="text-[13px] text-mute tabular-nums">{b.focus || ''}</span><span className="w-full max-w-9 rounded-t-[4px] bg-accent" style={{ height: `${(b.focus / max) * 76}px`, minHeight: 2 }} /><span className="text-[13px] text-faint">{weekdayShort(b.from)}</span></div>)}</div>
            <h3 className="mt-6 mb-3 font-medium">{t('Passens längd i minuter')}</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{num('work', t('Fokus'), 180)}{num('short', t('Kort paus'), 60)}{num('long', t('Lång paus'), 90)}{num('rounds', t('Antal pass'), 12)}</div>
          </Card>
          <Card title={t('Senaste passen')} pad={false}>
            {!log.length && <Empty icon={Timer} title={t('Inga pass ännu')} text={t('När ett pass tar slut sparas det här av sig självt.')} />}
            {log.map((x) => <div key={x.id} className="flex min-h-10 items-center gap-3 border-b border-line px-4 last:border-0"><span className="min-w-0 flex-1 truncate">{d.tasks.find((k) => k.id === x.taskId)?.title ?? t('Utan uppgift')}</span><span className="text-[13px] text-faint">{relative(dayOf(x.createdAt))} {clock(x.createdAt)}</span><span className="w-20 text-right whitespace-nowrap text-mute">{duration(x.minutes)}</span></div>)}
          </Card>
        </div>
      )}
    </Page>
  )
}
