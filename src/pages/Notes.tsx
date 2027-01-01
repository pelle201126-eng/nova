import { ChevronLeft, NotebookPen, Plus, Search, Star, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { goalOptions, projectOptions } from '../components/dialogs'
import { rank } from '../components/palette'
import { Button, cx, Empty, IconButton, Select } from '../components/ui'
import { dayOf, relative } from '../lib/dates'
import { newNote } from '../lib/factory'
import { t } from '../lib/i18n'
import type { Note } from '../lib/types'
import { patch, put, remove, useData } from '../store/data'

function Editor({ note }: { note: Note }) {
  const go = useNavigate(), { projects, goals, notes } = useData()
  const [d, setD] = useState({ title: note.title, body: note.body }), [saved, setSaved] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), pending = useRef<Partial<Note> | null>(null), area = useRef<HTMLTextAreaElement>(null)
  const flush = () => {
    clearTimeout(timer.current)
    if (pending.current) { void patch('notes', note.id, { ...pending.current, updatedAt: Date.now() }); pending.current = null }
  }
  // Sparar kort efter sista tangenttrycket, och direkt om sidan lämnas eller fliken göms.
  useEffect(() => {
    document.addEventListener('visibilitychange', flush); addEventListener('pagehide', flush)
    return () => { document.removeEventListener('visibilitychange', flush); removeEventListener('pagehide', flush); flush() }
  }, [])
  useEffect(() => { const a = area.current!; a.style.height = 'auto'; a.style.height = a.scrollHeight + 'px' }, [d.body])
  const edit = (change: { title?: string; body?: string }) => {
    setD({ ...d, ...change }); setSaved(false)
    pending.current = { ...pending.current, ...change }
    clearTimeout(timer.current); timer.current = setTimeout(() => { flush(); setSaved(true) }, 500)
  }
  const words = d.body.trim() ? d.body.trim().split(/\s+/).length : 0
  const categories = [...new Set(notes.map((n) => n.category).filter(Boolean))]
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-13 shrink-0 items-center gap-1 border-b border-line px-3 md:px-6">
        <IconButton icon={ChevronLeft} label={t('Alla anteckningar')} className="md:hidden" onClick={() => go('/notes')} />
        <span role="status" className="flex-1 text-[13px] text-faint">{saved ? t('Sparad') : t('Sparar …')}<span className="max-sm:hidden">, {words === 1 ? t('1 ord') : t('{n} ord', { n: words })}</span></span>
        <IconButton icon={Star} label={note.favorite ? t('Ta bort som favorit') : t('Markera som favorit')} aria-pressed={note.favorite} className={cx(note.favorite && '!text-accent [&_svg]:fill-current')} onClick={() => patch('notes', note.id, { favorite: !note.favorite })} />
        <IconButton icon={Trash2} label={t('Radera')} onClick={() => { flush(); remove('notes', note.id); go('/notes') }} />
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-5 pt-7 pb-28 md:px-8">
          <input autoFocus={!note.title} aria-label={t('Titel')} placeholder={t('Utan titel')} className="plain text-2xl! font-semibold tracking-tight" value={d.title} onChange={(e) => edit({ title: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); area.current?.focus() } }} />
          <div className="mt-3 mb-6 grid gap-2 sm:grid-cols-3">
            <input aria-label={t('Kategori')} placeholder={t('Kategori')} list="note-categories" className="field" value={note.category} onChange={(e) => patch('notes', note.id, { category: e.target.value })} />
            <datalist id="note-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            <Select label={t('Projekt')} value={note.projectId ?? ''} options={projectOptions(projects, note.projectId)} onChange={(v) => patch('notes', note.id, { projectId: v || null })} />
            <Select label={t('Mål')} value={note.goalId ?? ''} options={goalOptions(goals)} onChange={(v) => patch('notes', note.id, { goalId: v || null })} />
          </div>
          <textarea ref={area} aria-label={t('Text')} placeholder={t('Börja skriva …')} className="plain block min-h-[40dvh] resize-none overflow-hidden text-[16px] leading-[1.7]" value={d.body} onChange={(e) => edit({ body: e.target.value })} />
        </div>
      </div>
    </div>
  )
}

export default function Notes() {
  const { id } = useParams(), go = useNavigate(), notes = useData((s) => s.notes)
  const [q, setQ] = useState(''), [show, setShow] = useState('')
  const note = notes.find((n) => n.id === id), categories = [...new Set(notes.map((n) => n.category).filter(Boolean))].sort()
  const list = notes.filter((n) => (!q || rank(q, n.title, n.body + ' ' + n.category) > 0) && (!show || (show === '*' ? n.favorite : n.category === show))).sort((a, b) => +b.favorite - +a.favorite || b.updatedAt - a.updatedAt)
  const create = () => { const n = newNote({ category: show && show !== '*' ? show : '' }); put('notes', n); go('/notes/' + n.id) }
  return (
    <div className="flex h-full">
      <div className={cx('flex w-full shrink-0 flex-col border-line md:w-72 md:border-r', note && 'max-md:hidden')}>
        <div className="space-y-2 border-b border-line p-3">
          <div className="flex items-center justify-between pl-1"><h1 className="text-lg font-semibold tracking-tight">{t('Anteckningar')}</h1><IconButton icon={Plus} label={t('Ny anteckning')} onClick={create} /></div>
          <label className="relative block"><Search size={15} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-faint" /><input data-search aria-label={t('Sök anteckningar')} placeholder={t('Sök anteckningar')} className="field !pl-8" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <Select label={t('Filter')} value={show} onChange={setShow} options={[['', t('Alla anteckningar')], ['*', t('Favoriter')], ...categories.map((c) => [c, c] as const)]} />
        </div>
        <div className="flex-1 overflow-y-auto pb-24 md:pb-3">
          {!list.length && <Empty icon={NotebookPen} title={q || show ? t('Inga träffar') : t('Inga anteckningar ännu')} action={q || show ? undefined : <Button kind="primary" icon={Plus} onClick={create}>{t('Ny anteckning')}</Button>} />}
          {list.map((n) => (
            <Link key={n.id} to={'/notes/' + n.id} className={cx('block border-b border-line px-4 py-3 hover:bg-raised', n.id === id && 'bg-hover')}>
              <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium">{n.title || t('Utan titel')}</span>{n.favorite && <Star size={13} className="shrink-0 fill-current text-accent" />}</span>
              <span className="block truncate text-mute">{n.body.replace(/\s+/g, ' ') || t('Tom')}</span>
              <span className="text-[13px] text-faint">{relative(dayOf(n.updatedAt))}{n.category && `, ${n.category}`}</span>
            </Link>
          ))}
        </div>
      </div>
      <div className={cx('min-w-0 flex-1', !note && 'max-md:hidden')}>{note ? <Editor key={note.id} note={note} /> : <div className="flex h-full items-center justify-center"><Empty icon={NotebookPen} title={t('Välj en anteckning')} text={t('Eller tryck N för att skriva en ny.')} /></div>}</div>
    </div>
  )
}
