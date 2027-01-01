import { Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Empty, Page, Ring, Select, Tabs } from '../components/ui'
import { relative } from '../lib/dates'
import { t } from '../lib/i18n'
import { goalCategoryLabel, goalStatusLabel } from '../lib/labels'
import { goalProgress, goalProjects } from '../lib/progress'
import { useData } from '../store/data'
import { openDialog } from '../store/ui'

export default function Goals() {
  const d = useData(), [show, setShow] = useState<'all' | 'short' | 'long' | 'done'>('all'), [cat, setCat] = useState('')
  const list = d.goals.filter((g) => (show === 'done' ? g.status === 'done' : g.status !== 'done' && (show === 'all' || g.horizon === show)) && (!cat || g.category === cat)).sort((a, b) => (a.end ?? '9').localeCompare(b.end ?? '9'))
  const cats = [...new Set(d.goals.map((g) => g.category))]
  const add = <Button kind="primary" icon={Plus} onClick={() => openDialog({ type: 'goal' })}>{t('Nytt mål')}</Button>
  return (
    <Page title={t('Mål')} sub={t('Det du jobbar mot, på kort och lång sikt.')} actions={add}>
      <div className="mb-4 flex flex-wrap justify-between gap-2">
        <Tabs label={t('Filter')} value={show} onChange={setShow} options={[{ id: 'all', label: t('Pågående') }, { id: 'short', label: t('Kortsiktiga') }, { id: 'long', label: t('Långsiktiga') }, { id: 'done', label: t('Uppnådda') }]} />
        {cats.length > 1 && <Select className="sm:!w-52" label={t('Kategori')} value={cat} onChange={setCat} options={[['', t('Alla kategorier')], ...cats.map((c) => [c, goalCategoryLabel(c)] as const)]} />}
      </div>
      {!list.length && <Card pad={false}><Empty icon={Target} title={d.goals.length ? t('Inga mål här') : t('Inga mål ännu')} text={t('Sätt ett mål och mät det med ett värde, med delmål eller med dina projekt.')} action={d.goals.length ? undefined : add} /></Card>}
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((g) => {
          const v = goalProgress(g, d), ps = goalProjects(g, d.projects).length
          return (
            <Link key={g.id} to={g.id} className="card flex items-center gap-5 p-5 transition hover:border-strong">
              <Ring value={v} size={84} stroke={6}><span className="font-semibold">{v} %</span></Ring>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-mute">{goalCategoryLabel(g.category)}{g.status !== 'active' && `, ${goalStatusLabel(g.status).toLowerCase()}`}</span>
                <span className="block text-[15px] font-medium">{g.title}</span>
                <span className="mt-1 block text-mute">{g.measure === 'value' ? `${g.current} / ${g.target} ${g.unit}` : g.measure === 'milestones' ? t('{a} av {b} delmål', { a: g.milestones.filter((m) => m.done).length, b: g.milestones.length }) : ps === 1 ? t('1 kopplat projekt') : t('{n} kopplade projekt', { n: ps })}</span>
                {g.end && <span className="block text-[13px] text-faint">{t('Slut: {x}', { x: relative(g.end) })}</span>}
              </span>
            </Link>
          )
        })}
      </div>
    </Page>
  )
}
