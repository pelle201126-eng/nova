import { BellRing } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { t } from '../lib/i18n'
import { disablePush, enablePush, pushState, testPush } from '../lib/push'
import type { PushPrefs } from '../lib/types'
import { saveSettings, useData } from '../store/data'
import { toast } from '../store/ui'
import { Button, Card, Select, Toggle } from './ui'

const Row = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-3 last:border-0"><div className="min-w-0 flex-1 basis-48"><p>{title}</p>{text && <p className="text-[13px] text-mute">{text}</p>}</div>{children}</div>
const Time = ({ value, label, onChange }: { value: string; label: string; onChange: (v: string) => void }) => <input type="time" aria-label={label} className="field !w-34" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />

export function PushSettings() {
  const data = useData(), p = data.settings.push
  const [state, setState] = useState(pushState), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const set = (c: Partial<PushPrefs>) => void saveSettings({ push: { ...p, ...c } })
  const run = async (job: () => Promise<unknown>, done?: string) => {
    setBusy(true); setError('')
    try { await job(); if (done) toast(done) } catch (e) { console.warn(e); setError(t('Det gick inte att nå notisservern. Försök igen om en stund.')) }
    setState(pushState()); setBusy(false)
  }
  const samples = { kind: t('"Dags för Läsa. En liten stund räcker."'), cheer: t('"Nu kör vi: Läsa! Du är en bock ifrån en bättre dag."'), sassy: t('"Läsa har frågat efter dig. Jag sa att du var på väg."') }
  return (
    <Card title={t('Pushnotiser')} pad={false}>
      {state === 'install' ? (
        <div className="p-4"><p>{t('Lägg NOVA på hemskärmen först')}</p><p className="mt-1 text-mute">{t('På iPhone fungerar pushnotiser bara i appen på hemskärmen. Tryck på delaknappen i Safari, välj "Lägg till på hemskärmen" och öppna NOVA därifrån.')}</p><p className="mt-2 text-mute">{t('Appen på hemskärmen börjar tom. Ladda ned en kopia under Dina data här och importera den där.')}</p></div>
      ) : state === 'unsupported' ? <p className="p-4 text-mute">{t('Den här webbläsaren stöder inte pushnotiser.')}</p> : (
        <>
          <Row title={t('Påminn mig även när NOVA är stängd')} text={state === 'blocked' ? t('Notiser är blockerade för sidan. Tillåt dem i webbläsarens inställningar och ladda om.') : t('När det är på sparar notisservern vanornas namn, tider och genomförda dagar. Stänger du av raderas de.')}>
            {state !== 'blocked' && <Toggle label={t('Pushnotiser')} on={state === 'on'} onChange={(v) => { if (!busy) void run(() => (v ? enablePush(data) : disablePush()), v ? undefined : t('Notiserna är av och servern är tömd')) }} />}
          </Row>
          {error && <p role="alert" className="border-b border-line px-4 py-3 text-danger">{error}</p>}
          {state === 'on' && (
            <>
              <Row title={t('Ton')} text={samples[p.tone]}><Select className="sm:!w-60" label={t('Ton')} value={p.tone} onChange={(tone) => set({ tone })} options={[['kind', t('Snäll')], ['cheer', t('Peppande')], ['sassy', t('Retsam')]]} /></Row>
              <Row title={t('Påminnelse')} text={t('Gäller vanor som inte har en egen tid.')}><Time label={t('Påminnelse')} value={p.time} onChange={(time) => set({ time })} /></Row>
              <Row title={t('Skicka bara mellan')}><span className="flex items-center gap-2"><Time label={t('Från')} value={p.from} onChange={(from) => set({ from })} />{t('och')}<Time label={t('Till')} value={p.to} onChange={(to) => set({ to })} /></span></Row>
              <Row title={t('Högst per dag')}><Select className="!w-20" label={t('Högst per dag')} value={String(p.max)} onChange={(v) => set({ max: +v })} options={['1', '2', '3', '4', '5'].map((n) => [n, n] as const)} /></Row>
              <Row title={t('Rädda sviten')} text={t('På kvällen, om en svit på minst två dagar är på väg att brytas.')}><Toggle label={t('Rädda sviten')} on={p.streak} onChange={(streak) => set({ streak })} /></Row>
              <Row title={t('Fira milstolpar')} text={t('Morgonen efter 7, 14, 30 dagar och så vidare.')}><Toggle label={t('Fira milstolpar')} on={p.milestones} onChange={(milestones) => set({ milestones })} /></Row>
              <Row title={t('När jag har varit borta')} text={t('Efter 3 och 7 dagar. Efter två veckor blir det tyst.')}><Toggle label={t('När jag har varit borta')} on={p.comeback} onChange={(comeback) => set({ comeback })} /></Row>
              <Row title={t('Testa')}><Button icon={BellRing} disabled={busy} onClick={() => run(testPush, t('Testnotisen är skickad'))}>{t('Skicka en testnotis')}</Button></Row>
            </>
          )}
        </>
      )}
    </Card>
  )
}
