import { beforeEach, describe, expect, it } from 'vitest'
import { defaultSettings, newGoal, newInbox, newProject, newTask } from '../lib/factory'
import { projectProgress } from '../lib/progress'
import { emptyData } from '../lib/types'
import { storage } from '../storage'
import { inboxToTask, loadAll, patch, put, refreshNotices, remove, replaceAll, saveSettings, setStatus, toggleHabit, useData } from '../store/data'
import { finishEarly, pause, start, tick, useFocus } from '../store/focus'
import { useUI } from '../store/ui'

const s = () => useData.getState()
beforeEach(async () => { await replaceAll(emptyData(), { ...defaultSettings(), onboarded: true }); await loadAll() })

describe('lagring', () => {
  it('finns kvar efter omladdning', async () => {
    const t = newTask({ title: 'Kvar' })
    await put('tasks', t)
    await saveSettings({ name: 'Ada' })
    useData.setState({ ...emptyData(), settings: defaultSettings() })
    await loadAll()
    expect(s().tasks).toEqual([t])
    expect(s().settings.name).toBe('Ada')
  })
  it('uppdaterar projektets framsteg när en uppgift blir klar', async () => {
    const p = newProject(), a = newTask({ projectId: p.id }), b = newTask({ projectId: p.id })
    await put('projects', p); await put('tasks', a, b)
    setStatus(a.id, 'done')
    expect(projectProgress(p, s().tasks)).toBe(50)
    expect(s().tasks[0].completedAt).toBeTypeOf('number')
    setStatus(a.id, 'todo')
    expect(s().tasks[0].completedAt).toBeNull()
  })
  it('kopplar loss vid radering och återställer vid ångra', async () => {
    const g = newGoal(), p = newProject({ goalIds: [g.id] }), t = newTask({ projectId: p.id, goalId: g.id })
    await put('goals', g); await put('projects', p); await put('tasks', t)
    remove('projects', p.id)
    expect(s().projects).toHaveLength(0)
    expect(s().tasks[0].projectId).toBeNull()
    useUI.getState().toasts.at(-1)!.action!.run()
    expect(s().projects[0].id).toBe(p.id)
    expect(s().tasks[0].projectId).toBe(p.id)
    await new Promise((r) => setTimeout(r, 30))
    expect((await storage.load()).data.tasks[0].projectId).toBe(p.id)
  })
  it('gör inkorgsposter till uppgifter', () => {
    const i = newInbox({ text: 'Rubrik\nMer text' })
    put('inbox', i)
    inboxToTask(i, 'p')
    expect(s().tasks[0]).toMatchObject({ title: 'Rubrik', description: 'Mer text', projectId: 'p' })
    expect(s().inbox[0].processed).toBe(true)
  })
  it('skapar varje notis en gång och behåller läst-status', () => {
    put('goals', newGoal({ target: 10, current: 5 }))
    refreshNotices()
    patch('notices', s().notices[0].id, { read: true })
    refreshNotices()
    expect(s().notices).toHaveLength(1)
    expect(s().notices[0].read).toBe(true)
  })
  it('notifierar inte en lägre milstolpe när framsteget sjunker', () => {
    const g = newGoal({ target: 100, current: 80 })
    put('goals', g); refreshNotices()
    patch('goals', g.id, { current: 30 }); refreshNotices()
    expect(s().notices.map((n) => n.id)).toEqual([`goal:${g.id}:75`])
  })
  it('slår av och på vanor', () => {
    put('habits', { id: 'h', createdAt: 0, name: '', description: '', schedule: { type: 'daily' }, reminder: null, log: [] })
    toggleHabit('h', '2027-01-01'); expect(s().habits[0].log).toEqual(['2027-01-01'])
    toggleHabit('h', '2027-01-01'); expect(s().habits[0].log).toEqual([])
  })
})

describe('fokuspass', () => {
  beforeEach(() => useFocus.setState({ phase: 'work', round: 1, taskId: 'T', startedAt: null, endsAt: null, left: null, total: null }))
  it('sparas en gång när tiden är ute', () => {
    start()
    const startedAt = useFocus.getState().startedAt
    useFocus.setState({ endsAt: Date.now() - 1 })
    tick(); tick()
    expect(s().sessions).toHaveLength(1)
    expect(s().sessions[0]).toMatchObject({ id: `focus-${startedAt}`, minutes: 25, taskId: 'T' })
    expect(useFocus.getState().phase).toBe('short')
  })
  it('sparar arbetad tid vid förtida avslut men inte pass under en minut', () => {
    start(); finishEarly()
    expect(s().sessions).toHaveLength(0)
    useFocus.setState({ phase: 'work' })
    start(); pause()
    useFocus.setState({ left: 15 * 60_000 })
    finishEarly()
    expect(s().sessions[0].minutes).toBe(10)
  })
})
