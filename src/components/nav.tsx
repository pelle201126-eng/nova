import { Bell, CalendarDays, ChartNoAxesColumn, CheckCheck, CircleCheck, Flame, Folder, House, Inbox, Menu, NotebookPen, Plus, Search, Settings, Target, Timer, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { dayOf, relative } from '../lib/dates'
import { t } from '../lib/i18n'
import { put, useData } from '../store/data'
import { remaining, useFocus } from '../store/focus'
import { openDialog, useUI } from '../store/ui'
import { Button, cx, Empty, IconButton, Logo, Modal } from './ui'

export interface NavItem { to: string; label: string; icon: LucideIcon; key: string }
export const navItems = (): NavItem[] => [
  { to: '/', label: t('Översikt'), icon: House, key: 'o' },
  { to: '/inbox', label: t('Inkorg'), icon: Inbox, key: 'i' },
  { to: '/tasks', label: t('Mina uppgifter'), icon: CircleCheck, key: 'u' },
  { to: '/projects', label: t('Projekt'), icon: Folder, key: 'p' },
  { to: '/goals', label: t('Mål'), icon: Target, key: 'm' },
  { to: '/calendar', label: t('Kalender'), icon: CalendarDays, key: 'k' },
  { to: '/habits', label: t('Vanor'), icon: Flame, key: 'v' },
  { to: '/notes', label: t('Anteckningar'), icon: NotebookPen, key: 'a' },
  { to: '/focus', label: t('Fokus'), icon: Timer, key: 'f' },
  { to: '/analytics', label: t('Analys'), icon: ChartNoAxesColumn, key: 's' },
]

const row = 'flex h-8 items-center gap-2.5 rounded-lg px-2.5 transition pointer-coarse:h-11'

export function FocusClock() {
  const s = useFocus(), focus = useData((d) => d.settings.focus)
  const [, force] = useState(0)
  useEffect(() => {
    if (s.endsAt === null) return
    const i = setInterval(() => force((n) => n + 1), 1000)
    return () => clearInterval(i)
  }, [s.endsAt])
  const sec = Math.ceil(remaining(s, focus) / 1000)
  return <span className="tabular-nums">{String(Math.floor(sec / 60)).padStart(2, '0')}:{String(sec % 60).padStart(2, '0')}</span>
}

function SidebarBody() {
  const inbox = useData((s) => s.inbox.filter((i) => !i.processed).length)
  const unread = useData((s) => s.notices.filter((n) => !n.read).length)
  const settings = useData((s) => s.settings)
  const running = useFocus((s) => s.startedAt !== null)
  const close = () => useUI.setState({ menu: false })
  const link = ({ isActive }: { isActive: boolean }) => cx(row, isActive ? 'bg-hover text-ink' : 'text-mute hover:bg-hover hover:text-ink')
  return (
    <div className="flex h-full flex-col bg-side p-3">
      <div className="mb-3 flex items-center justify-between pl-2">
        <span className="flex items-center gap-2 font-semibold tracking-wide"><span className="text-accent"><Logo size={18} /></span>NOVA</span>
        <span className="flex">
          <span className="relative">
            <IconButton icon={Bell} label={unread ? t('Notiser, {n} olästa', { n: unread }) : t('Notiser')} onClick={() => useUI.setState({ notices: true, menu: false })} />
            {unread > 0 && <span className="pointer-events-none absolute top-1.5 right-1.5 size-2 rounded-full bg-accent" />}
          </span>
          <IconButton icon={X} label={t('Stäng menyn')} className="md:hidden" onClick={close} />
        </span>
      </div>
      <button type="button" onClick={() => useUI.setState({ palette: true, menu: false })} className="mb-3 flex h-8 items-center gap-2 rounded-lg border border-line px-2.5 text-mute transition hover:border-strong pointer-coarse:h-11">
        <Search size={15} strokeWidth={1.75} /><span className="flex-1 text-left">{t('Sök')}</span><kbd className="font-sans text-[12px] text-faint">Ctrl K</kbd>
      </button>
      <nav aria-label={t('Huvudmeny')} className="flex-1 space-y-0.5 overflow-y-auto">
        {navItems().map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={close} className={link}>
            <Icon size={16} strokeWidth={1.75} /><span className="flex-1">{label}</span>
            {to === '/inbox' && inbox > 0 && <span className="text-faint tabular-nums">{inbox}</span>}
            {to === '/focus' && running && <span className="text-accent"><FocusClock /></span>}
          </NavLink>
        ))}
      </nav>
      <div className="mt-2 space-y-0.5 border-t border-line pt-2">
        <NavLink to="/settings" end onClick={close} className={link}><Settings size={16} strokeWidth={1.75} />{t('Inställningar')}</NavLink>
        <NavLink to="/settings/profile" onClick={close} className={cx(row, 'h-11 text-mute hover:bg-hover')}>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-hover font-medium text-ink">{(settings.name || 'N')[0].toUpperCase()}</span>
          <span className="min-w-0 leading-tight"><span className="block truncate text-ink">{settings.name || t('Min profil')}</span>{settings.role && <span className="block truncate text-[13px]">{settings.role}</span>}</span>
        </NavLink>
      </div>
    </div>
  )
}

