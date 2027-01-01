import { CircleCheck, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { rank } from '../components/palette'
import { byDue, byPrio, isOpen, TaskBoard, TaskRow } from '../components/tasks'
import { Button, Card, cx, Empty, Page, Select, Tabs } from '../components/ui'
import { addDays, today } from '../lib/dates'
import { newTask } from '../lib/factory'
import { t } from '../lib/i18n'
import { PRIORITIES, priorityLabel, STATUSES, statusLabel } from '../lib/labels'
import type { Task } from '../lib/types'
import { put, useData } from '../store/data'
import { openDialog } from '../store/ui'

type View = 'my' | 'today' | 'upcoming' | 'all' | 'completed' | 'kanban'
const views: View[] = ['my', 'today', 'upcoming', 'all', 'completed', 'kanban']
const names: Record<View, () => string> = { my: () => t('Mina'), today: () => t('Idag'), upcoming: () => t('Kommande'), all: () => t('Alla'), completed: () => t('Slutförda'), kanban: () => t('Tavla') }

export default function Tasks() {
  const params = useParams(), go = useNavigate(), [search, setSearch] = useSearchParams()
  const view = views.includes(params.view as View) ? (params.view as View) : 'my'
  const { tasks, projects } = useData(), now = today()
  const [q, setQ] = useState(''), [filters, setFilters] = useState(false), [quick, setQuick] = useState('')
  const [prio, setPrio] = useState(''), [project, setProject] = useState(''), [status, setStatusF] = useState(''), [category, setCategory] = useState('')
  const [sort, setSort] = useState<'due' | 'priority' | 'created' | 'title'>('due')

  const linked = search.get('task')
  useEffect(() => { if (linked) { openDialog({ type: 'task', id: linked }); setSearch({}, { replace: true }) } }, [linked, setSearch])

  const match = (x: Task) => (!q || rank(q, x.title, `${x.description} ${x.category} ${x.notes}`) > 0) && (!prio || x.priority === prio) && (!status || x.status === status) && (!category || x.category === category) && (!project || (project === '-' ? !x.projectId : x.projectId === project))
  const sorters = { due: byDue, priority: (a: Task, b: Task) => byPrio(a, b) || byDue(a, b), created: (a: Task, b: Task) => b.createdAt - a.createdAt, title: (a: Task, b: Task) => a.title.localeCompare(b.title, 'sv') }
  const found = tasks.filter(match).sort(sorters[sort])
  const open = found.filter(isOpen)
  const late = (x: Task) => !!x.due && x.due < now, due = (x: Task) => x.due === now || (x.start === now && !late(x)), later = (x: Task) => !late(x) && !due(x) && !!x.due && x.due > now

  const sections: [string, Task[]][] =
    view === 'my' ? [[t('Försenade'), open.filter(late)], [t('Idag'), open.filter(due)], [t('Kommande'), open.filter(later)], [t('Utan datum'), open.filter((x) => !x.due && !due(x))]]
    : view === 'today' ? [[t('Försenade'), open.filter(late)], [t('Idag'), open.filter(due)]]
    : view === 'upcoming' ? [[t('Närmaste 7 dagarna'), open.filter((x) => later(x) && x.due! <= addDays(now, 7))], [t('Senare'), open.filter((x) => later(x) && x.due! > addDays(now, 7))]]
    : view === 'completed' ? [[t('Slutförda'), found.filter((x) => x.status === 'done').sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))]]
    : [[t('Alla'), found]]
  const shown = sections.filter(([, l]) => l.length)
  const active = [prio, project, status, category].filter(Boolean).length
  const openAll = tasks.filter(isOpen)
  const add = () => { if (quick.trim()) { put('tasks', newTask({ title: quick.trim(), due: view === 'today' ? now : view === 'upcoming' ? addDays(now, 1) : null, projectId: project && project !== '-' ? project : null })); setQuick('') } }
  const categories = [...new Set(tasks.map((x) => x.category).filter(Boolean))].sort()

  return (
    <Page wide={view === 'kanban'} title={t('Mina uppgifter')} actions={<Button kind="primary" icon={Plus} onClick={() => openDialog({ type: 'task', preset: view === 'today' ? { due: now } : undefined })}>{t('Ny uppgift')}</Button>}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs label={t('Vy')} value={view} onChange={(v) => go('/tasks/' + v)} options={views.map((id) => ({ id, label: names[id](), count: id === 'my' ? openAll.length : id === 'today' ? openAll.filter((x) => late(x) || due(x)).length : undefined }))} />
        <div className="flex flex-1 gap-2 sm:flex-none">
          <label className="relative flex-1"><Search size={15} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-faint" /><input data-search aria-label={t('Sök uppgifter')} placeholder={t('Sök uppgifter')} className="field !pl-8 sm:!w-48" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <Button icon={SlidersHorizontal} aria-expanded={filters} className="!h-9 pointer-coarse:!h-[42px]" onClick={() => setFilters(!filters)}>{active ? t('Filter ({n})', { n: active }) : t('Filter')}</Button>
        </div>
      </div>
      {filters && (
        <div className="rise mb-3 grid grid-cols-2 gap-2 lg:grid-cols-5">
          <Select label={t('Prioritet')} value={prio} onChange={setPrio} options={[['', t('Alla prioriteter')], ...PRIORITIES.map((p) => [p as string, priorityLabel(p)] as const)]} />
          <Select label={t('Status')} value={status} onChange={setStatusF} options={[['', t('Alla statusar')], ...STATUSES.map((p) => [p as string, statusLabel(p)] as const)]} />
          <Select label={t('Projekt')} value={project} onChange={setProject} options={[['', t('Alla projekt')], ['-', t('Inget projekt')], ...projects.map((p) => [p.id, p.name] as const)]} />
          <Select label={t('Kategori')} value={category} onChange={setCategory} options={[['', t('Alla kategorier')], ...categories.map((c) => [c, c] as const)]} />
          <Select label={t('Sortera')} value={sort} onChange={setSort} options={[['due', t('Sortera på deadline')], ['priority', t('Sortera på prioritet')], ['created', t('Senast skapade först')], ['title', t('Sortera på titel')]]} />
        </div>
      )}
      {view === 'kanban' ? <TaskBoard tasks={found} /> : (
        <>
          {view !== 'completed' && (
            <div className="card mb-4 flex h-11 items-center gap-3 px-4 focus-within:border-accent">
              <Plus size={16} className="text-faint" /><input aria-label={t('Snabblägg till uppgift')} placeholder={view === 'today' ? t('Lägg till för idag och tryck Enter') : t('Lägg till en uppgift och tryck Enter')} className="plain" value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
            </div>
          )}
          {!shown.length && <Card pad={false}><Empty icon={CircleCheck} title={q || active ? t('Inga träffar') : view === 'completed' ? t('Inget slutfört ännu') : t('Inget att göra här')} text={q || active ? t('Prova ett annat sökord eller färre filter.') : undefined} /></Card>}
          <div className="space-y-5">
            {shown.map(([title, list]) => (
              <section key={title}>
                <h2 className={cx('mb-2 flex gap-2 px-1 font-medium', title === t('Försenade') && 'text-danger')}>{title}<span className="font-normal text-faint tabular-nums">{list.length}</span></h2>
                <Card pad={false}>{list.map((x) => <TaskRow key={x.id} x={x} />)}</Card>
              </section>
            ))}
          </div>
        </>
      )}
    </Page>
  )
}
