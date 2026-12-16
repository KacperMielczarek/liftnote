import { useState } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { useStore } from '../store'
import type { Day, Exercise, ExerciseKind } from '../types'
import { Card, ConfirmButton, ScreenTitle, btn, input } from '../components/ui'
import { Icon } from '../components/Icon'
import { formatClock, newId } from '../lib/format'

const KIND_LABELS: Record<ExerciseKind, string> = {
  weight: 'Ciężar + powt.',
  bodyweight: 'Tylko powt.',
  time: 'Czas',
}

/** Przesuwa element tablicy o jedno miejsce w górę lub w dół. */
function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta
  if (target < 0 || target >= list.length) return list
  const copy = [...list]
  ;[copy[index], copy[target]] = [copy[target], copy[index]]
  return copy
}

export function PlanScreen() {
  const { data, update } = useStore()
  const [editing, setEditing] = useState<string | null>(null) // id edytowanego ćwiczenia

  const changeDay = (dayId: string, change: (day: Day) => Day) =>
    update((d) => ({ ...d, days: d.days.map((day) => (day.id === dayId ? change(day) : day)) }))

  const addDay = () =>
    update((d) => ({ ...d, days: [...d.days, { id: newId(), name: `Dzień ${String.fromCharCode(65 + d.days.length)}`, exercises: [] }] }))

  const addExercise = (dayId: string) => {
    const ex: Exercise = { id: newId(), name: 'Nowe ćwiczenie', kind: 'weight', targetSets: 3, targetReps: '8–12', restSeconds: 90 }
    changeDay(dayId, (day) => ({ ...day, exercises: [...day.exercises, ex] }))
    setEditing(ex.id)
  }

  return (
    <div className="pb-28">
      <ScreenTitle title="Plan" subtitle="Dni treningowe i ćwiczenia" />
      <div className="space-y-4">
        {data.days.map((day, dayIndex) => (
          <Card key={day.id}>
            <div className="mb-3 flex items-center gap-2">
              <input
                value={day.name}
                onChange={(e) => changeDay(day.id, (x) => ({ ...x, name: e.target.value }))}
                className="min-w-0 flex-1 rounded-md bg-transparent px-1 py-1 font-display text-3xl font-bold uppercase outline-none focus:bg-bg"
                aria-label="Nazwa dnia"
              />
              <button onClick={() => update((d) => ({ ...d, days: move(d.days, dayIndex, -1) }))} className={btn.ghost} aria-label="Dzień wyżej">
                <Icon name="up" />
              </button>
              <button onClick={() => update((d) => ({ ...d, days: move(d.days, dayIndex, 1) }))} className={btn.ghost} aria-label="Dzień niżej">
                <Icon name="down" />
              </button>
            </div>

            <Reorder.Group
              as="ul"
              axis="y"
              values={day.exercises}
              onReorder={(order) => changeDay(day.id, (x) => ({ ...x, exercises: order }))}
              className="divide-y divide-line"
            >
              {day.exercises.map((ex) => (
                <ExerciseRow key={ex.id} ex={ex} editing={editing === ex.id}>
                  {editing === ex.id ? (
                    <ExerciseEditor
                      exercise={ex}
                      onChange={(next) => changeDay(day.id, (x) => ({ ...x, exercises: x.exercises.map((e) => (e.id === ex.id ? next : e)) }))}
                      onDelete={() => changeDay(day.id, (x) => ({ ...x, exercises: x.exercises.filter((e) => e.id !== ex.id) }))}
                      onClose={() => setEditing(null)}
                    />
                  ) : (
                    <button onClick={() => setEditing(ex.id)} className="min-w-0 flex-1 text-left">
                      <div className="truncate font-semibold">{ex.name}</div>
                      <div className="text-sm text-muted">
                        {ex.targetSets} × {ex.targetReps} · przerwa {formatClock(ex.restSeconds)}
                      </div>
                    </button>
                  )}
                </ExerciseRow>
              ))}
            </Reorder.Group>

            <div className="mt-3 flex gap-2">
              <button onClick={() => addExercise(day.id)} className={`${btn.secondary} flex-1`}>
                <Icon name="plus" /> Ćwiczenie
              </button>
              <ConfirmButton
                onConfirm={() => update((d) => ({ ...d, days: d.days.filter((x) => x.id !== day.id) }))}
                confirmText="Usunąć dzień?"
                className={`${btn.secondary} text-muted`}
              >
                <Icon name="trash" />
              </ConfirmButton>
            </div>
          </Card>
        ))}
      </div>

      <button onClick={addDay} className={`${btn.secondary} mt-4 w-full border-dashed`}>
        <Icon name="plus" /> Dodaj dzień
      </button>
      <p className="mt-3 px-1 text-xs text-muted">
        Zmiany w planie nie usuwają historii. Usunięte ćwiczenie zostaje w starych treningach.
      </p>
    </div>
  )
}

