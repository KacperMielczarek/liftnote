import type { AppData } from '../types'
import { emptyData } from './sampleData'

// Dane trzymamy w localStorage przeglądarki pod jednym kluczem.
// Nie ma serwera: wszystko zostaje na telefonie użytkownika.
const KEY = 'liftnote:v1'

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyData()
    return parseBackup(raw)
  } catch {
    // uszkodzony zapis – zaczynamy od nowa zamiast wysypać aplikację
    return emptyData()
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}

/**
 * Sprawdza plik kopii zapasowej przed wczytaniem.
 * Rzuca błąd z czytelnym komunikatem, jeśli plik nie pasuje.
 */
export function parseBackup(text: string): AppData {
  let obj: unknown
  try {
    obj = JSON.parse(text)
  } catch {
    throw new Error('To nie jest poprawny plik JSON.')
  }
  if (!obj || typeof obj !== 'object') throw new Error('Plik jest pusty albo ma zły format.')
  const d = obj as Partial<AppData>
  if (d.version !== 1) throw new Error('Nieznana wersja kopii zapasowej.')
  if (!Array.isArray(d.days) || !Array.isArray(d.workouts)) {
    throw new Error('W pliku brakuje planu albo historii treningów.')
  }
  const defaults = emptyData()
  return {
    version: 1,
    days: d.days,
    workouts: d.workouts,
    active: d.active ?? null,
    settings: { ...defaults.settings, ...d.settings },
  }
}

/** Zapisuje dane do pliku .json i pobiera go w przeglądarce. */
export function downloadBackup(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `liftnote-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
