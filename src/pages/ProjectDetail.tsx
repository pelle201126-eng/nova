import { Archive, ArchiveRestore, ChevronLeft, NotebookPen, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { byDue, isOpen, TaskBoard, TaskRow } from '../components/tasks'
import { Button, Card, Empty, Page, Progress, Ring, Tabs } from '../components/ui'
import { dayOf, diffDays, duration, formatDate, today } from '../lib/dates'
import { newNote } from '../lib/factory'
import { t } from '../lib/i18n'
import { priorityLabel, projectStatusLabel } from '../lib/labels'
import { goalProgress, projectProgress } from '../lib/progress'
import { patch, put, useData } from '../store/data'
import { openDialog, toast } from '../store/ui'

export const Back = ({ to, children }: { to: string; children: string }) => <Link to={to} className="mb-1 flex items-center gap-1 text-sm font-normal tracking-normal text-mute hover:text-ink"><ChevronLeft size={15} />{children}</Link>
export const Facts = ({ rows }: { rows: [string, React.ReactNode][] }) => <dl className="space-y-2.5">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-mute">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl>
export const dateOrDash = (d: string | null) => (d ? formatDate(d) : t('Inte satt'))

export default function ProjectDetail() {
  const { id } = useParams(), go = useNavigate(), d = useData(), [view, setView] = useState<'list' | 'board'>('list')
  const p = d.projects.find((x) => x.id === id)
  if (!p) return <Page title={<><Back to="/projects">{t('Projekt')}</Back>{t('Projektet finns inte')}</>}><p className="text-mute">{t('Det kan ha raderats.')}</p></Page>
  const tasks = d.tasks.filter((x) => x.projectId === p.id).sort((a, b) => +isOpen(b) - +isOpen(a) || byDue(a, b))
  const ids = new Set(tasks.map((x) => x.id)), value = projectProgress(p, d.tasks), now = today()
  const open = tasks.filter(isOpen), done = tasks.filter((x) => x.status === 'done')
  const left = p.due ? diffDays(p.due, now) : null
  const goals = d.goals.filter((g) => p.goalIds.includes(g.id)), notes = d.notes.filter((n) => n.projectId === p.id)
  const focus = d.sessions.reduce((s, x) => s + (x.taskId && ids.has(x.taskId) ? x.minutes : 0), 0)
  return (
    <Page wide={view === 'board'} title={<><Back to="/projects">{t('Projekt')}</Back>{p.name}</>} sub={p.description}
      actions={<>
        <Button icon={p.archived ? ArchiveRestore : Archive} onClick={() => { patch('projects', p.id, { archived: !p.archived }); toast(p.archived ? t('Projektet är tillbaka') : t('Projektet är arkiverat')) }}>{p.archived ? t('Ta tillbaka') : t('Arkivera')}</Button>
        <Button icon={Pencil} onClick={() => openDialog({ type: 'project', id: p.id })}>{t('Redigera')}</Button>
        <Button kind="primary" icon={Plus} onClick={() => openDialog({ type: 'task', preset: { projectId: p.id, goalId: p.goalIds[0] ?? null } })}>{t('Ny uppgift')}</Button>
      </>}>
      {p.archived && <p className="mb-4 text-warn">{t('Projektet är arkiverat. Historiken finns kvar.')}</p>}
      <div className={view === 'board' ? 'space-y-4' : 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]'}>
        <div className="min-w-0">
          <div className="mb-3 flex"><Tabs label={t('Vy')} value={view} onChange={setView} options={[{ id: 'list', label: t('Lista'), count: tasks.length }, { id: 'board', label: t('Tavla') }]} /></div>
          {view === 'board' ? <TaskBoard tasks={tasks} /> : <Card pad={false}>{tasks.length ? tasks.map((x) => <TaskRow key={x.id} x={x} />) : <Empty icon={Plus} title={t('Inga uppgifter ännu')} text={t('När du lägger till uppgifter räknas framsteget ut automatiskt.')} />}</Card>}
        </div>
        <div className={view === 'board' ? 'grid gap-4 md:grid-cols-3' : 'space-y-4'}>
          <Card>
            <div className="mb-5 flex items-center gap-5"><Ring value={value} size={92}><span className="text-lg font-semibold">{value} %</span></Ring><div><p className="font-medium">{t('{a} av {b} klara', { a: done.length, b: open.length + done.length })}</p><p className="text-mute">{left === null ? t('Ingen deadline') : left < 0 ? t('{n} dagar försenat', { n: -left }) : left === 1 ? t('1 dag kvar') : t('{n} dagar kvar', { n: left })}</p></div></div>
            <Facts rows={[[t('Status'), projectStatusLabel(p.status)], [t('Prioritet'), priorityLabel(p.priority)], [t('Startdatum'), dateOrDash(p.start)], [t('Deadline'), dateOrDash(p.due)], [t('Försenade uppgifter'), open.filter((x) => x.due && x.due < now).length], [t('Klara på 7 dagar'), done.filter((x) => x.completedAt && diffDays(now, dayOf(x.completedAt)) < 7).length], [t('Uppskattad tid kvar'), duration(open.reduce((s, x) => s + (x.estimate ?? 0), 0))], [t('Fokustid'), duration(focus)]]} />
          </Card>
          <Card title={t('Kopplade mål')} pad={false}>
            {!goals.length && <p className="p-4 text-mute">{t('Inget mål är kopplat.')}</p>}
            {goals.map((g) => <Link key={g.id} to={'/goals/' + g.id} className="block border-b border-line px-4 py-3 last:border-0 hover:bg-raised"><span className="flex justify-between gap-3"><span className="truncate">{g.title}</span><span className="text-mute tabular-nums">{goalProgress(g, d)} %</span></span><Progress value={goalProgress(g, d)} label={g.title} className="mt-2" /></Link>)}
          </Card>
          <Card title={t('Anteckningar')} pad={false} action={<Button kind="ghost" icon={NotebookPen} className="-mr-2" onClick={() => { const n = newNote({ projectId: p.id }); put('notes', n); go('/notes/' + n.id) }}>{t('Ny')}</Button>}>
            {p.notes && <p className="border-b border-line p-4 whitespace-pre-wrap last:border-0">{p.notes}</p>}
            {notes.map((n) => <Link key={n.id} to={'/notes/' + n.id} className="block truncate border-b border-line px-4 py-2.5 last:border-0 hover:bg-raised">{n.title || t('Utan titel')}</Link>)}
            {!p.notes && !notes.length && <p className="p-4 text-mute">{t('Inga anteckningar.')}</p>}
          </Card>
        </div>
      </div>
    </Page>
  )
}
