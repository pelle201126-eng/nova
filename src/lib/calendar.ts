import type { CalEvent } from './types'

export const toMin = (hhmm: string) => +hhmm.slice(0, 2) * 60 + +hhmm.slice(3, 5)
export const toClock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export interface Placed { event: CalEvent; lane: number; lanes: number }

/** Lägger överlappande händelser sida vid sida. Varje grupp som hänger ihop delar på bredden. */
export function layoutDay(events: CalEvent[]): Placed[] {
  const sorted = events.filter((e) => !e.allDay).sort((a, b) => a.from.localeCompare(b.from) || b.to.localeCompare(a.to))
  const out: Placed[] = []
  let group: Placed[] = [], ends: number[] = [], groupEnd = -1
  const close = () => { for (const p of group) p.lanes = ends.length; out.push(...group); group = []; ends = [] }
  for (const event of sorted) {
    const from = toMin(event.from), to = Math.max(from + 15, toMin(event.to))
    if (from >= groupEnd) { close(); groupEnd = -1 }
    let lane = ends.findIndex((e) => e <= from)
    if (lane < 0) lane = ends.length
    ends[lane] = to
    groupEnd = Math.max(groupEnd, to)
    group.push({ event, lane, lanes: 1 })
  }
  close()
  return out
}
