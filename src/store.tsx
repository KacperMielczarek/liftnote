import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AppData } from './types'
import { loadData, saveData } from './lib/storage'

// Jedno miejsce na stan całej aplikacji.
// Każda zmiana danych od razu zapisuje się w localStorage.

interface Store {
  data: AppData
  update: (change: (draft: AppData) => AppData) => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)

  useEffect(() => {
    saveData(data)
  }, [data])

  // motyw: dodajemy klasę "dark" do <html>, Tailwind robi resztę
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

  return <StoreContext.Provider value={{ data, update: setData }}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore musi być użyty wewnątrz StoreProvider')
  return store
}
