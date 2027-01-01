import { CalendarClock, Folder, ListChecks } from 'lucide-react'
import { useState } from 'react'
import { relative, today } from '../lib/dates'
import { t } from '../lib/i18n'
import { PRIORITIES, priorityLabel, STATUSES, statusLabel } from '../lib/labels'
import type { Status, Task } from '../lib/types'
import { patch, setStatus, useData } from '../store/data'
import { openDialog } from '../store/ui'
import { cx, PriorityMark, StatusMark } from './ui'

export const isOpen = (x: Task) => x.status === 'todo' || x.status === 'progress'
const order = { urgent: 0, high: 1, medium: 2, low: 3 }
export const byPrio = (a: Task, b: Task) => order[a.priority] - order[b.priority]
export const byDue = (a: Task, b: Task) => (a.due ?? '9').localeCompare(b.due ?? '9') || byPrio(a, b)

export const DueText = ({ x }: { x: Task }) => x.due ? <span className={cx('whitespace-nowrap', isOpen(x) && x.due < today() ? 'text-danger' : 'text-mute')}>{relative(x.due)}</span> : null

/** Rad med snabbredigering: status, prioritet och datum ändras direkt, titeln öppnar hela uppgiften. */
export function TaskRow({ x, compact }: { x: Task; compact?: boolean }) {
  const project = useData((s) => s.projects.find((p) => p.id === x.projectId))
  const subs = x.subtasks.filter((s) => s.done).length
  return (
    <div className="group flex min-h-11 items-center gap-3 border-b border-line px-4 transition last:border-0 hover:bg-raised">
      <button type="button" aria-label={x.status === 'done' ? t('Markera som ej klar: {x}', { x: x.title }) : t('Markera som klar: {x}', { x: x.title })} onClick={() => setStatus(x.id, x.status === 'done' ? 'todo' : 'done')} className="-m-2 shrink-0 p-2"><StatusMark s={x.status} /></button>
      <button type="button" onClick={() => openDialog({ type: 'task', id: x.id })} className="min-w-0 flex-1 py-2 text-left">
        <span className={cx('block truncate', !isOpen(x) && 'text-faint line-through')}>{x.title}</span>
        {!compact && (project || subs > 0 || x.subtasks.length > 0 || x.category) && (
          <span className="flex items-center gap-3 text-[13px] text-faint">
            {project && <span className="flex min-w-0 items-center gap-1"><Folder size={12} className="shrink-0" /><span className="truncate">{project.name}</span></span>}
            {x.subtasks.length > 0 && <span className="flex items-center gap-1"><ListChecks size={12} />{subs}/{x.subtasks.length}</span>}
            {x.category && <span className="truncate max-sm:hidden">{x.category}</span>}
          </span>
        )}
      </button>
      {!compact && (
        <label title={t('Ändra status')} className="relative hidden rounded-md px-1.5 py-1 text-[13px] text-mute opacity-0 transition group-hover:opacity-100 focus-within:opacity-100 hover:bg-hover lg:block">
          {statusLabel(x.status)}
          <select aria-label={t('Ändra status')} className="absolute inset-0 w-full opacity-0" value={x.status} onChange={(e) => setStatus(x.id, e.target.value as Status)}>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
        </label>
      )}
      <label title={t('Ändra datum')} className="relative flex min-w-6 items-center justify-end rounded-md px-1 py-1 text-[13px] hover:bg-hover">
        {x.due ? <DueText x={x} /> : <CalendarClock size={15} className="text-faint opacity-0 transition group-hover:opacity-100 pointer-coarse:opacity-100" />}
        <input type="date" aria-label={t('Ändra datum')} className="absolute inset-0 w-full cursor-pointer opacity-0" value={x.due ?? ''} onClick={(e) => { try { e.currentTarget.showPicker() } catch { /* webbläsaren öppnar själv */ } }} onChange={(e) => patch('tasks', x.id, { due: e.target.value || null })} />
      </label>
      <label title={priorityLabel(x.priority)} className="relative rounded-md p-1.5 hover:bg-hover">
        <PriorityMark p={x.priority} />
        <select aria-label={t('Ändra prioritet')} className="absolute inset-0 w-full opacity-0" value={x.priority} onChange={(e) => patch('tasks', x.id, { priority: e.target.value as Task['priority'] })}>{PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel(p)}</option>)}</select>
      </label>
    </div>
  )
}

/** Generell tavla. Korten dras med mus. På pekskärm och med tangentbord ändras kolumnen i kortets egen meny. */
export function Board<T extends { id: string }, C extends string>({ columns, items, columnOf, onMove, render, label }: { columns: { id: C; label: string }[]; items: T[]; columnOf: (x: T) => C; onMove: (id: string, to: C) => void; render: (x: T) => React.ReactNode; label: string }) {
  const [over, setOver] = useState<C | null>(null)
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">
      {columns.map((c) => {
        const own = items.filter((x) => columnOf(x) === c.id)
        return (
          <section
            key={c.id} aria-label={c.label}
            onDragOver={(e) => { e.preventDefault(); setOver(c.id) }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null) }}
            onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); if (items.some((x) => x.id === id)) onMove(id, c.id) }}
            className={cx('w-[270px] shrink-0 snap-start rounded-xl border p-2 transition md:w-auto md:min-w-[210px] md:flex-1', over === c.id ? 'border-accent bg-raised' : 'border-line bg-side')}
          >
            <h3 className="flex items-center justify-between px-2 pt-1 pb-2.5 font-medium">{c.label}<span className="font-normal text-faint tabular-nums">{own.length}</span></h3>
            <div className="min-h-20 space-y-2">
              {own.map((x) => (
                <div key={x.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', x.id); e.dataTransfer.effectAllowed = 'move' }} className="group relative cursor-grab rounded-lg border border-line bg-panel transition hover:border-strong active:cursor-grabbing">
                  {render(x)}
                  <select aria-label={label} title={label} className="absolute right-2 bottom-2 h-6 max-w-28 rounded-md border border-line bg-raised px-1 text-[13px] text-mute opacity-0 group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100" value={c.id} onChange={(e) => onMove(x.id, e.target.value as C)}>{columns.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select>
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function TaskBoard({ tasks }: { tasks: Task[] }) {
  const projects = useData((s) => s.projects)
  return (
    <Board
      label={t('Ändra status')} columns={STATUSES.map((id) => ({ id, label: statusLabel(id) }))} items={tasks} columnOf={(x) => x.status} onMove={setStatus}
      render={(x) => (
        <button type="button" onClick={() => openDialog({ type: 'task', id: x.id })} className="block w-full p-3 text-left">
          <span className={cx('block', !isOpen(x) && 'text-faint')}>{x.title}</span>
          <span className="mt-0.5 block min-h-5 truncate text-[13px] text-faint">{projects.find((p) => p.id === x.projectId)?.name}</span>
          <span className="mt-1.5 flex h-5 items-center gap-2.5 text-[13px]"><PriorityMark p={x.priority} /><DueText x={x} /></span>
        </button>
      )}
    />
  )
}
