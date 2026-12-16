import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { MotionConfig } from 'motion/react'
import './index.css'
import App from './App.tsx'
import { StoreProvider } from './store.tsx'

// Service worker: zapisuje pliki aplikacji w pamięci telefonu, więc działa offline
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <App />
      </StoreProvider>
    </MotionConfig>
  </StrictMode>,
)
