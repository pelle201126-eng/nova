import { Download, Keyboard, RotateCcw, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { PushSettings } from '../components/push'
import { Button, Card, cx, Field, Page, Select, Toggle } from '../components/ui'
import { disablePush } from '../lib/push'
import { exportBackup, parseBackup } from '../lib/backup'
import { formatDate, today } from '../lib/dates'
import { defaultSettings, defaultWidgets } from '../lib/factory'
import { LANGUAGES, t, type Lang } from '../lib/i18n'
import { emptyData, type Settings as S } from '../lib/types'
import { replaceAll, saveSettings, snapshot, useData } from '../store/data'
import { toast, useUI } from '../store/ui'
import { widgetNames } from './Overview'

const Row = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-3 last:border-0"><div className="min-w-0 flex-1 basis-48"><p>{title}</p>{text && <p className="text-[13px] text-mute">{text}</p>}</div>{children}</div>

export const ACCENTS = () => [['is', t('Is'), '#8fbce0'], ['salvia', t('Salvia'), '#97c2a3'], ['koppar', t('Koppar'), '#dd9f7c'], ['ros', t('Ros'), '#dc98ad'], ['lavendel', t('Lavendel'), '#aaa6e0'], ['grafit', t('Grafit'), '#9a9aa2']] as const

export default function Settings() {
  const s = useData((d) => d.settings), file = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<ReturnType<typeof parseBackup> | null>(null), [wipe, setWipe] = useState(false), [error, setError] = useState('')
  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['Europe/Stockholm', 'UTC']
  const set = (c: Partial<S>) => void saveSettings(c)
  const save = () => {
    const url = URL.createObjectURL(new Blob([exportBackup(snapshot(), s)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: `nova-${today()}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const read = async (f?: File) => {
    setError(''); setPending(null)
    if (!f) return
    try { setPending(parseBackup(await f.text())) } catch (e) {
      const m = (e as Error).message
      setError(m === 'newer' ? t('Filen kommer från en nyare version av NOVA.') : t('Det här är inte en säkerhetskopia från NOVA.'))
    }
  }
  const names = widgetNames(), sel = 'sm:!w-60'
  return (
    <Page title={t('Inställningar')}>
      <div className="mx-auto max-w-[760px] space-y-5">
        <Card title={t('Profil')}><div className="grid gap-3 sm:grid-cols-2"><Field label={t('Namn')}><input className="field" value={s.name} onChange={(e) => set({ name: e.target.value })} /></Field><Field label={t('Roll eller beskrivning')}><input className="field" value={s.role} onChange={(e) => set({ role: e.target.value })} /></Field></div></Card>
        <Card title={t('Utseende')} pad={false}>
          <Row title={t('Tema')}><Select className={sel} label={t('Tema')} value={s.theme} onChange={(theme) => set({ theme })} options={[['dark', t('Mörkt')], ['light', t('Ljust')], ['system', t('Följ systemet')]]} /></Row>
          <Row title={t('Accentfärg')}><div className="flex gap-2.5">{ACCENTS().map(([id, label, c]) => <button key={id} type="button" title={label} aria-label={label} aria-pressed={s.accent === id} onClick={() => set({ accent: id })} className={cx('size-7 rounded-full border-4 border-panel outline-2', s.accent === id ? 'outline-ink' : 'outline-transparent')} style={{ background: c }} />)}</div></Row>
        </Card>
        <Card title={t('Språk och tid')} pad={false}>
          <Row title={t('Språk')}><Select<Lang> className={sel} label={t('Språk')} value={s.lang} onChange={(lang) => set({ lang })} options={Object.entries(LANGUAGES) as [Lang, string][]} /></Row>
          <Row title={t('Tidszon')} text={t('Avgör när en ny dag börjar.')}><Select className={sel} label={t('Tidszon')} value={s.timezone} onChange={(timezone) => set({ timezone })} options={[['auto', t('Enhetens tidszon')], ...zones.map((z) => [z, z.replaceAll('_', ' ')] as const)]} /></Row>
          <Row title={t('Datumformat')} text={t('Exempel: {x}', { x: formatDate('2026-03-07') })}><Select className={sel} label={t('Datumformat')} value={s.dateFormat} onChange={(dateFormat) => set({ dateFormat })} options={[['long', t('7 mars 2026')], ['iso', '2026-03-07'], ['numeric', '7/3 2026']]} /></Row>
          <Row title={t('Veckans första dag')}><Select className={sel} label={t('Veckans första dag')} value={String(s.weekStart) as '0' | '1'} onChange={(v) => set({ weekStart: +v as 0 | 1 })} options={[['0', t('Måndag')], ['1', t('Söndag')]]} /></Row>
        </Card>
        <PushSettings />
        <Card title={t('Notiser i appen')} pad={false}>
          {([['deadline', t('Deadlines'), t('När en uppgift ska vara klar idag eller imorgon, eller är försenad.')], ['project', t('Projekt'), t('Vid 25, 50, 75 och 100 procent.')], ['goal', t('Mål'), t('Vid 25, 50, 75 och 100 procent.')], ['habit', t('Vanor'), t('Vid den tid du har valt för vanan.')]] as const).map(([k, title, text]) => <Row key={k} title={title} text={text}><Toggle label={title} on={s.notify[k]} onChange={(v) => set({ notify: { ...s.notify, [k]: v } })} /></Row>)}
          <p className="px-4 py-3 text-[13px] text-faint">{t('Syns under klockan i menyn.')}</p>
        </Card>
        <Card title={t('Översikten')} pad={false} action={<Button kind="ghost" icon={RotateCcw} className="-mr-2" onClick={() => set({ widgets: defaultWidgets() })}>{t('Återställ')}</Button>}>{s.widgets.map((w) => <Row key={w.id} title={names[w.id]}><Toggle label={names[w.id]} on={w.visible} onChange={(visible) => set({ widgets: s.widgets.map((x) => (x.id === w.id ? { ...x, visible } : x)) })} /></Row>)}</Card>
        <Card title={t('Kortkommandon')} pad={false}><Row title={t('Styr NOVA med tangentbordet')}><Button icon={Keyboard} onClick={() => useUI.setState({ help: true })}>{t('Visa alla')}</Button></Row></Card>
        <Card title={t('Dina data')} pad={false}>
          <Row title={t('Exportera')} text={t('Dina data ligger i den här webbläsaren. Spara en kopia ibland.')}><Button icon={Download} onClick={save}>{t('Ladda ned kopia')}</Button></Row>
          <Row title={t('Importera')} text={t('Ersätter allt som finns i NOVA nu.')}><Button icon={Upload} onClick={() => file.current!.click()}>{t('Välj fil')}</Button><input ref={file} type="file" accept="application/json,.json" aria-label={t('Välj fil')} className="hidden" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} /></Row>
          {error && <p role="alert" className="border-b border-line px-4 py-3 text-danger">{error}</p>}
          {pending && <Row title={t('Ersätta allt med innehållet i filen?')} text={t('{a} uppgifter, {b} projekt, {c} mål och {d} anteckningar.', { a: pending.data.tasks.length, b: pending.data.projects.length, c: pending.data.goals.length, d: pending.data.notes.length })}><span className="flex gap-2"><Button kind="ghost" onClick={() => setPending(null)}>{t('Avbryt')}</Button><Button kind="primary" onClick={async () => { await replaceAll(pending.data, { ...pending.settings, onboarded: true }); setPending(null); toast(t('Importen är klar')) }}>{t('Ersätt')}</Button></span></Row>}
          <Row title={wipe ? t('Radera allt? Det går inte att ångra.') : t('Återställ NOVA')} text={wipe ? undefined : t('Tar bort allt innehåll och alla inställningar.')}>
            {wipe ? <span className="flex gap-2"><Button kind="ghost" onClick={() => setWipe(false)}>{t('Avbryt')}</Button><Button kind="danger" icon={Trash2} className="border border-line" onClick={async () => { await disablePush().catch((e) => console.warn(e)); await replaceAll(emptyData(), defaultSettings()) }}>{t('Radera allt')}</Button></span> : <Button kind="danger" icon={Trash2} onClick={() => setWipe(true)}>{t('Återställ')}</Button>}
          </Row>
        </Card>
      </div>
    </Page>
  )
}