export function Sidebar() {
  const menu = useUI((s) => s.menu)
  return (
    <>
      <aside className="hidden w-60 shrink-0 border-r border-line md:block"><SidebarBody /></aside>
      {menu && <Modal label={t('Meny')} onClose={() => useUI.setState({ menu: false })} className="!mx-0 !mt-0 !h-dvh !max-h-none !w-[290px] !rounded-none"><SidebarBody /></Modal>}
    </>
  )
}

export function MobileNav() {
  const unread = useData((s) => s.notices.some((n) => !n.read))
  const tab = ({ isActive }: { isActive: boolean }) => cx('flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[12px]', isActive ? 'text-ink' : 'text-faint')
  const by = (to: string) => navItems().find((n) => n.to === to)!
  const item = (to: string, label = by(to).label) => { const I = by(to).icon; return <NavLink to={to} end={to === '/'} className={tab}><I size={19} strokeWidth={1.75} />{label}</NavLink> }
  return (
    <nav aria-label={t('Mobilmeny')} className="fixed inset-x-0 bottom-0 z-20 flex items-center border-t border-line bg-side pb-[env(safe-area-inset-bottom)] md:hidden">
      {item('/')}
      {item('/tasks', t('Uppgifter'))}
      <button type="button" aria-label={t('Ny uppgift')} onClick={() => openDialog({ type: 'task' })} className="mx-2 flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent"><Plus size={20} /></button>
      {item('/habits')}
      <button type="button" onClick={() => useUI.setState({ menu: true })} className={tab({ isActive: false })}><span className="relative"><Menu size={19} strokeWidth={1.75} />{unread && <span className="absolute -top-0.5 -right-1 size-2 rounded-full bg-accent" />}</span>{t('Meny')}</button>
    </nav>
  )
}

const noticeIcon = { deadline: CalendarDays, project: Folder, goal: Target, habit: Flame }

export function NoticePanel() {
  const open = useUI((s) => s.notices), notices = useData((s) => s.notices)
  const go = useNavigate(), { pathname } = useLocation()
  const close = () => useUI.setState({ notices: false })
  useEffect(close, [pathname])
  if (!open) return null
  const sorted = [...notices].sort((a, b) => b.createdAt - a.createdAt)
  const unread = sorted.filter((n) => !n.read)
  return (
    <Modal side label={t('Notiser')} onClose={close}>
      <div className="flex h-full flex-col">
        <div className="flex h-13 shrink-0 items-center gap-1 border-b border-line pr-2.5 pl-5">
          <h2 className="flex-1 font-medium">{t('Notiser')}</h2>
          {unread.length > 0 && <Button kind="ghost" icon={CheckCheck} onClick={() => put('notices', ...unread.map((n) => ({ ...n, read: true })))}>{t('Markera alla som lästa')}</Button>}
          <IconButton icon={X} label={t('Stäng')} onClick={close} />
        </div>
        <div className="flex-1 overflow-y-auto">
          {!sorted.length && <Empty icon={Bell} title={t('Inga notiser')} text={t('Här syns deadlines, delmål och påminnelser.')} />}
          {sorted.map((n) => {
            const Icon = noticeIcon[n.kind] ?? Bell
            return (
              <div key={n.id} className="flex items-center border-b border-line pr-3 hover:bg-raised">
                <button type="button" className="flex min-w-0 flex-1 gap-3 py-3 pl-5 text-left" onClick={() => { put('notices', { ...n, read: true }); close(); go(n.link) }}>
                  <Icon size={16} strokeWidth={1.75} className={cx('mt-0.5 shrink-0', n.read ? 'text-faint' : 'text-accent')} />
                  <span className="min-w-0"><span className={cx('block', n.read && 'text-mute')}>{n.title}</span><span className="block truncate text-mute">{n.body}</span><span className="text-[13px] text-faint">{relative(dayOf(n.createdAt))}</span></span>
                </button>
                <Button kind="ghost" onClick={() => put('notices', { ...n, read: !n.read })}>{n.read ? t('Oläst') : t('Läst')}</Button>
              </div>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}
