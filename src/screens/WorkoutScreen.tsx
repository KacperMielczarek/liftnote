import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { useStore } from '../store'
import type { SetEntry, Workout, WorkoutExercise } from '../types'
import { Card, ConfirmButton, ScreenTitle, btn } from '../components/ui'
import { Icon } from '../components/Icon'
import { Stepper } from '../components/Stepper'
import { ActivityCard } from '../components/ActivityCard'
import { SyncBadge } from '../components/SyncBadge'
import { unlockAudio, type RestState } from '../components/RestTimer'
import { formatClock, formatDate, formatDuration, formatVolume } from '../lib/format'
import { findNewRecords, formatSets, lastPerformance, personalRecords, workoutVolume, type NewRecord } from '../lib/stats'
import { countDoneSets, finishWorkout, startWorkout } from '../lib/workout'

export function WorkoutScreen({ onRest }: { onRest: (rest: RestState | null) => void }) {
  const { data, update } = useStore()
  const [summary, setSummary] = useState<{ workout: Workout; records: NewRecord[] } | null>(null)

  if (summary) return <Summary {...summary} onClose={() => setSummary(null)} />
  if (!data.active) return <DayPicker />

  const active = data.active

  // zmiana jednej serii w trwającym treningu
  const changeSet = (exIndex: number, setIndex: number, patch: Partial<SetEntry>) =>
    update((d) => {
      if (!d.active) return d
      const exercises = d.active.exercises.map((e, i) =>
        i !== exIndex ? e : { ...e, sets: e.sets.map((s, j) => (j === setIndex ? { ...s, ...patch } : s)) },
      )
      return { ...d, active: { ...d.active, exercises } }
    })

  const changeSetCount = (exIndex: number, delta: 1 | -1) =>
    update((d) => {
      if (!d.active) return d
      const exercises = d.active.exercises.map((e, i) => {
        if (i !== exIndex) return e
        if (delta === -1) return { ...e, sets: e.sets.slice(0, Math.max(1, e.sets.length - 1)) }
        const last = e.sets[e.sets.length - 1] ?? { weight: 0, reps: 0 }
        return { ...e, sets: [...e.sets, { weight: last.weight, reps: last.reps, done: false }] }
      })
      return { ...d, active: { ...d.active, exercises } }
    })

  const toggleDone = (exIndex: number, setIndex: number) => {
    const ex = active.exercises[exIndex]
    const nowDone = !ex.sets[setIndex].done
    changeSet(exIndex, setIndex, { done: nowDone })
    navigator.vibrate?.(15)
    if (nowDone) {
      unlockAudio()
      const planned = data.days.flatMap((d) => d.exercises).find((e) => e.id === ex.exerciseId)
      const seconds = planned?.restSeconds ?? 90
      onRest({ endAt: Date.now() + seconds * 1000, total: seconds })
    }
  }

  const finish = () => {
    const done = finishWorkout(active)
    const records = findNewRecords(data.workouts, done)
    update((d) => ({ ...d, active: null, workouts: done.exercises.length ? [...d.workouts, done] : d.workouts }))
    onRest(null)
    if (done.exercises.length) setSummary({ workout: done, records })
  }

  const doneCount = countDoneSets(active)
  const totalCount = active.exercises.reduce((n, e) => n + e.sets.length, 0)

  return (
    <div className="pb-40">
      <div className="sticky top-0 z-20 -mx-4 mb-3 border-b border-line bg-bg/85 px-5 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">Trwa trening</div>
            <div className="font-display text-3xl font-extrabold uppercase leading-none">{active.dayName}</div>
          </div>
          <div className="text-right">
            <Elapsed since={active.startedAt} />
            <div className="text-xs text-muted">
              {doneCount}/{totalCount} serii
            </div>
          </div>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-none bg-line">
          <div className="h-full rounded-none bg-accent transition-[width]" style={{ width: `${(doneCount / Math.max(1, totalCount)) * 100}%` }} />
        </div>
      </div>

      <div className="space-y-3">
        {active.exercises.map((ex, i) => (
          <ExerciseCard
            key={ex.exerciseId + i}
            ex={ex}
            index={i}
            onSet={(j, patch) => changeSet(i, j, patch)}
            onToggle={(j) => toggleDone(i, j)}
            onSetCount={(delta) => changeSetCount(i, delta)}
          />
        ))}
      </div>

      <div className="mt-6 space-y-2">
        <button onClick={finish} className={btn.primary}>
          <Icon name="check" className="size-6" /> Zakończ trening
        </button>
        <ConfirmButton
          onConfirm={() => {
            update((d) => ({ ...d, active: null }))
            onRest(null)
          }}
          confirmText="Stuknij jeszcze raz, żeby porzucić"
          className={`${btn.ghost} w-full border border-transparent`}
        >
          Porzuć trening
        </ConfirmButton>
      </div>
    </div>
  )
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return <div className="font-display text-3xl font-bold leading-none tabular-nums">{formatClock((now - since) / 1000)}</div>
}

