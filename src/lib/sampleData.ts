import type { AppData, Day, Exercise, Workout } from '../types'

// Ogólny, przykładowy plan na 3 dni (FBW). Każdy może go zmienić w zakładce "Plan".

function ex(id: string, name: string, kind: Exercise['kind'], targetSets: number, targetReps: string, restSeconds = 90): Exercise {
  return { id, name, kind, targetSets, targetReps, restSeconds }
}

export const SAMPLE_DAYS: Day[] = [
  {
    id: 'day-a',
    name: 'Dzień A',
    exercises: [
      ex('bench', 'Wyciskanie sztangi leżąc', 'weight', 3, '6–8', 120),
      ex('row', 'Wiosłowanie hantlem', 'weight', 3, '8–10'),
      ex('legpress', 'Suwnica do nóg', 'weight', 3, '10–12', 120),
      ex('ohp', 'Wyciskanie hantli siedząc', 'weight', 3, '8–10'),
      ex('curl', 'Uginanie ramion z hantlami', 'weight', 2, '10–12', 60),
      ex('plank', 'Deska', 'time', 3, '45 s', 60),
    ],
  },
  {
    id: 'day-b',
    name: 'Dzień B',
    exercises: [
      ex('squat', 'Przysiad ze sztangą', 'weight', 3, '5–8', 150),
      ex('pulldown', 'Ściąganie drążka do klatki', 'weight', 3, '10–12'),
      ex('incline', 'Wyciskanie hantli na skosie', 'weight', 3, '8–10'),
      ex('legcurl', 'Uginanie nóg na maszynie', 'weight', 3, '10–12'),
      ex('pushdown', 'Prostowanie ramion na wyciągu', 'weight', 2, '12', 60),
      ex('calf', 'Wspięcia na palce', 'weight', 3, '15', 60),
    ],
  },
  {
    id: 'day-c',
    name: 'Dzień C',
    exercises: [
      ex('rdl', 'Martwy ciąg rumuński', 'weight', 3, '8–10', 120),
      ex('pullup', 'Podciąganie na drążku', 'bodyweight', 3, 'max'),
      ex('chestpress', 'Wyciskanie na maszynie', 'weight', 3, '10–12'),
      ex('lunge', 'Wykroki z hantlami', 'weight', 3, '10 / nogę'),
      ex('lateral', 'Wznosy ramion bokiem', 'weight', 3, '12–15', 60),
      ex('deadbug', 'Dead bug', 'bodyweight', 3, '10', 60),
    ],
  },
]

export function emptyData(): AppData {
  return {
    version: 1,
    days: structuredClone(SAMPLE_DAYS),
    workouts: [],
    active: null,
    settings: { theme: 'system', sound: true },
  }
}

// --- Demo: fikcyjna historia z ostatnich 8 tygodni, żeby od razu było widać wykresy ---

// Ciężary startowe dla ćwiczeń z ciężarem (kg) – wymyślone.
const START_KG: Record<string, number> = {
  bench: 50, row: 18, legpress: 90, ohp: 14, curl: 10,
  squat: 55, pulldown: 40, incline: 16, legcurl: 30, pushdown: 20, calf: 40,
  rdl: 50, chestpress: 35, lunge: 10, lateral: 6,
}

export function demoHistory(days: Day[], now = Date.now()): Workout[] {
  const workouts: Workout[] = []
  const DAY_MS = 86_400_000
  const sessionsCount = 22 // ok. 3 treningi w tygodniu przez 8 tygodni
  let seed = 7
  const rand = () => {
    // prosty generator pseudolosowy, żeby demo było za każdym razem takie samo
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }

  for (let i = 0; i < sessionsCount; i++) {
    const day = days[i % days.length]
    const daysAgo = Math.round((sessionsCount - i) * 2.4) + 1
    const start = new Date(now - daysAgo * DAY_MS)
    start.setHours(18, Math.floor(rand() * 50), 0, 0)
    const progress = i / sessionsCount // 0 → 1, im później tym mocniej

    workouts.push({
      id: `demo-${i}`,
      dayId: day.id,
      dayName: day.name,
      startedAt: start.getTime(),
      finishedAt: start.getTime() + (55 + Math.floor(rand() * 20)) * 60_000,
      exercises: day.exercises.map((e) => {
        const base = START_KG[e.id] ?? 20
        const weight = e.kind === 'weight' ? Math.round((base * (1 + progress * 0.25)) / 2.5) * 2.5 : 0
        const topReps = e.kind === 'time' ? 30 + Math.round(progress * 30) : 8 + Math.round(rand() * 3)
        return {
          exerciseId: e.id,
          name: e.name,
          kind: e.kind,
          sets: Array.from({ length: e.targetSets }, (_, n) => ({
            weight,
            reps: Math.max(1, topReps - (n === e.targetSets - 1 ? Math.round(rand() * 2) : 0)),
            done: true,
          })),
        }
      }),
    })
  }
  return workouts
}
