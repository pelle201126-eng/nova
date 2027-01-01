import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { emptyData } from '../lib/types'
import { newNote } from '../lib/factory'
import { t } from '../lib/i18n'
import { sampleData } from '../lib/sample'
import { put, replaceAll, useData } from '../store/data'
import { dismissToast, openDialog, useUI } from '../store/ui'
import { navItems } from './nav'
import { Button, Field, Logo, Modal } from './ui'

export function Toasts() {
  const toasts = useUI((s) => s.toasts)
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
      {toasts.map((x) => (
        <div key={x.id} className="rise pointer-events-auto flex items-center gap-3 rounded-lg border border-strong bg-raised py-2 pr-2 pl-4 shadow-lg shadow-black/30">
          <span className="py-1 pr-2">{x.text}</span>
          {x.action && <Button kind="ghost" className="text-accent" onClick={() => { x.action!.run(); dismissToast(x.id) }}>{x.action.label}</Button>}
        </div>
      ))}
    </div>
  )
}

export function Shortcuts() {
  const go = useNavigate(), help = useUI((s) => s.help)
  useEffect(() => {
    let g = 0
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!useUI.getState().dialog) useUI.setState((s) => ({ palette: !s.palette }))
        return
      }
      const el = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest('input,textarea,select,dialog')) return
      const k = e.key.toLowerCase()
      if (Date.now() - g < 1200) {
        g = 0
        const hit = navItems().find((n) => n.key === k)
        if (hit) { e.preventDefault(); go(hit.to) }
        return
      }
      if (k === 'g') g = Date.now()
      else if (k === 'c') { e.preventDefault(); openDialog({ type: 'task' }) }
      else if (k === 'n') { e.preventDefault(); const n = newNote(); put('notes', n); go('/notes/' + n.id) }
      else if (k === '/') { const s = document.querySelector<HTMLInputElement>('[data-search]'); if (s) { e.preventDefault(); s.focus() } }
      else if (k === '?') useUI.setState({ help: true })
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [go])
  if (!help) return null
  const rows = [['Ctrl K', t('Sök och kommandon')], ['C', t('Ny uppgift')], ['N', t('Ny anteckning')], ['/', t('Sök på sidan')], ['Ctrl Enter', t('Spara i en dialog')], ['?', t('Visa kortkommandon')], ...navItems().map((n) => [`G ${n.key.toUpperCase()}`, n.label])]
  return (
    <Modal label={t('Kortkommandon')} onClose={() => useUI.setState({ help: false })}>
      <h2 className="border-b border-line px-5 py-3.5 font-medium">{t('Kortkommandon')}</h2>
      <dl className="grid gap-x-8 p-5 sm:grid-cols-2">{rows.map(([k, l]) => <div key={k} className="flex justify-between py-1.5"><dt className="text-mute">{l}</dt><dd><kbd className="rounded border border-line bg-raised px-1.5 py-0.5 font-sans text-[13px]">{k}</kbd></dd></div>)}</dl>
    </Modal>
  )
}

export function Onboarding() {
  const settings = useData((s) => s.settings)
  const [name, setName] = useState('')
  const begin = (sample: boolean) => {
    location.hash = '#/'
    return replaceAll(sample ? sampleData() : emptyData(), { ...settings, name: name.trim(), onboarded: true })
  }
  return (
    <main className="flex h-full items-center justify-center overflow-y-auto p-5">
      <form className="rise w-full max-w-sm" onSubmit={(e) => { e.preventDefault(); begin(false) }}>
        <span className="text-accent"><Logo size={34} /></span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t('Välkommen till NOVA')}</h1>
        <p className="mt-2 mb-6 text-mute">{t('Uppgifter, projekt, mål, vanor och fokus på ett ställe. Allt sparas i den här webbläsaren. Inget skickas iväg om du inte slår på pushnotiser.')}</p>
        <Field label={t('Vad heter du?')}><input autoFocus className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" /></Field>
        <div className="mt-4 grid gap-2">
          <Button kind="primary" type="submit" className="h-10">{t('Börja med ett tomt NOVA')}</Button>
          <Button className="h-10" onClick={() => begin(true)}>{t('Utforska med exempeldata')}</Button>
        </div>
        <p className="mt-4 text-[13px] text-faint">{t('Exempeldatan tar du bort under Inställningar när du vill börja på riktigt.')}</p>
      </form>
    </main>
  )
}
