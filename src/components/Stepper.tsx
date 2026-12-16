import { useState } from 'react'
import { motion } from 'motion/react'
import { Icon } from './Icon'

/**
 * Pole liczbowe z dużymi przyciskami − i +, wygodne jednym kciukiem.
 * Wartość można też wpisać ręcznie (klawiatura numeryczna na telefonie).
 */
export function Stepper({
  value,
  step,
  label,
  suffix,
  onChange,
}: {
  value: number
  step: number
  label: string
  suffix?: string
  onChange: (value: number) => void
}) {
  const set = (v: number) => onChange(Math.max(0, Math.round(v * 100) / 100))
  // podczas wpisywania trzymamy surowy tekst, żeby dało się wpisać np. "62,"
  const [text, setText] = useState<string | null>(null)
  return (
    <div className="flex min-w-0 flex-1 items-stretch overflow-hidden rounded-lg border border-line bg-bg">
      <motion.button type="button" whileTap={{ scale: 0.82 }} transition={{ type: 'spring', stiffness: 600, damping: 20 }} onClick={() => set(value - step)} className="grid w-9 shrink-0 place-items-center text-muted active:bg-line" aria-label={`${label} mniej`}>
        <Icon name="minus" className="size-5" />
      </motion.button>
      <label className="flex min-w-0 flex-1 flex-col items-center justify-center py-1">
        <input
          inputMode="decimal"
          value={text ?? String(value)}
          onFocus={(e) => e.target.select()}
          onBlur={() => setText(null)}
          onChange={(e) => {
            setText(e.target.value)
            const n = parseFloat(e.target.value.replace(',', '.'))
            set(Number.isFinite(n) ? n : 0)
          }}
          className="w-full bg-transparent text-center font-display text-3xl font-bold leading-none outline-none"
          aria-label={label}
        />
        <span className="-mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">{suffix}</span>
      </label>
      <motion.button type="button" whileTap={{ scale: 0.82 }} transition={{ type: 'spring', stiffness: 600, damping: 20 }} onClick={() => set(value + step)} className="grid w-9 shrink-0 place-items-center text-muted active:bg-line" aria-label={`${label} więcej`}>
        <Icon name="plus" className="size-5" />
      </motion.button>
    </div>
  )
}
