// Rodzaj ćwiczenia decyduje, jakie pola pokazujemy przy serii.
// weight     – ciężar w kg i powtórzenia (np. wyciskanie)
// bodyweight – tylko powtórzenia (np. podciąganie)
// time       – tylko czas w sekundach (np. deska)
export type ExerciseKind = 'weight' | 'bodyweight' | 'time'

export interface Exercise {
  id: string
  name: string
  kind: ExerciseKind
  targetSets: number
  targetReps: string // tekst, np. "8–10" albo "45 s"
  restSeconds: number
}

export interface Day {
  id: string
  name: string
  exercises: Exercise[]
}

export interface SetEntry {
  weight: number // kg, 0 dla ćwiczeń bez ciężaru
  reps: number // powtórzenia albo sekundy (dla kind = 'time')
  done: boolean
}

export interface WorkoutExercise {
  exerciseId: string
  name: string
  kind: ExerciseKind
  sets: SetEntry[]
}

export interface Workout {
  id: string
  dayId: string
  dayName: string
  startedAt: number // znacznik czasu w ms
  finishedAt?: number
  exercises: WorkoutExercise[]
}

export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  theme: Theme
  sound: boolean
}

// Wszystko, co aplikacja zapisuje w przeglądarce, siedzi w jednym obiekcie.
export interface AppData {
  version: 1
  days: Day[]
  workouts: Workout[] // tylko zakończone treningi
  active: Workout | null // trening w trakcie
  settings: Settings
}
