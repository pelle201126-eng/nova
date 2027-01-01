import { create } from 'zustand'
import { conformSettings } from '../lib/backup'
import { clock, setDatePrefs, today } from '../lib/dates'
import { defaultSettings, newTask } from '../lib/factory'
import { setLang, t } from '../lib/i18n'
import { deriveNotices } from '../lib/notify'
import { syncPush } from '../lib/push'
import { streaks } from '../lib/habits'
import { emptyData, type Data, type InboxItem, type Settings, type Status, type TableName, type Tables, type Task } from '../lib/types'
import { storage } from '../storage'
import { toast } from './ui'

interface Store extends Data {
  ready: boolean
  settings: Settings
}

/** Minnet är det gränssnittet läser. Varje ändring skrivs direkt vidare till lagringen. */
export const useData = create<Store>(() => ({ ...emptyData(), ready: false, settings: defaultSettings() }))

const save = (p: Promise<void>) => p.catch((e) => { console.error(e); toast(t('Ändringen kunde inte sparas på enheten.')) })
const applyPrefs = (s: Settings) => { setLang(s.lang); setDatePrefs(s) }

export async function loadAll() {
  const { data, settings } = await storage.load()
  const s = settings ? conformSettings(settings) : defaultSettings()
  applyPrefs(s)
  useData.setState({ ...data, settings: s, ready: true })
}

export const snapshot = (): Data => {
  const { ready: _r, settings: _s, ...data } = useData.getState()
  return data
}

export function put<K extends TableName>(table: K, ...rows: Tables[K][]) {
  const byId = new Map(rows.map((r) => [r.id, r]))
  const old = useData.getState()[table] as Tables[K][]
  const next = old.map((r) => { const n = byId.get(r.id); if (n) byId.delete(r.id); return n ?? r })
  useData.setState({ [table]: [...next, ...byId.values()] } as unknown as Partial<Store>)
  return save(storage.put(table, rows))
}

export function patch<K extends TableName>(table: K, id: string, change: Partial<Tables[K]>) {
  const row = (useData.getState()[table] as Tables[K][]).find((r) => r.id === id)
  return row ? put(table, { ...row, ...change }) : Promise.resolve()
}

function drop(table: TableName, ids: string[]) {
  const gone = new Set(ids)
  useData.setState({ [table]: (useData.getState()[table] as { id: string }[]).filter((r) => !gone.has(r.id)) } as unknown as Partial<Store>)
  return save(storage.remove(table, ids))
}

/** Raderar en post, kopplar loss allt som pekar på den och erbjuder Ångra. */
export function remove<K extends TableName>(table: K, id: string) {
  const s = useData.getState()
  const row = (s[table] as Tables[K][]).find((r) => r.id === id)
  if (!row) return
  const undo: (() => void)[] = [() => put(table, row)]
  const unlink = <T extends TableName>(name: T, hit: (r: Tables[T]) => boolean, change: (r: Tables[T]) => Tables[T]) => {
    const rows = (useData.getState()[name] as Tables[T][]).filter(hit)
    if (!rows.length) return
    put(name, ...rows.map(change))
    undo.push(() => put(name, ...rows))
  }
  drop(table, [id])
  if (table === 'projects') {
    unlink('tasks', (r) => r.projectId === id, (r) => ({ ...r, projectId: null }))
    unlink('notes', (r) => r.projectId === id, (r) => ({ ...r, projectId: null }))
  } else if (table === 'goals') {
    unlink('tasks', (r) => r.goalId === id, (r) => ({ ...r, goalId: null }))
    unlink('notes', (r) => r.goalId === id, (r) => ({ ...r, goalId: null }))
    unlink('projects', (r) => r.goalIds.includes(id), (r) => ({ ...r, goalIds: r.goalIds.filter((g) => g !== id) }))
  } else if (table === 'tasks') {
    unlink('events', (r) => r.taskId === id, (r) => ({ ...r, taskId: null }))
    unlink('sessions', (r) => r.taskId === id, (r) => ({ ...r, taskId: null }))
  }
  toast(t('Raderat'), { label: t('Ångra'), run: () => undo.forEach((f) => f()) })
}

