import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Dialogs } from './components/dialogs'
import { MobileNav, NoticePanel, Sidebar } from './components/nav'
import { Palette } from './components/palette'
import { Onboarding, Shortcuts, Toasts } from './components/shell'
import { Button } from './components/ui'
import { t } from './lib/i18n'
import Calendar from './pages/Calendar'
import Focus from './pages/Focus'
import GoalDetail from './pages/GoalDetail'
import Goals from './pages/Goals'
import Habits from './pages/Habits'
import Inbox from './pages/Inbox'
import Notes from './pages/Notes'
import Overview from './pages/Overview'
import ProjectDetail from './pages/ProjectDetail'
import Projects from './pages/Projects'
import Settings from './pages/Settings'
import Tasks from './pages/Tasks'
import { startSync, useData } from './store/data'
import { tick } from './store/focus'

const Analytics = lazy(() => import('./pages/Analytics'))

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="p-8"><h1 className="text-xl font-semibold">{t('Något gick fel på sidan')}</h1><p className="mt-1 mb-4 text-mute">{t('Dina data är kvar. Ladda om för att fortsätta.')}</p><Button kind="primary" onClick={() => location.reload()}>{t('Ladda om')}</Button></div>
  }
}

function Main() {
  const { pathname } = useLocation()
  return (
    <main key={pathname.split('/')[1]} className="h-full min-w-0 flex-1 overflow-y-auto">
      <Guard key={pathname}>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/tasks/:view?" element={<Tasks />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/goals/:id" element={<GoalDetail />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/habits" element={<Habits />} />
            <Route path="/notes/:id?" element={<Notes />} />
            <Route path="/focus" element={<Focus />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings/:section?" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Guard>
    </main>
  )
}

function useTheme() {
  const { theme, accent, lang } = useData((s) => s.settings)
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)'), el = document.documentElement
    const apply = () => { el.dataset.theme = theme === 'system' ? (dark.matches ? 'dark' : 'light') : theme; el.dataset.accent = accent; el.lang = lang }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [theme, accent, lang])
}

export function App() {
  const { ready, settings } = useData()
  useTheme()
  useEffect(() => startSync(), [])
  useEffect(() => { const i = setInterval(tick, 1000); tick(); return () => clearInterval(i) }, [])
  if (!ready) return null
  if (!settings.onboarded) return <><Onboarding /><Toasts /></>
  return (
    <HashRouter key={settings.lang}>
      <div className="flex h-full"><Sidebar /><Main /></div>
      <MobileNav />
      <NoticePanel /><Palette /><Dialogs /><Shortcuts /><Toasts />
    </HashRouter>
  )
}
