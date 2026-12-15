import type { AppData, Workout } from '../types'
import { supabase } from './supabase'
import { parseBackup } from './storage'

// Synchronizacja z chmurą: każdy użytkownik ma jeden wiersz w tabeli
// "user_data" z całym obiektem AppData (jsonb). To ten sam kształt,
// co kopia zapasowa JSON, więc nie trzeba osobnego schematu bazy.

export interface RemoteData {
  data: AppData
  updatedAt: number
}

export async function fetchRemote(userId: string): Promise<RemoteData | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('user_data').select('data, updated_at').eq('user_id', userId).maybeSingle()
  if (error) throw error
  if (!data) return null
  return { data: parseBackup(JSON.stringify(data.data)), updatedAt: new Date(data.updated_at).getTime() }
}

export async function pushRemote(userId: string, appData: AppData): Promise<number> {
  if (!supabase) return Date.now()
  const updated_at = new Date().toISOString()
  const { error } = await supabase.from('user_data').upsert({ user_id: userId, data: appData, updated_at })
  if (error) throw error
  return new Date(updated_at).getTime()
}

/** Czy w danych jest coś, co warto zachować (historia albo zmieniony plan). */
export function hasUserContent(d: AppData): boolean {
  return d.workouts.length > 0 || d.active !== null
}

/**
 * Łączy dane z telefonu z danymi z konta przy pierwszym logowaniu.
 * Treningi sumujemy (bez duplikatów po id), plan bierzemy z konta,
 * chyba że konto jest puste. Nic nie ginie.
 */
export function mergeData(local: AppData, remote: AppData): AppData {
  const byId = new Map<string, Workout>()
  for (const w of [...remote.workouts, ...local.workouts]) byId.set(w.id, w)
  return {
    version: 1,
    days: remote.days.length ? remote.days : local.days,
    workouts: [...byId.values()].sort((a, b) => a.startedAt - b.startedAt),
    active: local.active ?? remote.active,
    settings: local.settings,
  }
}
