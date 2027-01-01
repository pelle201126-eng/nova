import { Check, Pencil, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { isOpen, TaskRow } from '../components/tasks'
import { Button, Card, Checklist, Page, Progress, Ring } from '../components/ui'
import { diffDays, today } from '../lib/dates'
import { t } from '../lib/i18n'
import { goalCategoryLabel, goalStatusLabel } from '../lib/labels'
import { goalProgress, goalProjects, projectProgress } from '../lib/progress'
import { patch, useData } from '../store/data'
import { openDialog } from '../store/ui'
import { Back, dateOrDash, Facts } from './ProjectDetail'

export default function GoalDetail() {
  const { id } = useParams(), d = useData(), g = d.goals.find((x) => x.id === id)
  if (!g) return <Page title={<><Back to="/goals">{t('Mål')}</Back>{t('Målet finns inte')}</>}><p className="text-mute">{t('Det kan ha raderats.')}</p></Page>
  const v = goalProgress(g, d), now = today(), projects = goalProjects(g, d.projects)
  const tasks = d.tasks.filter((x) => x.goalId === g.id), notes = d.notes.filter((n) => n.goalId === g.id)
  const span = g.start && g.end ? diffDays(g.end, g.start) : 0
  const time = span > 0 ? Math.max(0, Math.min(100, Math.round((diffDays(now, g.start!) / span) * 100))) : null
  const left = g.end ? diffDays(g.end, now) : null
  return (
    <Page title={<><Back to="/goals">{t('Mål')}</Back>{g.title}</>} sub={g.description}
      actions={<><Button icon={Check} onClick={() => patch('goals', g.id, { status: g.status === 'done' ? 'active' : 'done' })}>{g.status === 'done' ? t('Återöppna') : t('Markera som uppnått')}</Button><Button icon={Pencil} onClick={() => openDialog({ type: 'goal', id: g.id })}>{t('Redigera')}</Button></>}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <Ring value={v} size={132}><span className="text-2xl font-semibold tracking-tight">{v} %</span></Ring>
              <div className="w-full min-w-0 flex-1 space-y-4">
                {g.measure === 'value' ? (
                  <label className="block"><span className="mb-1 block text-mute">{t('Uppdatera nuvarande värde')}</span>
                    <span className="flex items-center gap-3"><input type="number" step="any" className="field !w-32" value={g.current} onChange={(e) => patch('goals', g.id, { current: +e.target.value })} /><span className="text-mute">{t('av {x}', { x: `${g.target} ${g.unit}` })}</span></span>
                  </label>
                ) : <p className="text-mute">{g.measure === 'projects' ? t('Framsteget är snittet av de kopplade projekten och uppdateras när uppgifter blir klara.') : t('Framsteget räknas på hur många delmål som är klara.')}</p>}
                {time !== null && (
                  <div>
                    <p className="mb-1.5 flex justify-between"><span className="text-mute">{t('Tid som har gått')}</span><span className="tabular-nums">{time} %</span></p>
                    <div className="h-1.5 rounded-full bg-hover"><div className="h-full rounded-full bg-faint" style={{ width: `${time}%` }} /></div>
                    {g.status === 'active' && <p className="mt-2 text-mute">{v >= 100 ? t('Du är framme.') : v >= time ? t('Du ligger i fas med tidsplanen.') : t('Du ligger {n} procentenheter efter tidsplanen.', { n: time - v })}</p>}
                  </div>
                )}
              </div>
            </div>
          </Card>
          <Card title={t('Delmål')}><Checklist items={g.milestones} onChange={(milestones) => patch('goals', g.id, { milestones })} placeholder={t('Lägg till delmål')} /></Card>
          <Card title={t('Kopplade projekt')} pad={false} action={<Button kind="ghost" icon={Plus} className="-mr-2" onClick={() => openDialog({ type: 'project', preset: { goalIds: [g.id] } })}>{t('Nytt')}</Button>}>
            {!projects.length && <p className="p-4 text-mute">{t('Inga projekt är kopplade. Välj målet när du skapar eller redigerar ett projekt.')}</p>}
            {projects.map((p) => {
              const pv = projectProgress(p, d.tasks)
              return <Link key={p.id} to={'/projects/' + p.id} className="block border-b border-line px-4 py-3 last:border-0 hover:bg-raised"><span className="flex justify-between gap-3"><span className="truncate">{p.name}</span><span className="text-mute tabular-nums">{pv} %</span></span><Progress value={pv} label={p.name} className="mt-2" />{g.measure === 'projects' && <span className="mt-1.5 block text-[13px] text-faint">{t('Bidrar med {a} av {b} procentenheter', { a: Math.round(pv / projects.length), b: Math.round(100 / projects.length) })}</span>}</Link>
            })}
          </Card>
          <Card title={t('Uppgifter')} pad={false} action={<Button kind="ghost" icon={Plus} className="-mr-2" onClick={() => openDialog({ type: 'task', preset: { goalId: g.id } })}>{t('Ny')}</Button>}>
            {tasks.length ? [...tasks].sort((a, b) => +isOpen(b) - +isOpen(a)).map((x) => <TaskRow key={x.id} x={x} />) : <p className="p-4 text-mute">{t('Inga uppgifter är kopplade direkt till målet.')}</p>}
          </Card>
        </div>
        <div className="space-y-4">
          <Card><Facts rows={[[t('Status'), goalStatusLabel(g.status)], [t('Kategori'), goalCategoryLabel(g.category)], [t('Tidshorisont'), g.horizon === 'short' ? t('Kortsiktigt') : t('Långsiktigt')], [t('Startdatum'), dateOrDash(g.start)], [t('Slutdatum'), dateOrDash(g.end)], ...(left !== null && left >= 0 ? [[t('Dagar kvar'), left] as [string, number]] : [])]} /></Card>
          <Card title={t('Anteckningar')} pad={false}>{notes.length ? notes.map((n) => <Link key={n.id} to={'/notes/' + n.id} className="block truncate border-b border-line px-4 py-2.5 last:border-0 hover:bg-raised">{n.title || t('Utan titel')}</Link>) : <p className="p-4 text-mute">{t('Inga anteckningar.')}</p>}</Card>
        </div>
      </div>
    </Page>
  )
}
