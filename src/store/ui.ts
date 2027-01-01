import { create } from 'zustand'
import type { CalEvent, Goal, Habit, Project, Task } from '../lib/types'

export type Dialog =
  | { type: 'task'; id?: string; preset?: Partial<Task> }
  | { type: 'project'; id?: string; preset?: Partial<Project> }
  | { type: 'goal'; id?: string; preset?: Partial<Goal> }
  | { type: 'event'; id?: string; preset?: Partial<CalEvent> }
  | { type: 'habit'; id?: string; preset?: Partial<Habit> }

export interface Toast { id: number; text: string; action?: { label: string; run: () => void } }

interface UI {
  dialog: Dialog | null
  palette: boolean
  help: boolean
  notices: boolean
  menu: boolean
  toasts: Toast[]
}
export const useUI = create<UI>(() => ({ dialog: null, palette: false, help: false, notices: false, menu: false, toasts: [] }))

export const openDialog = (dialog: Dialog) => useUI.setState({ dialog, palette: false, menu: false })
export const closeDialog = () => useUI.setState({ dialog: null })

let n = 0
export function toast(text: string, action?: Toast['action']) {
  const id = ++n
  useUI.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, action }] }))
  setTimeout(() => dismissToast(id), action ? 7000 : 3500)
}
export const dismissToast = (id: number) => useUI.setState((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }))