export const withStatus = (x: Task, status: Status): Task => ({ ...x, status, completedAt: status === 'done' ? (x.status === 'done' && x.completedAt ? x.completedAt : Date.now()) : null })
export const setStatus = (id: string, status: Status) => {
  const x = useData.getState().tasks.find((r) => r.id === id)
  if (x) put('tasks', withStatus(x, status))
}

export function toggleHabit(id: string, day: string) {
  const h = useData.getState().habits.find((r) => r.id === id)
  if (!h) return
  const on = !h.log.includes(day), next = { ...h, log: on ? [...h.log, day].sort() : h.log.filter((d) => d !== day) }
  put('habits', next)
  if (!on || day !== today()) return
  const s = streaks(next, day)
  if (s.unit === 'day' && [3, 7, 14, 30, 50, 100, 200, 365, 500, 1000].includes(s.current)) toast(t('{n} dagar i rad med {x}!', { n: s.current, x: h.name }))
}

/** Gör en inkorgspost till en uppgift och markerar den som behandlad. */
export function inboxToTask(item: InboxItem, projectId: string | null = null): Task {
  const [first, ...rest] = item.text.split('\n')
  const task = newTask({ title: first.trim(), description: rest.join('\n').trim(), projectId })
  put('tasks', task)
  patch('inbox', item.id, { processed: true })
  return task
}

export function saveSettings(change: Partial<Settings>) {
  const settings = { ...useData.getState().settings, ...change }
  applyPrefs(settings)
  useData.setState({ settings })
  return save(storage.saveSettings(settings))
}

export async function replaceAll(data: Data, settings: Settings) {
  await storage.replaceAll(data, settings)
  applyPrefs(settings)
  useData.setState({ ...data, settings })
}

export function refreshNotices() {
  const s = useData.getState()
  if (!s.ready || !s.settings.onboarded) return
  const known = new Set(s.notices.map((n) => n.id))
  // En högre milstolpe som redan är notifierad gör lägre ointressanta, även om framsteget sjunker igen.
  const passed = (id: string) => {
    const [kind, entity, step] = id.split(':')
    return (kind === 'goal' || kind === 'project') && [50, 75, 100].some((n) => n > +step && known.has(`${kind}:${entity}:${n}`))
  }
  const fresh = deriveNotices(s, s.settings, today(), clock()).filter((n) => !known.has(n.id) && !passed(n.id))
  if (fresh.length) put('notices', ...fresh.map((n) => ({ ...n, read: false, createdAt: Date.now() })))
}

/** Håller flikar i synk och notiserna uppdaterade. */
export function startSync() {
  let timer: ReturnType<typeof setTimeout>
  const soon = () => { clearTimeout(timer); timer = setTimeout(refreshNotices, 400) }
  // Notisservern får veta direkt när en vana ändras, så att den inte påminner om något som är gjort.
  let pushTimer: ReturnType<typeof setTimeout>
  const pushSoon = () => { clearTimeout(pushTimer); pushTimer = setTimeout(() => { const s = useData.getState(); if (s.ready && s.settings.onboarded) syncPush(s).catch((e) => console.warn(e)) }, 1000) }
  const seen = () => { if (document.visibilityState === 'visible') pushSoon() }
  const p = useData.subscribe((n, o) => { if (n.habits !== o.habits || n.settings !== o.settings) pushSoon() })
  document.addEventListener('visibilitychange', seen)
  addEventListener('online', seen)
  const a = useData.subscribe(soon)
  const b = storage.onExternalChange(() => { void loadAll() })
  const c = setInterval(refreshNotices, 60_000)
  soon()
  return () => { p(); clearTimeout(pushTimer); document.removeEventListener('visibilitychange', seen); removeEventListener('online', seen); a(); b(); clearInterval(c); clearTimeout(timer) }
}
