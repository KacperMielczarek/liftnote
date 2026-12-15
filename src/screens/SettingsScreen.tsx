import { useRef, useState } from 'react'
import { useStore } from '../store'
import type { Theme } from '../types'
import { Card, ConfirmButton, ScreenTitle, btn } from '../components/ui'
import { Icon } from '../components/Icon'
import { downloadBackup, parseBackup } from '../lib/storage'
import { demoHistory, emptyData } from '../lib/sampleData'

const THEMES: [Theme, string][] = [
  ['system', 'Jak system'],
  ['light', 'Jasny'],
  ['dark', 'Ciemny'],
]

export function SettingsScreen() {
  const { data, update } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const importFile = async (file: File) => {
    try {
      const imported = parseBackup(await file.text())
      update(() => imported)
      setMessage({ ok: true, text: `Wczytano: ${imported.workouts.length} treningów, ${imported.days.length} dni planu.` })
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Nie udało się wczytać pliku.' })
    }
  }

  return (
    <div className="pb-28">
      <ScreenTitle title="Ustawienia" />

      <Section title="Wygląd">
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-line p-1">
          {THEMES.map(([value, label]) => (
            <button
              key={value}
              onClick={() => update((d) => ({ ...d, settings: { ...d.settings, theme: value } }))}
              className={`rounded-xl py-2.5 font-semibold ${data.settings.theme === value ? 'bg-accent text-accent-ink' : 'text-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="mt-3 flex items-center justify-between gap-3 px-1">
          <span>
            <span className="block font-semibold">Dźwięk po przerwie</span>
            <span className="text-sm text-muted">Wibracja działa zawsze tam, gdzie telefon ją obsługuje.</span>
          </span>
          <input
            type="checkbox"
            checked={data.settings.sound}
            onChange={(e) => update((d) => ({ ...d, settings: { ...d.settings, sound: e.target.checked } }))}
            className="size-6 accent-[var(--accent)]"
          />
        </label>
      </Section>

      <Section title="Kopia zapasowa">
        <p className="mb-3 text-sm text-muted">
          Dane są tylko na tym urządzeniu. Zrób kopię do pliku JSON, żeby przenieść je na inny telefon albo nie stracić ich po wyczyszczeniu przeglądarki.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => downloadBackup(data)} className={btn.secondary}>
            <Icon name="download" /> Eksport
          </button>
          <button onClick={() => fileRef.current?.click()} className={btn.secondary}>
            <Icon name="upload" /> Import
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) importFile(file)
            e.target.value = ''
          }}
        />
        {message && <p className={`mt-3 text-sm font-semibold ${message.ok ? 'text-accent' : 'text-red-500'}`}>{message.text}</p>}
      </Section>

      <Section title="Dane przykładowe">
        <p className="mb-3 text-sm text-muted">Fikcyjna historia z 8 tygodni, żeby zobaczyć wykresy i rekordy bez trenowania.</p>
        <div className="grid grid-cols-2 gap-2">
          <ConfirmButton
            onConfirm={() => update((d) => ({ ...d, workouts: demoHistory(d.days), active: null }))}
            confirmText="Zastąpi historię"
            className={btn.secondary}
          >
            Wczytaj demo
          </ConfirmButton>
          <ConfirmButton onConfirm={() => update(() => emptyData())} confirmText="Na pewno?" className={`${btn.secondary} text-muted`}>
            Wyczyść wszystko
          </ConfirmButton>
        </div>
      </Section>

      <p className="mt-6 text-center text-xs text-muted">
        Liftnote v1.0 · działa offline · bez konta i bez serwera
      </p>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h2 className="mb-2 px-1 text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
      <Card>{children}</Card>
    </section>
  )
}
