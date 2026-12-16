import { useStore } from '../store'
import { activityGrid, weekStart, weekStreak, workoutVolume } from '../lib/stats'
import { formatVolume } from '../lib/format'
import { Icon } from './Icon'
import { useCountUp } from '../lib/useCountUp'

const WEEKS = 16
const DAY_LABELS = ['P', 'W', 'Ś', 'C', 'P', 'S', 'N']

/** Karta na ekranie startowym: ten tydzień, seria tygodni i mapa aktywności. */
export function ActivityCard() {
  const { data } = useStore()
  const grid = activityGrid(data.workouts, WEEKS)
  const streak = weekStreak(data.workouts)
  const thisWeek = data.workouts.filter((w) => w.startedAt >= weekStart(Date.now()))
  const volume = thisWeek.reduce((sum, w) => sum + workoutVolume(w), 0)

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-line bg-card">
      <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
        <Metric value={<Count n={thisWeek.length} />} label="w tym tygodniu" />
        <Metric
          value={
            <span className="inline-flex items-center gap-1">
              {streak > 0 && <Icon name="flame" className="size-6 text-gold" />}
              <Count n={streak} />
            </span>
          }
          label={streak === 1 ? 'tydzień z rzędu' : 'tyg. z rzędu'}
        />
        <Metric value={<Count n={volume} format={formatVolume} />} label="objętość tyg." />
      </div>

      <div className="flex gap-2 p-4">
        <div className="grid grid-rows-7 gap-[3px] pr-0.5 text-[9px] font-semibold leading-none text-muted">
          {DAY_LABELS.map((l, i) => (
            <span key={i} className="flex h-full items-center">{i % 2 === 0 ? l : ''}</span>
          ))}
        </div>
        <div className="grid flex-1 grid-flow-col gap-[3px]" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}>
          {grid.map((week, wi) => (
            <div key={week.start} className="grid grid-rows-7 gap-[3px]">
              {week.counts.map((c, i) => (
                <span
                  key={i}
                  style={{ '--d': `${300 + wi * 28 + i * 14}ms` } as React.CSSProperties}
                  className={`animate-cell aspect-square rounded-[3px] ${
                    c < 0 ? 'bg-transparent' : c === 0 ? 'bg-line/70' : c === 1 ? 'bg-accent/70' : 'bg-accent'
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Count({ n, format = (v: number) => String(Math.round(v)) }: { n: number; format?: (v: number) => string }) {
  return <>{format(useCountUp(n))}</>
}

function Metric({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="px-2 py-3 text-center">
      <div className="font-display text-4xl font-bold leading-none tabular-nums">{value}</div>
      <div className="mt-1 text-[11px] font-medium uppercase tracking-wide text-muted">{label}</div>
    </div>
  )
}
