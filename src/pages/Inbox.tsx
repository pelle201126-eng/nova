import { CircleCheck, Folder, Inbox as InboxIcon, Lightbulb, NotebookPen, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { projectOptions } from '../components/dialogs'
import { Button, Card, cx, Empty, IconButton, Page, Tabs } from '../components/ui'
import { dayOf, relative } from '../lib/dates'
import { newInbox, newNote } from '../lib/factory'
import { t } from '../lib/i18n'
import type { InboxItem } from '../lib/types'
import { inboxToTask, patch, put, remove, useData } from '../store/data'
import { openDialog, toast } from '../store/ui'

type Kind = InboxItem['kind']
const icons = { task: CircleCheck, idea: Lightbulb, note: NotebookPen }

export default function Inbox() {
  const { inbox, projects } = useData()
  const [kind, setKind] = useState<Kind>('task'), [text, setText] = useState(''), [q, setQ] = useState('')
  const [show, setShow] = useState<'open' | Kind | 'done'>('open')
  const open = inbox.filter((i) => !i.processed)
  const list = inbox.filter((i) => (show === 'done' ? i.processed : !i.processed && (show === 'open' || i.kind === show)) && i.text.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt)
  const add = () => { if (text.trim()) { put('inbox', newInbox({ kind, text: text.trim() })); setText('') } }
  const names = { task: t('Uppgift'), idea: t('Idé'), note: t('Anteckning') }
  const toTask = (i: InboxItem, projectId: string | null = null) => {
    const x = inboxToTask(i, projectId)
    toast(projectId ? t('Flyttad till {x}', { x: projects.find((p) => p.id === projectId)!.name }) : t('Nu är det en uppgift'), { label: t('Öppna'), run: () => openDialog({ type: 'task', id: x.id }) })
  }
  const toNote = (i: InboxItem) => {
    const [title, ...rest] = i.text.split('\n')
    put('notes', newNote({ title, body: rest.join('\n').trim() })); patch('inbox', i.id, { processed: true }); toast(t('Sparad som anteckning'))
  }
  return (
    <Page title={t('Inkorg')} sub={t('Fånga nu, sortera sedan.')}>
      <Card className="mb-5" pad={false}>
        <textarea aria-label={t('Ny post i inkorgen')} rows={2} className="plain block resize-none px-4 pt-3.5" placeholder={t('Skriv det du tänker på …')} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); add() } }} />
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5">
          <Tabs label={t('Typ')} value={kind} onChange={setKind} options={(['task', 'idea', 'note'] as const).map((id) => ({ id, label: names[id] }))} />
          <Button kind="primary" disabled={!text.trim()} onClick={add}>{t('Lägg till')}</Button>
        </div>
      </Card>
      <div className="mb-3 flex flex-wrap justify-between gap-2">
        <Tabs label={t('Filter')} value={show} onChange={setShow} options={[{ id: 'open', label: t('Alla'), count: open.length }, { id: 'task', label: t('Uppgifter') }, { id: 'idea', label: t('Idéer') }, { id: 'note', label: t('Anteckningar') }, { id: 'done', label: t('Behandlade') }]} />
        <input data-search className="field sm:!w-56" aria-label={t('Sök i inkorgen')} placeholder={t('Sök i inkorgen')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card pad={false}>
        {!list.length && <Empty icon={InboxIcon} title={q ? t('Inga träffar') : show === 'done' ? t('Inget behandlat ännu') : t('Inkorgen är tom')} text={q ? undefined : t('Skriv ned det som dyker upp, så sorterar du det när du har tid.')} />}
        {list.map((i) => {
          const Icon = icons[i.kind]
          return (
            <div key={i.id} className="border-b border-line px-4 py-3 last:border-0 sm:flex sm:items-start sm:gap-3">
              <div className="flex min-w-0 flex-1 gap-3">
                <span title={names[i.kind]} className="mt-0.5 shrink-0 text-faint"><Icon size={16} strokeWidth={1.75} /></span>
                <div className="min-w-0"><p className={cx('break-words whitespace-pre-wrap', i.processed && 'text-mute')}>{i.text}</p><p className="text-[13px] text-faint">{names[i.kind]}, {relative(dayOf(i.createdAt)).toLowerCase()}</p></div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1 pl-7 sm:mt-0 sm:pl-0">
                {i.processed ? <Button kind="ghost" icon={Undo2} onClick={() => patch('inbox', i.id, { processed: false })}>{t('Tillbaka till inkorgen')}</Button> : (
                  <>
                    <Button kind="ghost" onClick={() => toTask(i)}>{t('Gör till uppgift')}</Button>
                    {i.kind !== 'task' && <Button kind="ghost" onClick={() => toNote(i)}>{t('Spara som anteckning')}</Button>}
                    <label title={t('Flytta till projekt')} className="relative inline-flex size-8 items-center justify-center rounded-lg text-mute hover:bg-hover hover:text-ink pointer-coarse:size-10"><Folder size={16} strokeWidth={1.75} />
                      <select aria-label={t('Flytta till projekt')} className="absolute inset-0 w-full opacity-0" value="" onChange={(e) => e.target.value && toTask(i, e.target.value)}>{projectOptions(projects).map(([v, l]) => <option key={v} value={v}>{v ? l : t('Flytta till projekt')}</option>)}</select>
                    </label>
                    <IconButton icon={CircleCheck} label={t('Markera som behandlad')} onClick={() => patch('inbox', i.id, { processed: true })} />
                  </>
                )}
                <IconButton icon={Trash2} label={t('Radera')} onClick={() => remove('inbox', i.id)} />
              </div>
            </div>
          )
        })}
      </Card>
    </Page>
  )
}
