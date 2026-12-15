import { describe, expect, it } from 'vitest'
import type { Workout } from '../types'
import { estimate1RM, findNewRecords, formatSets, lastPerformance, personalRecords, progressSeries, workoutVolume } from './stats'
import { finishWorkout, firstNumber, startWorkout } from './workout'
import { parseBackup } from './storage'
import { SAMPLE_DAYS, demoHistory, emptyData } from './sampleData'

// Pomocnik: trening z jednym ćwiczeniem (wyciskanie) i podanymi seriami [kg, powt.]
function bench(id: string, day: number, sets: [number, number][]): Workout {
  return {
    id,
    dayId: 'day-a',
    dayName: 'Dzień A',
    startedAt: Date.UTC(2026, 11, day),
    exercises: [{ exerciseId: 'bench', name: 'Wyciskanie', kind: 'weight', sets: sets.map(([weight, reps]) => ({ weight, reps, done: true })) }],
  }
}

describe('podpowiedź z poprzedniego treningu', () => {
  it('bierze najnowszy trening z danym ćwiczeniem', () => {
    const history = [bench('1', 1, [[60, 8]]), bench('2', 5, [[65, 8], [65, 8], [65, 8]])]
    expect(lastPerformance(history, 'bench')?.sets).toHaveLength(3)
  })
  it('zwraca null, gdy ćwiczenia nie było', () => {
    expect(lastPerformance([], 'bench')).toBeNull()
  })
  it('skraca jednakowe serie do "3×8, 70 kg"', () => {
    const sets = [1, 2, 3].map(() => ({ weight: 70, reps: 8, done: true }))
    expect(formatSets(sets, 'weight')).toBe('3×8, 70 kg')
  })
  it('przy tym samym ciężarze skraca do "70 kg × 8/8/7"', () => {
    const sets = [8, 8, 7].map((reps) => ({ weight: 70, reps, done: true }))
    expect(formatSets(sets, 'weight')).toBe('70 kg × 8/8/7')
  })
  it('wypisuje różne serie po kolei', () => {
    const sets = [{ weight: 70, reps: 8, done: true }, { weight: 65, reps: 6, done: true }]
    expect(formatSets(sets, 'weight')).toBe('70×8, 65×6')
  })
  it('dla deski pokazuje sekundy', () => {
    expect(formatSets([{ weight: 0, reps: 45, done: true }, { weight: 0, reps: 45, done: true }], 'time')).toBe('2×45 s')
  })
})

describe('rekordy osobiste', () => {
  it('liczy szacowany 1RM wzorem Epleya', () => {
    expect(estimate1RM(100, 1)).toBe(100)
    expect(estimate1RM(100, 10)).toBe(133.3)
    expect(estimate1RM(0, 10)).toBe(0)
  })
  it('znajduje największy ciężar i 1RM', () => {
    const r = personalRecords([bench('1', 1, [[60, 10]]), bench('2', 3, [[70, 3]])], 'bench')
    expect(r.maxWeight).toBe(70)
    expect(r.best1RM).toBe(80) // 60 × (1 + 10/30)
  })
  it('wykrywa nowy rekord ciężaru', () => {
    const history = [bench('1', 1, [[60, 8]])]
    const records = findNewRecords(history, bench('2', 3, [[62.5, 8]]))
    expect(records).toEqual([{ exerciseId: 'bench', name: 'Wyciskanie', type: 'weight', value: 62.5 }])
  })
  it('wykrywa rekord 1RM przy tym samym ciężarze i większej liczbie powtórzeń', () => {
    const records = findNewRecords([bench('1', 1, [[60, 8]])], bench('2', 3, [[60, 10]]))
    expect(records[0]?.type).toBe('1rm')
  })
  it('pierwszy trening nie jest rekordem', () => {
    expect(findNewRecords([], bench('1', 1, [[60, 8]]))).toEqual([])
  })
  it('nie zgłasza rekordu, gdy wynik jest słabszy', () => {
    expect(findNewRecords([bench('1', 1, [[80, 8]])], bench('2', 3, [[70, 8]]))).toEqual([])
  })
})

describe('trening', () => {
  it('wypełnia serie wartościami z poprzedniego razu', () => {
    const day = SAMPLE_DAYS[0]
    const w = startWorkout(day, [bench('1', 1, [[70, 8], [70, 7]])])
    const b = w.exercises.find((e) => e.exerciseId === 'bench')!
    expect(b.sets.map((s) => [s.weight, s.reps])).toEqual([[70, 8], [70, 7], [70, 7]])
    expect(b.sets.every((s) => !s.done)).toBe(true)
  })
  it('bez historii bierze powtórzenia z planu', () => {
    const w = startWorkout(SAMPLE_DAYS[0], [])
    expect(w.exercises[0].sets[0]).toEqual({ weight: 0, reps: 6, done: false })
  })
  it('zapisuje tylko odhaczone serie', () => {
    const w = startWorkout(SAMPLE_DAYS[0], [])
    w.exercises[0].sets[0].done = true
    const done = finishWorkout(w)
    expect(done.exercises).toHaveLength(1)
    expect(done.exercises[0].sets).toHaveLength(1)
    expect(done.finishedAt).toBeDefined()
  })
  it('odczytuje pierwszą liczbę z celu', () => {
    expect(firstNumber('8–10')).toBe(8)
    expect(firstNumber('45 s')).toBe(45)
    expect(firstNumber('max')).toBe(0)
  })
  it('liczy objętość', () => {
    expect(workoutVolume(bench('1', 1, [[50, 10], [50, 10]]))).toBe(1000)
  })
  it('układa punkty wykresu od najstarszego', () => {
    const pts = progressSeries([bench('2', 5, [[65, 8]]), bench('1', 1, [[60, 8]])], 'bench')
    expect(pts.map((p) => p.topWeight)).toEqual([60, 65])
  })
})

describe('kopia zapasowa JSON', () => {
  it('eksport i import dają te same dane', () => {
    const data = { ...emptyData(), workouts: demoHistory(SAMPLE_DAYS) }
    expect(parseBackup(JSON.stringify(data))).toEqual(data)
  })
  it('odrzuca zły plik z czytelnym komunikatem', () => {
    expect(() => parseBackup('nie json')).toThrow('To nie jest poprawny plik JSON.')
    expect(() => parseBackup('{"version":2}')).toThrow('Nieznana wersja')
    expect(() => parseBackup('{"version":1}')).toThrow('brakuje planu')
  })
})
