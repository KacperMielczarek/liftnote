import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { useStore } from './store'
import { motion } from 'motion/react'
import { Icon, type IconName } from './components/Icon'
import { RestTimer, type RestState } from './components/RestTimer'
import { WorkoutScreen } from './screens/WorkoutScreen'
import { PlanScreen } from './screens/PlanScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { AuthScreen, NewPasswordScreen } from './screens/AuthScreen'
import { cloudEnabled } from './lib/supabase'

// ekran z wykresami ładujemy dopiero przy wejściu – biblioteka wykresów jest duża
const ProgressScreen = lazy(() => import('./screens/ProgressScreen'))

type Tab = 'workout' | 'plan' | 'history' | 'progress' | 'settings'

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'workout', label: 'Trening', icon: 'dumbbell' },
  { id: 'plan', label: 'Plan', icon: 'list' },
  { id: 'history', label: 'Historia', icon: 'history' },
  { id: 'progress', label: 'Postępy', icon: 'chart' },
  { id: 'settings', label: 'Ustawienia', icon: 'settings' },
]

export default function App() {
  const { data, auth } = useStore()
  // proste przełączanie zakładek bez routera – aplikacja ma 5 ekranów
  const [tab, setTab] = useState<Tab>('workout')
  const [rest, setRest] = useState<RestState | null>(null)
  const onRest = useCallback((r: RestState | null) => setRest(r), [])

  // Zakładki wpisujemy w historię przeglądarki, żeby przycisk „wstecz” w telefonie
  // wracał do poprzedniej zakładki, a nie wychodził z aplikacji.
  useEffect(() => {
    history.replaceState({ tab: 'workout' }, '')
    const onPop = (e: PopStateEvent) => {
      const t = e.state?.tab as Tab | undefined
      if (t) {
        setTab(t)
        window.scrollTo(0, 0)
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const go = (t: Tab) => {
    if (t !== tab) history.pushState({ tab: t }, '')
    setTab(t)
    window.scrollTo(0, 0)
  }

  // logowanie: dopóki nie wiemy, czy ktoś jest zalogowany, pokazujemy pusty ekran
  if (cloudEnabled) {
    if (!auth.ready) return <div className="min-h-dvh" />
    if (auth.recovery) return <NewPasswordScreen />
    if (!auth.user && !auth.guest) return <AuthScreen />
  }

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pt-[env(safe-area-inset-top)]">
      <main key={tab} className="animate-rise pt-3">
        {tab === 'workout' && <WorkoutScreen onRest={onRest} />}
        {tab === 'plan' && <PlanScreen />}
        {tab === 'history' && <HistoryScreen />}
        {tab === 'progress' && (
          <Suspense fallback={null}>
            <ProgressScreen />
          </Suspense>
        )}
        {tab === 'settings' && <SettingsScreen />}
      </main>

      <RestTimer rest={rest} sound={data.settings.sound} onChange={onRest} />

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg">
        <div className="mx-auto grid h-[4.5rem] max-w-lg grid-cols-5">
          {TABS.map((t) => {
            const selected = tab === t.id
            const live = t.id === 'workout' && data.active && !selected
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={selected ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-wide ${selected ? 'text-ink' : 'text-muted'}`}
              >
                {selected && (
                  <motion.span layoutId="nav-indicator" transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-x-5 top-0 h-[3px] bg-accent" />
                )}
                <Icon name={t.icon} className="size-6" />
                {t.label}
                {live && <span className="absolute right-1/4 top-2.5 size-2.5 rounded-full bg-accent ring-2 ring-bg" />}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
