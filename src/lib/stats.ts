import type { ExerciseKind, SetEntry, Workout } from '../types'

// Wszystkie obliczenia na historii są tutaj, jako zwykłe funkcje.
// Dzięki temu łatwo je przetestować (patrz stats.test.ts).

/** Zakończone serie z danego ćwiczenia w jednym treningu. */
function doneSets(workout: Workout, exerciseId: string): SetEntry[] {
  const ex = workout.exercises.find((e) => e.exerciseId === exerciseId)
  return ex ? ex.sets.filter((s) => s.done) : []
}

/** Serie z ostatniego treningu, w którym było to ćwiczenie. */
export function lastPerformance(workouts: Workout[], exerciseId: string) {
  const sorted = [...workouts].sort((a, b) => b.startedAt - a.startedAt)
  for (const w of sorted) {
    const sets = doneSets(w, exerciseId)
    if (sets.length > 0) return { date: w.startedAt, sets }
  }
  return null
}

/** Podpowiedź w stylu "3×8, 70 kg", "70 kg × 8/8/7" albo "70×8, 65×6". */
export function formatSets(sets: SetEntry[], kind: ExerciseKind): string {
  if (sets.length === 0) return ''
  const unit = kind === 'time' ? ' s' : ''
  const sameReps = sets.every((s) => s.reps === sets[0].reps)
  const sameWeight = sets.every((s) => s.weight === sets[0].weight)

  if (kind !== 'weight') {
    if (sameReps) return `${sets.length}×${sets[0].reps}${unit}`
    return sets.map((s) => `${s.reps}${unit}`).join(', ')
  }
  if (sameReps && sameWeight) return `${sets.length}×${sets[0].reps}, ${sets[0].weight} kg`
  if (sameWeight) return `${sets[0].weight} kg × ${sets.map((s) => s.reps).join('/')}`
  return sets.map((s) => `${s.weight}×${s.reps}`).join(', ')
}

/** Szacowany ciężar maksymalny na 1 powtórzenie, wzór Epleya. */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0
  if (reps === 1) return weight
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}

/** Objętość = suma (ciężar × powtórzenia) ze wszystkich zrobionych serii. */
export function workoutVolume(workout: Workout): number {
  let total = 0
  for (const ex of workout.exercises) {
    for (const s of ex.sets) if (s.done) total += s.weight * s.reps
  }
  return total
}

export interface Records {
  maxWeight: number // największy ciężar w jednej serii
  best1RM: number // najlepszy szacowany 1RM
  maxReps: number // najwięcej powtórzeń (albo sekund) w serii
}

/** Rekordy osobiste dla ćwiczenia na podstawie listy treningów. */
export function personalRecords(workouts: Workout[], exerciseId: string): Records {
  const rec: Records = { maxWeight: 0, best1RM: 0, maxReps: 0 }
  for (const w of workouts) {
    for (const s of doneSets(w, exerciseId)) {
      rec.maxWeight = Math.max(rec.maxWeight, s.weight)
      rec.best1RM = Math.max(rec.best1RM, estimate1RM(s.weight, s.reps))
      rec.maxReps = Math.max(rec.maxReps, s.reps)
    }
  }
  return rec
}

export interface NewRecord {
  exerciseId: string
  name: string
  type: 'weight' | '1rm' | 'reps'
  value: number
}

/**
 * Porównuje świeży trening z wcześniejszą historią i zwraca pobite rekordy.
 * Pierwszy trening z danym ćwiczeniem nie liczy się jako rekord.
 */
export function findNewRecords(history: Workout[], workout: Workout): NewRecord[] {
  const result: NewRecord[] = []
  for (const ex of workout.exercises) {
    const before = history.filter((w) => w.id !== workout.id && w.startedAt < workout.startedAt)
    const hadBefore = before.some((w) => doneSets(w, ex.exerciseId).length > 0)
    if (!hadBefore) continue

    const old = personalRecords(before, ex.exerciseId)
    const now = personalRecords([workout], ex.exerciseId)

    if (ex.kind === 'weight') {
      if (now.maxWeight > old.maxWeight) {
        result.push({ exerciseId: ex.exerciseId, name: ex.name, type: 'weight', value: now.maxWeight })
      } else if (now.best1RM > old.best1RM) {
        result.push({ exerciseId: ex.exerciseId, name: ex.name, type: '1rm', value: now.best1RM })
      }
    } else if (now.maxReps > old.maxReps) {
      result.push({ exerciseId: ex.exerciseId, name: ex.name, type: 'reps', value: now.maxReps })
    }
  }
  return result
}

export interface ProgressPoint {
  date: number
  topWeight: number // najcięższa seria
  e1rm: number // najlepszy szacowany 1RM
  topReps: number // najlepsza seria w powtórzeniach / sekundach
}

/** Punkty do wykresu progresu, od najstarszego treningu. */
export function progressSeries(workouts: Workout[], exerciseId: string): ProgressPoint[] {
  return [...workouts]
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((w) => ({ date: w.startedAt, sets: doneSets(w, exerciseId) }))
    .filter((p) => p.sets.length > 0)
    .map((p) => ({
      date: p.date,
      topWeight: Math.max(...p.sets.map((s) => s.weight)),
      e1rm: Math.max(...p.sets.map((s) => estimate1RM(s.weight, s.reps))),
      topReps: Math.max(...p.sets.map((s) => s.reps)),
    }))
}