function ExerciseCard({
  ex,
  index,
  onSet,
  onToggle,
  onSetCount,
}: {
  ex: WorkoutExercise
  index: number
  onSet: (setIndex: number, patch: Partial<SetEntry>) => void
  onToggle: (setIndex: number) => void
  onSetCount: (delta: 1 | -1) => void
}) {
  const { data } = useStore()
  const planned = data.days.flatMap((d) => d.exercises).find((e) => e.id === ex.exerciseId)
  const last = lastPerformance(data.workouts, ex.exerciseId)
  const rec = personalRecords(data.workouts, ex.exerciseId)
  const allDone = ex.sets.every((s) => s.done)
  const repsLabel = ex.kind === 'time' ? 'sekundy' : 'powtórzenia'

  return (
    <Card className={allDone ? 'border-accent/60' : ''}>
      <div className="mb-3 flex items-start gap-3">
        <div className={`grid size-8 shrink-0 place-items-center rounded-md text-sm font-bold ${allDone ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent'}`}>
          {allDone ? <Icon name="check" className="size-4" /> : index + 1}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-2xl font-bold leading-none">{ex.name}</h3>
          <div className="mt-0.5 text-sm text-muted">
            Cel: {planned ? `${planned.targetSets} × ${planned.targetReps}` : `${ex.sets.length} serie`}
            {planned && ` · przerwa ${formatClock(planned.restSeconds)}`}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
            {last ? (
              <span className="rounded-sm bg-line/70 px-2.5 py-1">
                Ostatnio: {formatSets(last.sets, ex.kind)}
              </span>
            ) : (
              <span className="rounded-sm bg-line/70 px-2.5 py-1 text-muted">Pierwszy raz</span>
            )}
            {ex.kind === 'weight' && rec.maxWeight > 0 && (
              <span className="flex items-center gap-1 rounded-sm bg-gold/15 px-2.5 py-1 text-gold">
                <Icon name="trophy" className="size-3.5" /> {rec.maxWeight} kg
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="-mx-2 space-y-1.5">
        {ex.sets.map((s, j) => (
          <div key={j} className={`flex items-center gap-1.5 rounded-md border-l-[3px] p-1 transition ${s.done ? 'border-accent bg-accent-soft' : 'border-transparent'}`}>
            <span className="w-4 shrink-0 text-center text-sm font-bold text-muted">{j + 1}</span>
            {ex.kind === 'weight' && (
              <Stepper value={s.weight} step={2.5} suffix="kg" label={`Seria ${j + 1} ciężar`} onChange={(v) => onSet(j, { weight: v })} />
            )}
            <Stepper
              value={s.reps}
              step={ex.kind === 'time' ? 5 : 1}
              suffix={ex.kind === 'time' ? 's' : 'powt.'}
              label={`Seria ${j + 1} ${repsLabel}`}
              onChange={(v) => onSet(j, { reps: v })}
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={{ type: 'spring', stiffness: 600, damping: 22 }}
              onClick={() => onToggle(j)}
              aria-pressed={s.done}
              aria-label={`Seria ${j + 1} zrobiona`}
              className={`grid h-14 w-[52px] shrink-0 place-items-center rounded-lg border-2 transition ${
                s.done ? 'border-accent bg-accent text-accent-ink' : 'border-line text-muted'
              }`}
            >
              <Icon name="check" className={`size-7 ${s.done ? 'animate-tick' : ''}`} />
            </motion.button>
          </div>
        ))}
      </div>

      <div className="mt-2 flex justify-end gap-1">
        <button onClick={() => onSetCount(-1)} className={btn.ghost} disabled={ex.sets.length <= 1}>
          <Icon name="minus" className="size-4" /> seria
        </button>
        <button onClick={() => onSetCount(1)} className={btn.ghost}>
          <Icon name="plus" className="size-4" /> seria
        </button>
      </div>
    </Card>
  )
}

function DayPicker() {
  const { data, update, auth } = useStore()
  const lastByDay = (dayId: string) => [...data.workouts].filter((w) => w.dayId === dayId).sort((a, b) => b.startedAt - a.startedAt)[0]

  // podpowiadamy dzień, który był robiony najdawniej
  const suggested = [...data.days].sort((a, b) => (lastByDay(a.id)?.startedAt ?? 0) - (lastByDay(b.id)?.startedAt ?? 0))[0]

  return (
    <div className="pb-28">
      <div className="flex items-center justify-between px-1 pt-2">
        <div className="flex items-center gap-2 font-display text-lg font-extrabold uppercase tracking-wider">
          <span className="size-3 bg-accent" />
          Liftnote
        </div>
        {auth.user && <SyncBadge compact />}
      </div>
      <ScreenTitle title={dayName()} subtitle={formatDate(Date.now(), true).replace(/^[^,]+, /, "")} />
      {data.workouts.length > 0 && <ActivityCard />}
      {data.days.length > 0 && <h2 className="mb-2 px-1 text-base font-semibold text-muted">Wybierz dzień</h2>}
      {data.days.length === 0 && (
        <Card className="text-center text-muted">Nie masz jeszcze planu. Dodaj dzień w zakładce „Plan”.</Card>
      )}
      <div className="space-y-3">
        {data.days.map((day, di) => {
          const last = lastByDay(day.id)
          const isNext = day.id === suggested?.id
          return (
            <Card key={day.id} className={`animate-rise ${isNext ? 'border-accent/60' : ''}`} style={{ '--d': `${120 + di * 80}ms` } as React.CSSProperties}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-4xl font-extrabold leading-none">{day.name}</h2>
                  <p className="text-sm text-muted">
                    {day.exercises.length} ćwiczeń · {last ? `ostatnio ${formatDate(last.startedAt)}` : 'jeszcze nie robiony'}
                  </p>
                </div>
                {isNext && <span className="rounded-sm bg-accent px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-accent-ink">Następny</span>}
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-muted">{day.exercises.map((e) => e.name).join(' · ')}</p>
              <button
                disabled={day.exercises.length === 0}
                onClick={() => update((d) => ({ ...d, active: startWorkout(day, d.workouts) }))}
                className={`${isNext ? btn.primary : btn.secondary} mt-4 w-full disabled:opacity-40`}
              >
                <Icon name="play" className="size-5" /> Zacznij
              </button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function dayName(): string {
  return new Date().toLocaleDateString('pl-PL', { weekday: 'long' })
}

function Summary({ workout, records, onClose }: { workout: Workout; records: NewRecord[]; onClose: () => void }) {
  const recordLabel = (r: NewRecord) =>
    r.type === 'weight' ? `${r.value} kg` : r.type === '1rm' ? `szac. 1RM ${r.value} kg` : `${r.value} powt.`
  useEffect(() => {
    if (records.length) navigator.vibrate?.([30, 60, 30, 60, 90])
  }, [records.length])
  return (
    <div className="pt-6">
      <div className="animate-pop mx-auto mb-4 grid size-20 place-items-center rounded-full bg-accent text-accent-ink">
        <Icon name="check" className="size-10" />
      </div>
      <h1 className="text-center text-3xl font-extrabold">Trening zapisany</h1>
      <p className="mb-6 text-center text-muted">{workout.dayName} · {formatDate(workout.startedAt)}</p>

      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-line bg-card p-3 text-center">
          <div className="text-xl font-bold">{formatDuration((workout.finishedAt ?? 0) - workout.startedAt)}</div>
          <div className="text-xs text-muted">czas</div>
        </div>
        <div className="rounded-lg border border-line bg-card p-3 text-center">
          <div className="text-xl font-bold">{countDoneSets(workout)}</div>
          <div className="text-xs text-muted">serii</div>
        </div>
        <div className="rounded-lg border border-line bg-card p-3 text-center">
          <div className="text-xl font-bold">{formatVolume(workoutVolume(workout))}</div>
          <div className="text-xs text-muted">objętość</div>
        </div>
      </div>

      {records.length > 0 && (
        <Card className="animate-stamp mb-4 border-gold/60 bg-gold/10">
          <div className="mb-2 flex items-center gap-2 font-extrabold text-gold">
            <Icon name="trophy" className="size-6" /> {records.length === 1 ? 'Nowy rekord!' : `Nowe rekordy: ${records.length}`}
          </div>
          <ul className="space-y-1.5">
            {records.map((r, i) => (
              <li key={r.exerciseId} className="animate-pop flex justify-between gap-2" style={{ animationDelay: `${0.15 * (i + 1)}s` }}>
                <span>{r.name}</span>
                <b>{recordLabel(r)}</b>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <button onClick={onClose} className={btn.primary}>
        Gotowe
      </button>
    </div>
  )
}
