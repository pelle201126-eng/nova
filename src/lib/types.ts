/** Datum lagras som lokala kalenderdagar, 'ÅÅÅÅ-MM-DD'. Tidsstämplar är millisekunder (epoch). */
export type ISODate = string
export type Status = 'todo' | 'progress' | 'done' | 'cancelled'
export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type ProjectStatus = 'planned' | 'active' | 'paused' | 'done'
export type GoalStatus = 'active' | 'paused' | 'done'

export interface Entity { id: string; createdAt: number }
export interface CheckItem { id: string; title: string; done: boolean }

export interface Task extends Entity {
  title: string
  description: string
  status: Status
  priority: Priority
  due: ISODate | null
  start: ISODate | null
  category: string
  projectId: string | null
  goalId: string | null
  estimate: number | null
  subtasks: CheckItem[]
  notes: string
  completedAt: number | null
}

export interface Project extends Entity {
  name: string
  description: string
  status: ProjectStatus
  priority: Priority
  start: ISODate | null
  due: ISODate | null
  notes: string
  goalIds: string[]
  archived: boolean
}

/** Hur ett måls framsteg räknas: eget mätvärde, delmål eller snittet av kopplade projekt. */
export type GoalMeasure = 'value' | 'milestones' | 'projects'

export interface Goal extends Entity {
  title: string
  description: string
  category: string
  horizon: 'short' | 'long'
  start: ISODate | null
  end: ISODate | null
  measure: GoalMeasure
  target: number
  current: number
  unit: string
  milestones: CheckItem[]
  status: GoalStatus
}

export interface CalEvent extends Entity {
  title: string
  description: string
  date: ISODate
  allDay: boolean
  /** 'HH:MM' */
  from: string
  to: string
  color: EventColor
  taskId: string | null
}
export type EventColor = 'blue' | 'green' | 'amber' | 'rose' | 'gray'

export type Schedule =
  | { type: 'daily' }
  | { type: 'weekly'; times: number }
  | { type: 'custom'; days: number[] } // 0 = måndag … 6 = söndag

export interface Habit extends Entity {
  name: string
  description: string
  schedule: Schedule
  reminder: string | null
  log: ISODate[]
}

export interface Note extends Entity {
  title: string
  body: string
  category: string
  favorite: boolean
  projectId: string | null
  goalId: string | null
  updatedAt: number
}

export interface InboxItem extends Entity {
  kind: 'task' | 'idea' | 'note'
  text: string
  processed: boolean
}

export interface FocusSession extends Entity {
  taskId: string | null
  date: ISODate
  minutes: number
}

export interface Notice extends Entity {
  kind: 'deadline' | 'project' | 'goal' | 'habit'
  title: string
  body: string
  link: string
  read: boolean
}

export type WidgetId = 'stats' | 'today' | 'deadlines' | 'projects' | 'goals' | 'habits' | 'events' | 'week'
export interface WidgetPref { id: WidgetId; visible: boolean }

/** Inställningar för pushnotiser. Om de är på eller av hör till enheten och sparas i lib/push.ts. */
export interface PushPrefs {
  tone: 'kind' | 'cheer' | 'sassy'
  time: string
  from: string
  to: string
  max: number
  streak: boolean
  milestones: boolean
  comeback: boolean
}

export interface Settings {
  id: 'settings'
  name: string
  role: string
  theme: 'dark' | 'light' | 'system'
  accent: string
  lang: 'sv' | 'en'
  timezone: string
  dateFormat: 'long' | 'iso' | 'numeric'
  weekStart: 0 | 1 // 0 = måndag, 1 = söndag
  notify: { deadline: boolean; project: boolean; goal: boolean; habit: boolean }
  push: PushPrefs
  widgets: WidgetPref[]
  focus: { work: number; short: number; long: number; rounds: number }
  onboarded: boolean
}

export interface Tables {
  tasks: Task
  projects: Project
  goals: Goal
  events: CalEvent
  habits: Habit
  notes: Note
  inbox: InboxItem
  sessions: FocusSession
  notices: Notice
}
export type TableName = keyof Tables
export const TABLES: TableName[] = ['tasks', 'projects', 'goals', 'events', 'habits', 'notes', 'inbox', 'sessions', 'notices']
export type Data = { [K in TableName]: Tables[K][] }
export const emptyData = (): Data => ({ tasks: [], projects: [], goals: [], events: [], habits: [], notes: [], inbox: [], sessions: [], notices: [] })
