import { create } from 'zustand'
import { dayOf } from '../lib/dates'
import { t } from '../lib/i18n'
import type { FocusSession, Settings } from '../lib/types'
import { put, useData } from './data'
import { toast } from './ui'

export type Phase = 'work' | 'short' | 'long'
export interface FocusState {
  phase: Phase
  round: number
  taskId: string | null
  /** När passet startade. Ingår i passets id, så att det aldrig kan sparas dubbelt. */
  startedAt: number | null
  /** Sluttid när klockan går, annars null. */
  endsAt: number | null
  /** Återstående ms när klockan står still, null = hela passet. */
  left: number | null
  /** Passets längd i ms, låst när passet startar. */
  total: number | null
}

const KEY = 'nova-focus'
const idle: FocusState = { phase: 'work', round: 1, taskId: null, startedAt: null, endsAt: null, left: null, total: null }

function restore(): FocusState {
  try { return { ...idle, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return idle }
}
export const useFocus = create<FocusState>(() => restore())
useFocus.subscribe((s) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* privat läge: klockan lever bara i minnet */ } })

export const phaseMs = (phase: Phase, f: Settings['focus']) => f[phase] * 60_000
export const remaining = (s: FocusState, f: Settings['focus'], now = Date.now()) => s.endsAt !== null ? Math.max(0, s.endsAt - now) : (s.left ?? phaseMs(s.phase, f))

export function nextPhase(phase: Phase, round: number, rounds: number): { phase: Phase; round: number } {
  if (phase === 'work') return { phase: round >= rounds ? 'long' : 'short', round }
  return { phase: 'work', round: phase === 'long' ? 1 : round + 1 }
}

const conf = () => useData.getState().settings.focus

export function start() {
  const s = useFocus.getState(), now = Date.now(), left = remaining(s, conf(), now)
  useFocus.setState({ startedAt: s.startedAt ?? now, total: s.total ?? left, endsAt: now + left, left: null })
}
export function pause() {
  const s = useFocus.getState()
  if (s.endsAt !== null) useFocus.setState({ left: remaining(s, conf()), endsAt: null })
}

function record(s: FocusState, worked: number, endedAt: number) {
  const minutes = Math.round(worked / 60_000)
  if (s.phase !== 'work' || s.startedAt === null || minutes < 1) return 0
  const row: FocusSession = { id: `focus-${s.startedAt}`, createdAt: endedAt, taskId: s.taskId, date: dayOf(endedAt), minutes }
  put('sessions', row)
  return minutes
}
const go = (phase: Phase, round: number) => useFocus.setState({ phase, round, startedAt: null, endsAt: null, left: null, total: null })

/** Avslutar passet i förtid. Arbetad tid sparas om det blev minst en minut. */
export function finishEarly() {
  const s = useFocus.getState()
  const minutes = record(s, (s.total ?? 0) - remaining(s, conf()), Date.now())
  if (minutes) toast(t('{n} fokusminuter sparade', { n: minutes }))
  const n = nextPhase(s.phase, s.round, conf().rounds)
  go(n.phase, n.round)
}
export const reset = () => go(useFocus.getState().phase, useFocus.getState().round)
export const choosePhase = (phase: Phase) => go(phase, useFocus.getState().round)
export const chooseTask = (taskId: string | null) => useFocus.setState({ taskId })

/** Körs varje sekund i hela appen, så att passet sparas även om man har bytt sida. */
export function tick() {
  const s = useFocus.getState()
  if (s.endsAt === null || Date.now() < s.endsAt || !useData.getState().ready) return
  const minutes = record(s, s.total ?? phaseMs(s.phase, conf()), s.endsAt)
  const n = nextPhase(s.phase, s.round, conf().rounds)
  go(n.phase, n.round)
  toast(s.phase === 'work' ? t('Passet är klart. {n} fokusminuter sparade.', { n: minutes }) : t('Pausen är slut.'))
}
