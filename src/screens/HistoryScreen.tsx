import { useState } from 'react'
import { useStore } from '../store'
import { Card, ConfirmButton, ScreenTitle, Stat, btn } from '../components/ui'
import { Icon } from '../components/Icon'
import { formatDate, formatDuration, formatVolume } from '../lib/format'
import { formatSets, workoutVolume } from '../lib/stats'

export function HistoryScreen() {
  const { data, update } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const workouts = [...data.workouts].sort((a, b) => b.startedAt - a.startedAt)

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const thisMonth = workouts.filter((w) => w.startedAt >= monthStart.getTime()).length
  const totalVolume = workouts.reduce((sum, w) => sum + workoutVolume(w), 0)

  return (
    <div className="pb-28">
      <ScreenTitle title="Historia" subtitle="Wszystkie zapisane treningi" />

      <div className="mb-4 grid grid-cols-3 gap-2">
        <Stat value={workouts.length} label="treningów" />
        <Stat value={thisMonth} label="w tym miesiącu" />
        <Stat value={formatVolume(totalVolume)} label="podniesione" />
      </div>

      {workouts.length === 0 && (
        <Card className="py-10 text-center text-muted">
          Tu pojawią się Twoje treningi.
          <br />
          Zacznij pierwszy w zakładce „Trening”.
        </Card>
      )}

      <div className="space-y-2">
        {workouts.map((w) => {
          const isOpen = open === w.id
          return (
            <Card key={w.id} className="!p-0">
              <button onClick={() => setOpen(isOpen ? null : w.id)} className="flex w-full items-center gap-3 p-4 text-left">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
                  <Icon name="dumbbell" className="size-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{w.dayName}</div>
                  <div className="text-sm text-muted">
                    {formatDate(w.startedAt, true)}
                    {w.finishedAt && ` · ${formatDuration(w.finishedAt - w.startedAt)}`}
                  </div>
                </div>
                <div className="text-right text-sm font-semibold">{formatVolume(workoutVolume(w))}</div>
                <Icon name={isOpen ? 'up' : 'down'} className="size-4 text-muted" />
              </button>
              {isOpen && (
                <div className="border-t border-line px-4 pb-4 pt-3">
                  <ul className="space-y-1.5 text-sm">
                    {w.exercises.map((e) => (
                      <li key={e.exerciseId} className="flex justify-between gap-3">
                        <span>{e.name}</span>
                        <span className="text-right font-semibold">{formatSets(e.sets, e.kind)}</span>
                      </li>
                    ))}
                  </ul>
                  <ConfirmButton
                    onConfirm={() => update((d) => ({ ...d, workouts: d.workouts.filter((x) => x.id !== w.id) }))}
                    confirmText="Stuknij jeszcze raz, żeby usunąć"
                    className={`${btn.ghost} mt-3 border border-transparent`}
                  >
                    <Icon name="trash" className="size-4" /> Usuń trening
                  </ConfirmButton>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
