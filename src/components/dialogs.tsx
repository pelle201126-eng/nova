import { useMemo, useState } from 'react'
import { toClock, toMin } from '../lib/calendar'
import { newEvent, newGoal, newHabit, newProject, newTask } from '../lib/factory'
import { t } from '../lib/i18n'
import { COLORS, colorLabel, GOAL_CATEGORIES, GOAL_STATUSES, goalCategoryLabel, goalStatusLabel, PRIORITIES, priorityLabel, PROJECT_STATUSES, projectStatusLabel, STATUSES, statusLabel, weekdays } from '../lib/labels'
import type { CalEvent, Goal, GoalMeasure, Habit, Project, TableName, Tables, Task } from '../lib/types'
import { put, remove, useData, withStatus } from '../store/data'
import { closeDialog, useUI, type Dialog } from '../store/ui'
import { Checklist, cx, Field, FormPanel, Select, Toggle } from './ui'

/** Utkast: inget i appen ändras förrän man sparar. */
function useDraft<K extends TableName>(table: K, id: string | undefined, fresh: () => Tables[K]) {
  const saved = useMemo(() => (useData.getState()[table] as Tables[K][]).find((r) => r.id === id), []) // eslint-disable-line
  const [start] = useState<Tables[K]>(() => saved ?? fresh())
  const [d, setD] = useState(start)
  return {
    d, isNew: !saved,
    set: (change: Partial<Tables[K]>) => setD((x) => ({ ...x, ...change })),
    dirty: JSON.stringify(d) !== JSON.stringify(start),
    save: (row: Tables[K] = d) => { put(table, row); closeDialog() },
    del: saved ? () => { closeDialog(); remove(table, saved.id) } : undefined,
  }
}

const opt = (v: string) => v || null
export function projectOptions(projects: Project[], current?: string | null) {
  return [['', t('Inget projekt')] as const, ...projects.filter((p) => !p.archived || p.id === current).map((p) => [p.id, p.name] as const)]
}
export const goalOptions = (goals: Goal[]) => [['', t('Inget mål')] as const, ...goals.map((g) => [g.id, g.title] as const)]
const DateInput = ({ value, onChange, min }: { value: string | null; onChange: (v: string | null) => void; min?: string | null }) => (
  <input type="date" className="field" value={value ?? ''} min={min ?? undefined} onChange={(e) => onChange(opt(e.target.value))} />
)
const pair = 'grid grid-cols-2 gap-3'

function TaskForm({ id, preset }: Extract<Dialog, { type: 'task' }>) {
  const { d, set, isNew, dirty, save, del } = useDraft('tasks', id, () => newTask(preset))
  const { projects, goals, tasks } = useData()
  const categories = [...new Set(tasks.map((x) => x.category).filter(Boolean))]
  const original = tasks.find((x) => x.id === d.id)
  const submit = () => save(withStatus({ ...d, title: d.title.trim(), completedAt: original?.completedAt ?? null, status: original?.status ?? 'todo' } as Task, d.status))
  return (
    <FormPanel title={isNew ? t('Ny uppgift') : t('Redigera uppgift')} dirty={dirty} canSave={!!d.title.trim()} onSave={submit} onClose={closeDialog} onDelete={del}>
      <Field label={t('Titel')}><input autoFocus className="field" value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder={t('Vad ska göras?')} /></Field>
      <Field label={t('Beskrivning')}><textarea rows={3} className="field" value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <div className={pair}>
        <Field label={t('Status')}><Select value={d.status} options={STATUSES.map((s) => [s, statusLabel(s)] as const)} onChange={(status) => set({ status })} /></Field>
        <Field label={t('Prioritet')}><Select value={d.priority} options={PRIORITIES.map((s) => [s, priorityLabel(s)] as const)} onChange={(priority) => set({ priority })} /></Field>
        <Field label={t('Startdatum')}><DateInput value={d.start} onChange={(start) => set({ start })} /></Field>
        <Field label={t('Deadline')}><DateInput value={d.due} min={d.start} onChange={(due) => set({ due })} /></Field>
        <Field label={t('Projekt')}><Select value={d.projectId ?? ''} options={projectOptions(projects, d.projectId)} onChange={(v) => set({ projectId: opt(v) })} /></Field>
        <Field label={t('Mål')}><Select value={d.goalId ?? ''} options={goalOptions(goals)} onChange={(v) => set({ goalId: opt(v) })} /></Field>
        <Field label={t('Kategori')}><input className="field" list="task-categories" value={d.category} onChange={(e) => set({ category: e.target.value })} /></Field>
        <Field label={t('Uppskattad tid (min)')}><input type="number" min={0} step={5} className="field" value={d.estimate ?? ''} onChange={(e) => set({ estimate: e.target.value ? Math.max(0, +e.target.value) : null })} /></Field>
      </div>
      <datalist id="task-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      <div><p className="mb-1 text-[13px] text-mute">{t('Deluppgifter')}</p><Checklist items={d.subtasks} onChange={(subtasks) => set({ subtasks })} placeholder={t('Lägg till deluppgift')} /></div>
      <Field label={t('Anteckningar')}><textarea rows={3} className="field" value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
    </FormPanel>
  )
}