/** Wiersz ćwiczenia: chwyć za uchwyt po prawej i przeciągnij w górę lub w dół. */
function ExerciseRow({ ex, editing, children }: { ex: Exercise; editing: boolean; children: React.ReactNode }) {
  const controls = useDragControls()
  return (
    <Reorder.Item
      as="li"
      value={ex}
      dragListener={false}
      dragControls={controls}
      layout="position"
      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
      whileDrag={{ scale: 1.02, boxShadow: '0 12px 30px rgba(0,0,0,0.35)', zIndex: 10 }}
      className={`relative flex items-center gap-1 bg-card ${editing ? 'py-3' : 'py-2.5'}`}
    >
      {children}
      {!editing && (
        <button
          onPointerDown={(e) => controls.start(e)}
          className="grid size-11 shrink-0 cursor-grab touch-none place-items-center text-muted active:cursor-grabbing"
          aria-label={`Przeciągnij: ${ex.name}`}
        >
          <Icon name="grip" className="size-6" />
        </button>
      )}
    </Reorder.Item>
  )
}

function ExerciseEditor({
  exercise,
  onChange,
  onDelete,
  onClose,
}: {
  exercise: Exercise
  onChange: (ex: Exercise) => void
  onDelete: () => void
  onClose: () => void
}) {
  const set = (patch: Partial<Exercise>) => onChange({ ...exercise, ...patch })
  return (
    <div className="w-full space-y-3 rounded-lg bg-bg p-3">
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-muted">Nazwa</span>
        <input autoFocus value={exercise.name} onChange={(e) => set({ name: e.target.value })} className={input} />
      </label>

      <div>
        <span className="mb-1 block text-xs font-semibold text-muted">Rodzaj</span>
        <div className="grid grid-cols-3 gap-1 rounded-md border border-line p-1">
          {(Object.keys(KIND_LABELS) as ExerciseKind[]).map((k) => (
            <button
              key={k}
              onClick={() => set({ kind: k })}
              className={`rounded-lg px-2 py-2 text-sm font-semibold ${exercise.kind === k ? 'bg-accent text-accent-ink' : 'text-muted'}`}
            >
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label>
          <span className="mb-1 block text-xs font-semibold text-muted">Serie</span>
          <input
            inputMode="numeric"
            value={exercise.targetSets}
            onChange={(e) => set({ targetSets: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })}
            className={input}
          />
        </label>
        <label>
          <span className="mb-1 block text-xs font-semibold text-muted">{exercise.kind === 'time' ? 'Czas' : 'Powtórzenia'}</span>
          <input value={exercise.targetReps} onChange={(e) => set({ targetReps: e.target.value })} className={input} />
        </label>
        <label>
          <span className="mb-1 block text-xs font-semibold text-muted">Przerwa (s)</span>
          <input
            inputMode="numeric"
            value={exercise.restSeconds}
            onChange={(e) => set({ restSeconds: Math.max(0, Number(e.target.value) || 0) })}
            className={input}
          />
        </label>
      </div>

      <div className="flex gap-2">
        <button onClick={onClose} className={`${btn.primary} !py-3 !text-base`}>
          Gotowe
        </button>
        <ConfirmButton onConfirm={onDelete} confirmText="Usunąć?" className={`${btn.secondary} text-muted`}>
          <Icon name="trash" />
        </ConfirmButton>
      </div>
    </div>
  )
}
