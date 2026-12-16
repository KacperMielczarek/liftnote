import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from './Icon'
import { formatClock } from '../lib/format'

export interface RestState {
  endAt: number // kiedy przerwa się kończy (ms)
  total: number // długość przerwy w sekundach (do paska postępu)
}

// Krótki sygnał dźwiękowy z Web Audio – bez plików mp3.
let audioCtx: AudioContext | null = null
export function unlockAudio() {
  // przeglądarki pozwalają na dźwięk dopiero po geście użytkownika,
  // więc tworzymy kontekst przy stuknięciu w "✓"
  audioCtx ??= new AudioContext()
}
function beep() {
  if (!audioCtx) return
  for (const [i, freq] of [880, 1175].entries()) {
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime + i * 0.18)
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.18 + 0.15)
    osc.connect(gain).connect(audioCtx.destination)
    osc.start(audioCtx.currentTime + i * 0.18)
    osc.stop(audioCtx.currentTime + i * 0.18 + 0.16)
  }
}

/**
 * Pasek z odliczaniem przerwy. Liczymy od znacznika czasu końca,
 * a nie przez odejmowanie sekund – dzięki temu timer jest dokładny
 * nawet gdy telefon wygasi ekran albo karta jest w tle.
 */
export function RestTimer({
  rest,
  sound,
  onChange,
}: {
  rest: RestState | null
  sound: boolean
  onChange: (rest: RestState | null) => void
}) {
  const [now, setNow] = useState(() => Date.now())
  const firedFor = useRef<number | null>(null)

  useEffect(() => {
    if (!rest) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [rest])

  // podczas animacji wyjścia `rest` jest już null – pamiętamy ostatnią wartość
  const last = useRef<RestState | null>(null)
  if (rest) last.current = rest
  const shown = rest ?? last.current
  const left = shown ? (shown.endAt - now) / 1000 : 0

  // koniec przerwy: wibracja + dźwięk, tylko raz
  useEffect(() => {
    if (!rest || left > 0 || firedFor.current === rest.endAt) return
    firedFor.current = rest.endAt
    navigator.vibrate?.([300, 120, 300])
    if (sound) beep()
    const id = setTimeout(() => onChange(null), 4000)
    return () => clearTimeout(id)
  }, [rest, left, sound, onChange])

  const finished = left <= 0
  const progress = shown ? Math.min(1, Math.max(0, 1 - left / shown.total)) : 0
  const shift = (sec: number) => rest && onChange({ endAt: Math.max(Date.now(), rest.endAt + sec * 1000), total: Math.max(1, rest.total + sec) })

  return (
    <AnimatePresence>
      {rest && (
        <motion.div
          key="rest"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 140, opacity: 0, transition: { duration: 0.2 } }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          // zrzucenie paska w dół zamyka timer
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.05, bottom: 0.6 }}
          onDragEnd={(_, info) => (info.offset.y > 50 || info.velocity.y > 500) && onChange(null)}
          className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-lg touch-none px-3"
        >
          <div className={`relative overflow-hidden rounded-xl border shadow-2xl ${finished ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-card'}`}>
            <div className="absolute inset-y-0 left-0 bg-accent/15 transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
            <div className="relative flex items-center gap-2 px-4 py-3">
              <Icon name="timer" className="size-6 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide opacity-70">{finished ? 'Koniec przerwy' : 'Przerwa'}</div>
                <div className="font-display text-5xl font-bold leading-none" aria-live="polite">
                  {finished ? 'Działaj!' : formatClock(left)}
                </div>
              </div>
              {!finished && (
                <>
                  <motion.button whileTap={{ scale: 0.88 }} onClick={() => shift(-15)} className="rounded-md border border-line px-3 py-2.5 font-bold" aria-label="Skróć o 15 sekund">
                    −15
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.88 }} onClick={() => shift(15)} className="rounded-md border border-line px-3 py-2.5 font-bold" aria-label="Wydłuż o 15 sekund">
                    +15
                  </motion.button>
                </>
              )}
              <button onClick={() => onChange(null)} className="rounded-md px-2 py-2.5" aria-label="Zamknij timer">
                <Icon name="close" className="size-6" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