function ProjectForm({ id, preset }: Extract<Dialog, { type: 'project' }>) {
  const { d, set, isNew, dirty, save, del } = useDraft('projects', id, () => newProject(preset))
  const goals = useData((s) => s.goals)
  return (
    <FormPanel title={isNew ? t('Nytt projekt') : t('Redigera projekt')} dirty={dirty} canSave={!!d.name.trim()} onSave={() => save({ ...d, name: d.name.trim() })} onClose={closeDialog} onDelete={del}>
      <Field label={t('Projektnamn')}><input autoFocus className="field" value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label={t('Beskrivning')}><textarea rows={3} className="field" value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <div className={pair}>
        <Field label={t('Status')}><Select value={d.status} options={PROJECT_STATUSES.map((s) => [s, projectStatusLabel(s)] as const)} onChange={(status) => set({ status })} /></Field>
        <Field label={t('Prioritet')}><Select value={d.priority} options={PRIORITIES.map((s) => [s, priorityLabel(s)] as const)} onChange={(priority) => set({ priority })} /></Field>
        <Field label={t('Startdatum')}><DateInput value={d.start} onChange={(start) => set({ start })} /></Field>
        <Field label={t('Deadline')}><DateInput value={d.due} min={d.start} onChange={(due) => set({ due })} /></Field>
      </div>
      <fieldset>
        <legend className="mb-1 text-[13px] text-mute">{t('Kopplade mål')}</legend>
        {goals.length === 0 && <p className="text-faint">{t('Du har inga mål ännu.')}</p>}
        {goals.map((g) => (
          <label key={g.id} className="flex items-center gap-2.5 py-1.5">
            <input type="checkbox" className="size-4 accent-(--accent)" checked={d.goalIds.includes(g.id)} onChange={(e) => set({ goalIds: e.target.checked ? [...d.goalIds, g.id] : d.goalIds.filter((x) => x !== g.id) })} />
            {g.title}
          </label>
        ))}
      </fieldset>
      <Field label={t('Anteckningar')}><textarea rows={4} className="field" value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
    </FormPanel>
  )
}

