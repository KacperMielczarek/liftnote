import { useState, type ReactNode } from 'react'

// Wspólne klocki interfejsu, żeby ekrany wyglądały spójnie.

export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`rounded-xl border border-line bg-card p-4 ${className}`} style={style}>
      {children}
    </div>
  )
}

export function ScreenTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-1 pb-4 pt-3">
      <div>
        <h1 className="text-5xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  )
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-3 text-center">
      <div className="font-display text-3xl font-bold leading-none">{value}</div>
      <div className="mt-1 text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
    </div>
  )
}

/**
 * Przycisk wymagający dwóch stuknięć – zamiast okienka confirm().
 * Pierwsze stuknięcie zmienia napis, drugie wykonuje akcję.
 */
export function ConfirmButton({
  onConfirm,
  children,
  confirmText = 'Stuknij ponownie',
  className = '',
}: {
  onConfirm: () => void
  children: ReactNode
  confirmText?: string
  className?: string
}) {
  const [armed, setArmed] = useState(false)
  return (
    <button
      type="button"
      onClick={() => (armed ? onConfirm() : setArmed(true))}
      onBlur={() => setArmed(false)}
      className={`${className} ${armed ? '!border-red-500 !text-red-500' : ''}`}
    >
      {armed ? confirmText : children}
    </button>
  )
}

export const btn = {
  primary:
    'flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-4 font-display text-xl font-bold uppercase tracking-wide text-accent-ink active:scale-[0.98] transition',
  secondary:
    'flex items-center justify-center gap-2 rounded-lg border border-line bg-card px-4 py-3 font-display text-lg font-semibold uppercase tracking-wide active:scale-[0.98] transition',
  ghost: 'flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted active:bg-line/50',
}

export const input =
  'w-full rounded-md border border-line bg-bg px-3 py-2.5 text-base outline-none focus:border-accent'
