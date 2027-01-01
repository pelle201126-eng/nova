import type { Data, Goal, Project, Task } from './types'

const pct = (a: number, b: number) => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0)

/** Avbrutna uppgifter räknas inte. En påbörjad uppgift bidrar med sina avklarade deluppgifter. */
export function projectProgress(project: Project, tasks: Task[]): number {
  const own = tasks.filter((x) => x.projectId === project.id && x.status !== 'cancelled')
  if (!own.length) return project.status === 'done' ? 100 : 0
  const sum = own.reduce((s, x) => {
    if (x.status === 'done') return s + 1
    return s + (x.subtasks.length ? (x.subtasks.filter((i) => i.done).length / x.subtasks.length) * 0.99 : 0)
  }, 0)
  const p = pct(sum, own.length)
  return p === 100 && own.some((x) => x.status !== 'done') ? 99 : p
}

export const goalProjects = (goal: Goal, projects: Project[]) => projects.filter((p) => p.goalIds.includes(goal.id))

export function goalProgress(goal: Goal, d: Pick<Data, 'projects' | 'tasks'>): number {
  if (goal.status === 'done') return 100
  if (goal.measure === 'milestones') return pct(goal.milestones.filter((m) => m.done).length, goal.milestones.length)
  if (goal.measure === 'projects') {
    const ps = goalProjects(goal, d.projects)
    return ps.length ? Math.round(ps.reduce((s, p) => s + projectProgress(p, d.tasks), 0) / ps.length) : 0
  }
  return pct(goal.current, goal.target)
}