function GoalForm({ id, preset }: Extract<Dialog, { type: 'goal' }>) {
  const { d, set, isNew, dirty, save, del } = useDraft('goals', id, () => newGoal(preset))
  const categories = GOAL_CATEGORIES.includes(d.category) || !d.category ? GOAL_CATEGORIES : [...GOAL_CATEGORIES, d.category]
  return (
    <FormPanel title={isNew ? t('Nytt mål') : t('Redigera mål')} dirty={dirty} canSave={!!d.title.trim()} onSave={() => save({ ...d, title: d.title.trim() })} onClose={closeDialog} onDelete={del}>
      <Field label={t('Titel')}><input autoFocus className="field" value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder={t('Vad vill du uppnå?')} /></Field>
      <Field label={t('Beskrivning')}><textarea rows={3} className="field" value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <div className={pair}>
        <Field label={t('Kategori')}><Select value={d.category} options={categories.map((c) => [c, goalCategoryLabel(c)] as const)} onChange={(category) => set({ category })} /></Field>
        <Field label={t('Status')}><Select value={d.status} options={GOAL_STATUSES.map((s) => [s, goalStatusLabel(s)] as const)} onChange={(status) => set({ status })} /></Field>
        <Field label={t('Tidshorisont')}><Select value={d.horizon} options={[['short', t('Kortsiktigt')], ['long', t('Långsiktigt')]]} onChange={(horizon) => set({ horizon })} /></Field>
        <Field label={t('Mät framsteg med')}><Select<GoalMeasure> value={d.measure} options={[['value', t('Ett värde')], ['milestones', t('Delmål')], ['projects', t('Kopplade projekt')]]} onChange={(measure) => set({ measure })} /></Field>
        <Field label={t('Startdatum')}><DateInput value={d.start} onChange={(start) => set({ start })} /></Field>
        <Field label={t('Slutdatum')}><DateInput value={d.end} min={d.start} onChange={(end) => set({ end })} /></Field>
      </div>
      {d.measure === 'value' && (
        <div className="grid grid-cols-3 gap-3">
          <Field label={t('Nuvarande')}><input type="number" step="any" className="field" value={d.current} onChange={(e) => set({ current: +e.target.value })} /></Field>
          <Field label={t('Målvärde')}><input type="number" step="any" className="field" value={d.target} onChange={(e) => set({ target: +e.target.value })} /></Field>
          <Field label={t('Enhet')}><input className="field" value={d.unit} onChange={(e) => set({ unit: e.target.value })} placeholder="kr, km, %" /></Field>
        </div>
      )}
      <div><p className="mb-1 text-[13px] text-mute">{t('Delmål')}</p><Checklist items={d.milestones} onChange={(milestones) => set({ milestones })} placeholder={t('Lägg till delmål')} /></div>
    </FormPanel>
  )
}

function EventForm({ id, preset }: Extract<Dialog, { type: 'event' }>) {
  const { d, set, isNew, dirty, save, del } = useDraft('events', id, () => newEvent(preset))
  const tasks = useData((s) => s.tasks)
  const ok = !!d.title.trim() && !!d.date && (d.allDay || d.to > d.from)
  const moveStart = (from: string) => {
    if (!from) return
    const length = Math.max(15, toMin(d.to) - toMin(d.from))
    set({ from, to: toClock(Math.min(23 * 60 + 59, toMin(from) + length)) })
  }
  return (
    <FormPanel title={isNew ? t('Ny händelse') : t('Redigera händelse')} dirty={dirty} canSave={ok} onSave={() => save({ ...d, title: d.title.trim() } as CalEvent)} onClose={closeDialog} onDelete={del}>
      <Field label={t('Titel')}><input autoFocus className="field" value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field label={t('Datum')}><input type="date" className="field" value={d.date} onChange={(e) => set({ date: e.target.value })} /></Field>
      <div className="flex items-center justify-between"><span>{t('Heldag')}</span><Toggle label={t('Heldag')} on={d.allDay} onChange={(allDay) => set({ allDay })} /></div>
      {!d.allDay && (
        <div>
          <div className={pair}>
            <Field label={t('Starttid')}><input type="time" className="field" value={d.from} onChange={(e) => moveStart(e.target.value)} /></Field>
            <Field label={t('Sluttid')}><input type="time" className="field" value={d.to} onChange={(e) => e.target.value && set({ to: e.target.value })} /></Field>
          </div>
          {d.to <= d.from && <p role="alert" className="mt-1.5 text-warn">{t('Sluttiden måste vara efter starttiden.')}</p>}
        </div>
      )}
      <div>
        <p className="mb-1.5 text-[13px] text-mute">{t('Färg')}</p>
        <div className="flex gap-2">
          {COLORS.map((c) => <button key={c} type="button" aria-label={colorLabel(c)} title={colorLabel(c)} aria-pressed={d.color === c} onClick={() => set({ color: c })} className={cx('size-7 rounded-full border-4 border-panel outline-2', d.color === c ? 'outline-ink' : 'outline-transparent')} style={{ background: `var(--ev-${c})` }} />)}
        </div>
      </div>
      <Field label={t('Kopplad uppgift')}>
        <Select value={d.taskId ?? ''} options={[['', t('Ingen uppgift')], ...tasks.filter((x) => x.status === 'todo' || x.status === 'progress' || x.id === d.taskId).map((x) => [x.id, x.title] as const)]} onChange={(v) => set({ taskId: opt(v), title: d.title || tasks.find((x) => x.id === v)?.title || '' })} />
      </Field>
      <Field label={t('Beskrivning')}><textarea rows={3} className="field" value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
    </FormPanel>
  )
}

