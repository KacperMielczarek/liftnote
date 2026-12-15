import { useState, type FormEvent } from 'react'
import { useStore } from '../store'
import { supabase, googleEnabled } from '../lib/supabase'
import { Icon } from '../components/Icon'
import { btn, input } from '../components/ui'

type Mode = 'signin' | 'signup' | 'reset'

// Polskie komunikaty dla najczęstszych błędów Supabase Auth.
function translate(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login')) return 'Zły e-mail albo hasło.'
  if (m.includes('email not confirmed')) return 'Najpierw potwierdź e-mail – link jest w skrzynce.'
  if (m.includes('already registered')) return 'To konto już istnieje. Zaloguj się.'
  if (m.includes('password should be')) return 'Hasło musi mieć co najmniej 6 znaków.'
  if (m.includes('rate limit')) return 'Za dużo prób. Spróbuj za chwilę.'
  if (m.includes('fetch')) return 'Brak połączenia z serwerem.'
  return message
}

const redirectTo = () => window.location.origin + import.meta.env.BASE_URL

export function AuthScreen() {
  const { continueAsGuest } = useStore()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage(null)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo() } })
        if (error) throw error
        if (!data.session) setMessage({ ok: true, text: 'Konto założone. Kliknij link w mailu, żeby je potwierdzić.' })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() })
        if (error) throw error
        setMessage({ ok: true, text: 'Wysłaliśmy link do ustawienia nowego hasła.' })
      }
    } catch (err) {
      setMessage({ ok: false, text: translate(err instanceof Error ? err.message : String(err)) })
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    await supabase?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } })
  }

  const titles: Record<Mode, string> = {
    signin: 'Zaloguj się',
    signup: 'Załóż konto',
    reset: 'Reset hasła',
  }

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_60%_at_50%_0%,var(--accent-soft),transparent)]" />

      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 grid size-16 place-items-center rounded-[1.4rem] bg-accent text-accent-ink shadow-lg shadow-accent/20">
          <Icon name="dumbbell" className="size-9" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight">Liftnote</h1>
        <p className="mt-1 text-muted">Twój dziennik treningowy. Na każdym urządzeniu.</p>
      </div>

      <form onSubmit={submit} className="rounded-3xl border border-line bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold">{titles[mode]}</h2>

        <label className="mb-3 block">
          <span className="mb-1 block text-sm font-semibold text-muted">E-mail</span>
          <div className="relative">
            <Icon name="mail" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${input} pl-10`}
              placeholder="ty@example.com"
            />
          </div>
        </label>

        {mode !== 'reset' && (
          <label className="mb-1 block">
            <span className="mb-1 block text-sm font-semibold text-muted">Hasło</span>
            <div className="relative">
              <Icon name="lock" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${input} pl-10`}
                placeholder="min. 6 znaków"
              />
            </div>
          </label>
        )}

        {mode === 'signin' && (
          <button type="button" onClick={() => setMode('reset')} className="mb-2 text-sm font-semibold text-muted">
            Nie pamiętasz hasła?
          </button>
        )}

        {message && <p className={`my-3 text-sm font-semibold ${message.ok ? 'text-accent' : 'text-red-500'}`}>{message.text}</p>}

        <button type="submit" disabled={busy} className={`${btn.primary} mt-3 disabled:opacity-60`}>
          {busy ? 'Chwila…' : titles[mode]}
        </button>

        {googleEnabled && mode !== 'reset' && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs font-semibold uppercase text-muted">
              <span className="h-px flex-1 bg-line" /> albo <span className="h-px flex-1 bg-line" />
            </div>
            <button type="button" onClick={google} className={`${btn.secondary} w-full`}>
              <GoogleLogo /> Kontynuuj z Google
            </button>
          </>
        )}

        <p className="mt-4 text-center text-sm text-muted">
          {mode === 'signin' ? (
            <>
              Nie masz konta?{' '}
              <button type="button" onClick={() => setMode('signup')} className="font-bold text-accent">
                Załóż je
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode('signin')} className="font-bold text-accent">
              Wróć do logowania
            </button>
          )}
        </p>
      </form>

      <ul className="mt-6 space-y-2 px-1 text-sm text-muted">
        <li className="flex items-center gap-2"><Icon name="cloud" className="size-4 text-accent" /> Treningi zapisane na koncie, nie znikną z telefonem</li>
        <li className="flex items-center gap-2"><Icon name="refresh" className="size-4 text-accent" /> Ta sama historia na telefonie i komputerze</li>
        <li className="flex items-center gap-2"><Icon name="cloudOff" className="size-4 text-accent" /> Działa też bez internetu, zsynchronizuje się później</li>
      </ul>

      <button onClick={continueAsGuest} className={`${btn.ghost} mx-auto mt-auto pt-8`}>
        Używaj bez konta (dane tylko na tym urządzeniu)
      </button>
    </div>
  )
}

/** Ekran po kliknięciu linku resetu hasła z maila. */
export function NewPasswordScreen() {
  const { finishRecovery } = useStore()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(translate(error.message))
    else finishRecovery()
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5">
      <form onSubmit={submit} className="rounded-3xl border border-line bg-card p-5">
        <h2 className="mb-4 text-xl font-bold">Ustaw nowe hasło</h2>
        <input
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
          placeholder="min. 6 znaków"
        />
        {error && <p className="mt-3 text-sm font-semibold text-red-500">{error}</p>}
        <button type="submit" disabled={busy} className={`${btn.primary} mt-4 disabled:opacity-60`}>
          Zapisz hasło
        </button>
      </form>
    </div>
  )
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
