import { Archive, Folder, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Board } from '../components/tasks'
import { Button, Card, Empty, Page, PriorityMark, Progress, Tabs } from '../components/ui'
import { relative, today } from '../lib/dates'
import { t } from '../lib/i18n'
import { PROJECT_STATUSES, projectStatusLabel } from '../lib/labels'
import { projectProgress } from '../lib/progress'
import type { Project } from '../lib/types'
import { patch, useData } from '../store/data'
import { openDialog } from '../store/ui'

export default function Projects() {
  const d = useData(), go = useNavigate()
  const [view, setView] = useState<'cards' | 'list' | 'board' | 'archive'>('cards')
  const live = d.projects.filter((p) => !p.archived), archived = d.projects.filter((p) => p.archived)
  const list = (view === 'archive' ? archived : live).sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'))
  const count = (p: Project) => { const own = d.tasks.filter((x) => x.projectId === p.id && x.status !== 'cancelled'); return t('{a} av {b} klara', { a: own.filter((x) => x.status === 'done').length, b: own.length }) }
  const due = (p: Project) => p.due && <span className={p.due < today() && p.status !== 'done' ? 'text-danger' : ''}>{relative(p.due)}</span>
  return (
    <Page wide={view === 'board'} title={t('Projekt')} sub={live.length === 1 ? t('1 projekt') : t('{n} projekt', { n: live.length })} actions={<Button kind="primary" icon={Plus} onClick={() => openDialog({ type: 'project' })}>{t('Nytt projekt')}</Button>}>
      <div className="mb-4 flex"><Tabs label={t('Vy')} value={view} onChange={setView} options={[{ id: 'cards', label: t('Översikt') }, { id: 'list', label: t('Lista') }, { id: 'board', label: t('Tavla') }, { id: 'archive', label: t('Arkiv'), count: archived.length }]} /></div>
      {!list.length && <Card pad={false}>{view === 'archive' ? <Empty icon={Archive} title={t('Arkivet är tomt')} text={t('Arkiverade projekt behåller sina uppgifter och sin historik.')} /> : <Empty icon={Folder} title={t('Inga projekt ännu')} text={t('Samla uppgifter som hör ihop och följ hur långt du har kommit.')} action={<Button kind="primary" icon={Plus} onClick={() => openDialog({ type: 'project' })}>{t('Nytt projekt')}</Button>} />}</Card>}
      {view === 'cards' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const v = projectProgress(p, d.tasks)
            return (
              <Link key={p.id} to={p.id} className="card flex flex-col p-4 transition hover:border-strong">
                <span className="flex items-center justify-between text-[13px] text-mute">{projectStatusLabel(p.status)}<PriorityMark p={p.priority} /></span>
                <span className="mt-2 text-[15px] font-medium">{p.name}</span>
                <span className="mt-0.5 line-clamp-2 min-h-10 text-mute">{p.description}</span>
                <span className="mt-4 flex items-baseline justify-between"><span className="text-[13px] text-mute">{count(p)}</span><span className="tabular-nums">{v} %</span></span>
                <Progress value={v} label={p.name} className="mt-1.5" />
                <span className="mt-3 min-h-5 text-[13px] text-faint">{due(p)}</span>
              </Link>
            )
          })}
        </div>
      )}
      {(view === 'list' || view === 'archive') && list.length > 0 && (
        <Card pad={false}>
          {list.map((p) => {
            const v = projectProgress(p, d.tasks)
            return (
              <Link key={p.id} to={p.id} className="flex min-h-13 items-center gap-4 border-b border-line px-4 last:border-0 hover:bg-raised">
                <PriorityMark p={p.priority} /><span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="w-20 text-[13px] text-mute max-md:hidden">{projectStatusLabel(p.status)}</span><span className="w-28 text-[13px] text-mute max-md:hidden">{count(p)}</span>
                <span className="w-24 text-right text-[13px] text-mute">{due(p)}</span><Progress value={v} label={p.name} className="!w-28 max-sm:hidden" /><span className="w-10 text-right tabular-nums">{v} %</span>
              </Link>
            )
          })}
        </Card>
      )}
      {view === 'board' && list.length > 0 && (
        <Board label={t('Ändra status')} columns={PROJECT_STATUSES.map((id) => ({ id, label: projectStatusLabel(id) }))} items={list} columnOf={(p) => p.status} onMove={(id, status) => patch('projects', id, { status })}
          render={(p) => { const v = projectProgress(p, d.tasks); return <button type="button" onClick={() => go(p.id)} className="block w-full p-3 text-left"><span className="block font-medium">{p.name}</span><span className="mt-2 flex items-center gap-3"><Progress value={v} label={p.name} /><span className="text-[13px] text-mute tabular-nums">{v} %</span></span><span className="mt-2 block h-5 text-[13px] text-faint">{due(p)}</span></button> }} />
      )}
    </Page>
  )
}