function HabitForm({ id, preset }: Extract<Dialog, { type: 'habit' }>) {
  const { d, set, isNew, dirty, save, del } = useDraft('habits', id, () => newHabit(preset))
  const s = d.schedule
  return (
    <FormPanel title={isNew ? t('Ny vana') : t('Redigera vana')} dirty={dirty} canSave={!!d.name.trim() && (s.type !== 'custom' || s.days.length > 0)} onSave={() => save({ ...d, name: d.name.trim() } as Habit)} onClose={closeDialog} onDelete={del}>
      <Field label={t('Namn')}><input autoFocus className="field" value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder={t('Till exempel läsa 20 minuter')} /></Field>
      <Field label={t('Beskrivning')}><textarea rows={2} className="field" value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <Field label={t('Schema')}>
        <Select value={s.type} options={[['daily', t('Varje dag')], ['weekly', t('Ett antal gånger i veckan')], ['custom', t('Vissa veckodagar')]]} onChange={(type) => set({ schedule: type === 'daily' ? { type } : type === 'weekly' ? { type, times: 3 } : { type, days: [0, 1, 2, 3, 4] } })} />
      </Field>
      {s.type === 'weekly' && <Field label={t('Gånger i veckan')}><input type="number" min={1} max={7} className="field" value={s.times} onChange={(e) => set({ schedule: { type: 'weekly', times: Math.max(1, Math.min(7, Math.round(+e.target.value) || 1)) } })} /></Field>}
      {s.type === 'custom' && (
        <div className="grid grid-cols-7 gap-1.5">
          {weekdays().map((w, i) => <button key={w} type="button" aria-pressed={s.days.includes(i)} onClick={() => set({ schedule: { type: 'custom', days: s.days.includes(i) ? s.days.filter((x) => x !== i) : [...s.days, i] } })} className={cx('h-9 rounded-lg border', s.days.includes(i) ? 'border-accent bg-accent text-on-accent' : 'border-line text-mute hover:border-strong')}>{w}</button>)}
        </div>
      )}
      <Field label={t('Egen påminnelsetid (valfritt)')}><input type="time" className="field" value={d.reminder ?? ''} onChange={(e) => set({ reminder: opt(e.target.value) })} /></Field>
    </FormPanel>
  )
}

export function Dialogs() {
  const dialog = useUI((s) => s.dialog)
  if (!dialog) return null
  const key = dialog.type + (dialog.id ?? 'new')
  switch (dialog.type) {
    case 'task': return <TaskForm key={key} {...dialog} />
    case 'project': return <ProjectForm key={key} {...dialog} />
    case 'goal': return <GoalForm key={key} {...dialog} />
    case 'event': return <EventForm key={key} {...dialog} />
    case 'habit': return <HabitForm key={key} {...dialog} />
  }
}
