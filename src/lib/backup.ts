import { defaultSettings, defaultWidgets, newEvent, newGoal, newHabit, newInbox, newNote, newProject, newTask } from './factory'
import { emptyData, TABLES, type Data, type Settings } from './types'

export const FORMAT = 1
export const exportBackup = (data: Data, settings: Settings) => JSON.stringify({ app: 'nova', format: FORMAT, exportedAt: new Date().toISOString(), settings, data }, null, 2)

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Fyller på saknade fält och släpper fält vars typ inte stämmer med mallen. */
function conform<T extends object>(template: T, raw: Record<string, unknown>): T {
  const out = { ...template } as Record<string, unknown>
  for (const [k, def] of Object.entries(template)) {
    const v = raw[k]
    if (v === undefined) continue
    if (def === null) { if (v === null || typeof v === 'string' || typeof v === 'number') out[k] = v }
    else if (Array.isArray(def)) { if (Array.isArray(v)) out[k] = v }
    else if (isObj(def)) { if (isObj(v)) out[k] = v }
    else if (typeof v === typeof def) out[k] = v
  }
  return out as T
}

const templates: { [K in keyof Data]: () => object } = {
  tasks: newTask, projects: newProject, goals: newGoal, events: newEvent, habits: newHabit, notes: newNote, inbox: newInbox,
  sessions: () => ({ id: '', createdAt: Date.now(), taskId: null, date: '', minutes: 0 }),
  notices: () => ({ id: '', createdAt: Date.now(), kind: 'deadline', title: '', body: '', link: '/', read: true }),
}

export const conformSettings = (raw: unknown): Settings => {
  const d = defaultSettings()
  if (!isObj(raw)) return d
  const s = conform(d, raw)
  s.notify = conform(d.notify, s.notify)
  s.push = conform(d.push, s.push as unknown as Record<string, unknown>)
  s.focus = conform(d.focus, s.focus)
  const known = defaultWidgets()
  const kept = s.widgets.filter((w, i, a) => isObj(w) && known.some((k) => k.id === w.id) && a.findIndex((x) => x.id === w.id) === i)
  s.widgets = [...kept, ...known.filter((k) => !kept.some((w) => w.id === k.id))]
  return s
}

/** Kastar ett fel med en läsbar kod om filen inte är en NOVA-säkerhetskopia. */
export function parseBackup(text: string): { data: Data; settings: Settings } {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('json') }
  if (!isObj(raw) || raw.app !== 'nova' || !isObj(raw.data)) throw new Error('format')
  if (typeof raw.format === 'number' && raw.format > FORMAT) throw new Error('newer')
  const data = emptyData()
  for (const table of TABLES) {
    const rows = raw.data[table]
    if (!Array.isArray(rows)) continue
    const ok = rows.filter((r): r is Record<string, unknown> => isObj(r) && typeof r.id === 'string' && r.id !== '')
    ;(data[table] as unknown[]) = ok.map((r) => conform(templates[table](), r))
  }
  return { data, settings: conformSettings(raw.settings) }
}
