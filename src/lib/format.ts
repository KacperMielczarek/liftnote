// Drobne funkcje do wyświetlania dat i liczb po polsku.

export function formatDate(ts: number, withYear = false): string {
  return new Date(ts).toLocaleDateString('pl-PL', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
  })
}

export function shortDate(ts: number): string {
  return new Date(ts).toLocaleDateString('pl-PL', { day: 'numeric', month: 'numeric' })
}

/** 75 -> "1:15" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

/** Czas trwania treningu, np. "1 h 05 min" albo "48 min". */
export function formatDuration(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60000))
  if (min < 60) return `${min} min`
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`
}

/** 12500 -> "12,5 t", 850 -> "850 kg" */
export function formatVolume(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} t`
  return `${Math.round(kg)} kg`
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10)
}
