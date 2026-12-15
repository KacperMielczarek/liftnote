import type { Day, SetEntry, Workout } from '../types'
import { newId } from './format'
import { lastPerformance } from './stats'

/** "8–10" -> 8, "45 s" -> 45, "max" -> 0 */
export function firstNumber(text: string): number {
  const m = text.match(/\d+/)
  return m ? Number(m[0]) : 0
}

/**
 * Tworzy nowy trening z wybranego dnia planu.
 * Serie są od razu wypełnione wartościami z poprzedniego razu,
 * więc na siłowni zwykle wystarczy tylko odhaczać.
 */
export function startWorkout(day: Day, history: Workout[], now = Date.now()): Workout {
  return {
    id: newId(),
    dayId: day.id,
    dayName: day.name,
    startedAt: now,
    exercises: day.exercises.map((e) => {
      const last = lastPerformance(history, e.id)
      const sets: SetEntry[] = Array.from({ length: e.targetSets }, (_, i) => {
        const prev = last?.sets[Math.min(i, last.sets.length - 1)]
        return {
          weight: prev?.weight ?? 0,
          reps: prev?.reps ?? firstNumber(e.targetReps),
          done: false,
        }
      })
      return { exerciseId: e.id, name: e.name, kind: e.kind, sets }
    }),
  }
}

/** Kończy trening: zostawia tylko odhaczone serie i ćwiczenia, w których coś zrobiono. */
export function finishWorkout(w: Workout, now = Date.now()): Workout {
  return {
    ...w,
    finishedAt: now,
    exercises: w.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
      .filter((e) => e.sets.length > 0),
  }
}

export function countDoneSets(w: Workout): number {
  return w.exercises.reduce((sum, e) => sum + e.sets.filter((s) => s.done).length, 0)
}
