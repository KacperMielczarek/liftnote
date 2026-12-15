import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import type { AppData } from './types'
import { loadData, saveData } from './lib/storage'
import { emptyData } from './lib/sampleData'
import { cloudEnabled, supabase } from './lib/supabase'
import { fetchRemote, hasUserContent, mergeData, pushRemote } from './lib/sync'

// Jedno miejsce na stan całej aplikacji.
// Każda zmiana danych od razu zapisuje się w localStorage (działa offline),
// a po zalogowaniu dodatkowo wysyła się do chmury (Supabase).

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline' | 'error'

export interface AuthState {
  ready: boolean // sprawdziliśmy już, czy ktoś jest zalogowany
  user: User | null
  guest: boolean // użytkownik wybrał „bez konta”
  recovery: boolean // wszedł z linku resetu hasła
  sync: SyncStatus
}

interface Store {
  data: AppData
  update: (change: (draft: AppData) => AppData) => void
  auth: AuthState
  continueAsGuest: () => void
  leaveGuest: () => void
  signOut: () => Promise<void>
  finishRecovery: () => void
  syncNow: () => void
}

const StoreContext = createContext<Store | null>(null)

const GUEST = 'liftnote:guest'
const OWNER = 'liftnote:owner' // id użytkownika, do którego należą dane w localStorage
const DIRTY = 'liftnote:dirty' // są lokalne zmiany jeszcze niewysłane do chmury
const PUSH_DELAY = 1200

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(!cloudEnabled)
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST) === '1')
  const [recovery, setRecovery] = useState(false)
  const [sync, setSync] = useState<SyncStatus>('off')

  const userId = user?.id
  const dataRef = useRef(data)
  const dirty = useRef(localStorage.getItem(DIRTY) === '1')
  const editVersion = useRef(0)
  const lastSynced = useRef(0)
  const initialDone = useRef(false)
  const busy = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    dataRef.current = data
    saveData(data)
  }, [data])

  // --- logowanie -----------------------------------------------------------
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setAuthReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const setDirty = (value: boolean) => {
    dirty.current = value
    if (value) localStorage.setItem(DIRTY, '1')
    else localStorage.removeItem(DIRTY)
  }

  // --- synchronizacja ------------------------------------------------------
  const push = useCallback(async () => {
    if (!userId || !initialDone.current) return
    if (!navigator.onLine) return setSync('offline')
    const version = editVersion.current
    setSync('syncing')
    try {
      lastSynced.current = await pushRemote(userId, dataRef.current)
      if (version === editVersion.current) setDirty(false)
      setSync(dirty.current ? 'syncing' : 'synced')
    } catch {
      setSync(navigator.onLine ? 'error' : 'offline')
    }
  }, [userId])

  /** Uzgadnia dane lokalne z chmurą: przy logowaniu, po powrocie do aplikacji i po odzyskaniu sieci. */
  const reconcile = useCallback(async () => {
    if (!userId || busy.current) return
    if (!navigator.onLine) return setSync('offline')
    busy.current = true
    try {
      if (initialDone.current && dirty.current) {
        await push()
        return
      }
      setSync('syncing')
      const remote = await fetchRemote(userId)
      const local = dataRef.current

      if (!initialDone.current) {
        const owner = localStorage.getItem(OWNER)
        let next = local
        let needPush = false
        if (!remote) needPush = true
        else if (owner === userId) {
          if (dirty.current) needPush = true
          else next = remote.data
        } else if (hasUserContent(local)) {
          next = mergeData(local, remote.data)
          needPush = true
        } else next = remote.data

        localStorage.setItem(OWNER, userId)
        dataRef.current = next
        setData(next)
        initialDone.current = true
        if (needPush) {
          setDirty(true)
          await push()
        } else {
          lastSynced.current = remote?.updatedAt ?? 0
          setSync('synced')
        }
        return
      }

      if (remote && remote.updatedAt > lastSynced.current && !dirty.current) {
        lastSynced.current = remote.updatedAt
        dataRef.current = remote.data
        setData(remote.data)
      }
      setSync('synced')
    } catch {
      setSync(navigator.onLine ? 'error' : 'offline')
    } finally {
      busy.current = false
    }
  }, [userId, push])

  useEffect(() => {
    initialDone.current = false
    if (!userId) {
      setSync('off')
      return
    }
    reconcile()
    const onVisible = () => document.visibilityState === 'visible' && reconcile()
    const onOffline = () => setSync('offline')
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', reconcile)
    window.addEventListener('offline', onOffline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', reconcile)
      window.removeEventListener('offline', onOffline)
    }
  }, [userId, reconcile])

  const update = useCallback(
    (change: (draft: AppData) => AppData) => {
      setData(change)
      if (!userId) return
      editVersion.current++
      setDirty(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(push, PUSH_DELAY)
    },
    [userId, push],
  )

  // --- akcje konta ---------------------------------------------------------
  const continueAsGuest = () => {
    localStorage.setItem(GUEST, '1')
    setGuest(true)
  }

  const leaveGuest = () => {
    localStorage.removeItem(GUEST)
    setGuest(false)
  }

  const signOut = async () => {
    clearTimeout(timer.current)
    if (dirty.current) await push()
    await supabase?.auth.signOut()
    // dane zostają na koncie; z telefonu je czyścimy, żeby nie zobaczył ich ktoś inny
    localStorage.removeItem(OWNER)
    setDirty(false)
    leaveGuest()
    setData(emptyData())
  }

  // --- motyw: dodajemy klasę "dark" do <html>, Tailwind robi resztę ---------
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = data.settings.theme === 'dark' || (data.settings.theme === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b0b0f' : '#f6f6f3')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [data.settings.theme])

  const auth: AuthState = { ready: authReady, user, guest, recovery, sync }

  return (
    <StoreContext.Provider
      value={{
        data,
        update,
        auth,
        continueAsGuest,
        leaveGuest,
        signOut,
        finishRecovery: () => setRecovery(false),
        syncNow: reconcile,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore musi być użyty wewnątrz StoreProvider')
  return store
}
