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

// --- aktywność (mapa treningów na ekranie startowym) ------------------------

/** Poniedziałek 00:00 tygodnia, w którym leży ts. */
export function weekStart(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

function dayKey(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

/**
 * Siatka dni do mapy aktywności: `weeks` kolumn (tygodnie, od najstarszego),
 * w każdej 7 dni od poniedziałku. Wartość to liczba treningów danego dnia,
 * a -1 oznacza dzień z przyszłości.
 */
export function activityGrid(workouts: Workout[], weeks: number, now = Date.now()): { start: number; counts: number[] }[] {
  const perDay = new Map<string, number>()
  for (const w of workouts) perDay.set(dayKey(w.startedAt), (perDay.get(dayKey(w.startedAt)) ?? 0) + 1)
  const first = new Date(weekStart(now))
  first.setDate(first.getDate() - 7 * (weeks - 1))
  const grid: { start: number; counts: number[] }[] = []
  for (let wk = 0; wk < weeks; wk++) {
    const start = new Date(first)
    start.setDate(first.getDate() + wk * 7)
    const counts: number[] = []
    for (let i = 0; i < 7; i++) {
      const day = new Date(start)
      day.setDate(start.getDate() + i)
      counts.push(day.getTime() > now ? -1 : (perDay.get(dayKey(day.getTime())) ?? 0))
    }
    grid.push({ start: start.getTime(), counts })
  }
  return grid
}

/** Ile tygodni z rzędu był co najmniej jeden trening (bieżący tydzień liczy się, jeśli już był trening). */
export function weekStreak(workouts: Workout[], now = Date.now()): number {
  const weeks = new Set(workouts.map((w) => weekStart(w.startedAt)))
  const cursor = new Date(weekStart(now))
  if (!weeks.has(cursor.getTime())) cursor.setDate(cursor.getDate() - 7)
  let streak = 0
  while (weeks.has(cursor.getTime())) {
    streak++
    cursor.setDate(cursor.getDate() - 7)
  }
  return streak
}
