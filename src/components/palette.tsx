import { CalendarDays, CircleCheck, Flame, Folder, Inbox, Moon, NotebookPen, Plus, Search, Target, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { relative } from '../lib/dates'
import { newInbox, newNote, newTask } from '../lib/factory'
import { t } from '../lib/i18n'
import { put, saveSettings, useData } from '../store/data'
import { openDialog, toast, useUI } from '../store/ui'
import { navItems } from './nav'
import { cx, Modal } from './ui'

interface Hit { id: string; group: string; label: string; hint?: string; icon: LucideIcon; run: () => void }

/** Alla ord måste finnas med. Träff i början av titeln hamnar först. */
export function rank(query: string, title: string, extra = ''): number {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), a = title.toLowerCase(), all = a + ' ' + extra.toLowerCase()
  if (!words.every((w) => all.includes(w))) return -1
  return a.startsWith(words[0]) ? 3 : words.every((w) => a.includes(w)) ? 2 : 1
}

function PaletteBody({ close }: { close: () => void }) {
  const d = useData(), go = useNavigate()
  const [q, setQ] = useState(''), [at, setAt] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const query = q.trim()

  const actions: Hit[] = [
    { label: t('Ny uppgift'), hint: 'C', icon: Plus, run: () => openDialog({ type: 'task' }) },
    { label: t('Nytt projekt'), icon: Folder, run: () => openDialog({ type: 'project' }) },
    { label: t('Nytt mål'), icon: Target, run: () => openDialog({ type: 'goal' }) },
    { label: t('Ny anteckning'), hint: 'N', icon: NotebookPen, run: () => { const n = newNote(); put('notes', n); go('/notes/' + n.id) } },
    { label: t('Ny händelse'), icon: CalendarDays, run: () => openDialog({ type: 'event' }) },
    { label: t('Ny vana'), icon: Flame, run: () => openDialog({ type: 'habit' }) },
    { label: t('Byt mellan mörkt och ljust tema'), icon: Moon, run: () => { saveSettings({ theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' }) } },
  ].map((a) => ({ ...a, id: 'a' + a.label, group: t('Åtgärder') }))
  const pages: Hit[] = navItems().map((n) => ({ id: 'p' + n.to, group: t('Gå till'), label: n.label, hint: 'G ' + n.key.toUpperCase(), icon: n.icon, run: () => go(n.to) }))

  let hits: Hit[] = [...actions, ...pages]
  if (query) {
    const scored = (rows: (Hit & { s: number })[], max = 6) => rows.filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, max)
    hits = [
      ...scored(d.tasks.map((x) => ({ id: x.id, group: t('Uppgifter'), label: x.title, hint: x.due ? relative(x.due) : undefined, icon: CircleCheck, run: () => openDialog({ type: 'task', id: x.id }), s: rank(query, x.title, `${x.description} ${x.notes} ${x.category}`) }))),
      ...scored(d.projects.map((x) => ({ id: x.id, group: t('Projekt'), label: x.name, icon: Folder, run: () => go('/projects/' + x.id), s: rank(query, x.name, x.description + ' ' + x.notes) }))),
      ...scored(d.goals.map((x) => ({ id: x.id, group: t('Mål'), label: x.title, icon: Target, run: () => go('/goals/' + x.id), s: rank(query, x.title, x.description) }))),
      ...scored(d.notes.map((x) => ({ id: x.id, group: t('Anteckningar'), label: x.title || t('Utan titel'), icon: NotebookPen, run: () => go('/notes/' + x.id), s: rank(query, x.title, x.body + ' ' + x.category) }))),
      ...scored(d.events.map((x) => ({ id: x.id, group: t('Händelser'), label: x.title, hint: relative(x.date), icon: CalendarDays, run: () => { go('/calendar?date=' + x.date); openDialog({ type: 'event', id: x.id }) }, s: rank(query, x.title, x.description) }))),
      ...scored([...actions, ...pages].map((x) => ({ ...x, s: rank(query, x.label) }))),
      { id: 'new-task', group: t('Skapa'), label: t('Skapa uppgiften "{q}"', { q: query }), icon: Plus, run: () => { put('tasks', newTask({ title: query })); toast(t('Uppgiften är skapad')) } },
      { id: 'new-inbox', group: t('Skapa'), label: t('Spara "{q}" i inkorgen', { q: query }), icon: Inbox, run: () => { put('inbox', newInbox({ text: query })); toast(t('Sparat i inkorgen')) } },
    ]
  }
  const active = Math.min(at, hits.length - 1)
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }) }, [active])
  const run = (h?: Hit) => { if (h) { close(); h.run() } }

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={17} className="text-faint" />
        <input
          autoFocus role="combobox" aria-expanded aria-controls="palette-list" aria-activedescendant={`hit-${active}`} aria-label={t('Sök eller skriv ett kommando')} placeholder={t('Sök eller skriv ett kommando')} className="plain h-12 text-[15px]" value={q}
          onChange={(e) => { setQ(e.target.value); setAt(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setAt((active + 1) % hits.length) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((active - 1 + hits.length) % hits.length) }
            else if (e.key === 'Enter') { e.preventDefault(); run(hits[active]) }
          }}
        />
      </div>
      <div ref={list} id="palette-list" role="listbox" className="max-h-[56dvh] overflow-y-auto p-1.5">
        {hits.map((h, i) => (
          <div key={h.id}>
            {h.group !== hits[i - 1]?.group && <p className="px-2.5 pt-2.5 pb-1 text-[13px] text-faint">{h.group}</p>}
            <div id={`hit-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setAt(i)} onClick={() => run(h)} className={cx('flex h-9 cursor-pointer items-center gap-3 rounded-lg px-2.5 pointer-coarse:h-11', i === active && 'bg-hover')}>
              <h.icon size={15} strokeWidth={1.75} className="shrink-0 text-mute" /><span className="min-w-0 flex-1 truncate">{h.label}</span>{h.hint && <span className="text-[13px] text-faint">{h.hint}</span>}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

export function Palette() {
  const open = useUI((s) => s.palette)
  const close = () => useUI.setState({ palette: false })
  return open ? <Modal label={t('Sök')} onClose={close} className="overflow-hidden"><PaletteBody close={close} /></Modal> : null
}
