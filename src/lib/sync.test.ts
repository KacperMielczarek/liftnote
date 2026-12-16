import { describe, expect, it } from 'vitest'
import type { Workout } from '../types'
import { emptyData, SAMPLE_DAYS } from './sampleData'
import { hasUserContent, mergeData } from './sync'
import { activityGrid, weekStreak } from './stats'

const w = (id: string, startedAt: number): Workout => ({ id, dayId: 'day-a', dayName: 'A', startedAt, finishedAt: startedAt + 1, exercises: [] })

// środa 16.12.2026, 12:00
const NOW = new Date(2026, 11, 16, 12).getTime()
const day = (offset: number) => NOW + offset * 86_400_000

describe('mergeData (pierwsze logowanie)', () => {
  it('sumuje treningi bez duplikatów i bierze plan z konta', () => {
    const local = { ...emptyData(), days: [], workouts: [w('a', 1), w('b', 2)] }
    const remote = { ...emptyData(), days: SAMPLE_DAYS.slice(0, 1), workouts: [w('b', 2), w('c', 3)] }
    const merged = mergeData(local, remote)
    expect(merged.workouts.map((x) => x.id)).toEqual(['a', 'b', 'c'])
    expect(merged.days).toHaveLength(1)
  })

  it('zostawia lokalny plan, gdy konto jest puste', () => {
    const local = { ...emptyData(), workouts: [w('a', 1)] }
    const remote = { ...emptyData(), days: [] }
    expect(mergeData(local, remote).days).toEqual(local.days)
  })

  it('pusta przeglądarka nie ma danych do zachowania', () => {
    expect(hasUserContent(emptyData())).toBe(false)
    expect(hasUserContent({ ...emptyData(), workouts: [w('a', 1)] })).toBe(true)
  })
})

describe('aktywność', () => {
  it('liczy serię tygodni z treningiem', () => {
    expect(weekStreak([], NOW)).toBe(0)
    // ten tydzień, poprzedni i jeszcze wcześniejszy
    expect(weekStreak([w('1', day(0)), w('2', day(-7)), w('3', day(-14))], NOW)).toBe(3)
    // w tym tygodniu jeszcze nic, ale poprzedni był – seria trwa
    expect(weekStreak([w('2', day(-7)), w('3', day(-14))], NOW)).toBe(2)
    // dziura w środku przerywa serię
    expect(weekStreak([w('1', day(0)), w('3', day(-14))], NOW)).toBe(1)
  })

  it('buduje siatkę tygodni od poniedziałku z przyszłymi dniami jako -1', () => {
    const grid = activityGrid([w('1', day(0)), w('2', day(0)), w('3', day(-2))], 2, NOW)
    expect(grid).toHaveLength(2)
    const thisWeek = grid[1].counts
    expect(thisWeek[0]).toBe(1) // poniedziałek 14.12
    expect(thisWeek[2]).toBe(2) // środa 16.12
    expect(thisWeek[3]).toBe(-1) // czwartek w przyszłości
    expect(new Date(grid[0].start).getDay()).toBe(1)
  })
})
