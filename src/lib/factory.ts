import type { CalEvent, Goal, Habit, InboxItem, Note, Project, Settings, Task, WidgetPref } from './types'
import { today } from './dates'

export const uid = () => crypto.randomUUID()
const base = () => ({ id: uid(), createdAt: Date.now() })

export const newTask = (x: Partial<Task> = {}): Task => ({ ...base(), title: '', description: '', status: 'todo', priority: 'medium', due: null, start: null, category: '', projectId: null, goalId: null, estimate: null, subtasks: [], notes: '', completedAt: null, ...x })
export const newProject = (x: Partial<Project> = {}): Project => ({ ...base(), name: '', description: '', status: 'active', priority: 'medium', start: today(), due: null, notes: '', goalIds: [], archived: false, ...x })
export const newGoal = (x: Partial<Goal> = {}): Goal => ({ ...base(), title: '', description: '', category: 'Personlig utveckling', horizon: 'short', start: today(), end: null, measure: 'value', target: 100, current: 0, unit: '%', milestones: [], status: 'active', ...x })
export const newEvent = (x: Partial<CalEvent> = {}): CalEvent => ({ ...base(), title: '', description: '', date: today(), allDay: false, from: '09:00', to: '10:00', color: 'blue', taskId: null, ...x })
export const newHabit = (x: Partial<Habit> = {}): Habit => ({ ...base(), name: '', description: '', schedule: { type: 'daily' }, reminder: null, log: [], ...x })
export const newNote = (x: Partial<Note> = {}): Note => ({ ...base(), title: '', body: '', category: '', favorite: false, projectId: null, goalId: null, updatedAt: Date.now(), ...x })
export const newInbox = (x: Partial<InboxItem> = {}): InboxItem => ({ ...base(), kind: 'task', text: '', processed: false, ...x })

export const defaultWidgets = (): WidgetPref[] => (['stats', 'today', 'events', 'habits', 'deadlines', 'projects', 'goals', 'week'] as const).map((id) => ({ id, visible: true }))
export const defaultSettings = (): Settings => ({
  id: 'settings', name: '', role: '', theme: 'dark', accent: 'is', lang: 'sv', timezone: 'auto', dateFormat: 'long', weekStart: 0,
  notify: { deadline: true, project: true, goal: true, habit: true }, push: { tone: 'cheer', time: '18:00', from: '08:00', to: '22:00', max: 2, streak: true, milestones: true, comeback: true },
  widgets: defaultWidgets(),
  focus: { work: 25, short: 5, long: 15, rounds: 4 }, onboarded: false,
})
