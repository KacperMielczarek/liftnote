import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Klient Supabase (logowanie + baza danych w chmurze).
// Klucze pochodzą ze zmiennych środowiskowych. Gdy ich nie ma,
// aplikacja działa jak dawniej: tylko lokalnie, bez konta.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
export const cloudEnabled = supabase !== null
export const googleEnabled = cloudEnabled && import.meta.env.VITE_AUTH_GOOGLE === 'true'
