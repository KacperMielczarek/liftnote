import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../store'
import type { ExerciseKind } from '../types'
import { Card, ScreenTitle, Stat } from '../components/ui'
import { Icon } from '../components/Icon'
import { formatDate, shortDate } from '../lib/format'
import { personalRecords, progressSeries } from '../lib/stats'

type Metric = 'topWeight' | 'e1rm' | 'topReps'

export default function ProgressScreen() {
  const { data } = useStore()

  // lista ćwiczeń, które mają jakąkolwiek historię
  const exercises = new Map<string, { name: string; kind: ExerciseKind }>()
  for (const w of data.workouts) for (const e of w.exercises) exercises.set(e.exerciseId, { name: e.name, kind: e.kind })
  const ids = [...exercises.keys()]

  const [selected, setSelected] = useState<string>(ids[0] ?? '')
  const [metric, setMetric] = useState<Metric>('topWeight')
  const current = exercises.get(selected) ?? exercises.get(ids[0])
  const currentId = exercises.has(selected) ? selected : ids[0]

  if (!current || !currentId) {
    return (
      <div>
        <ScreenTitle title="Postępy" />
        <Card className="py-10 text-center text-muted">Wykresy pojawią się po pierwszym zapisanym treningu.</Card>
      </div>
    )
  }

  const isWeight = current.kind === 'weight'
  const activeMetric: Metric = isWeight ? metric : 'topReps'
  const points = progressSeries(data.workouts, currentId)
  const rec = personalRecords(data.workouts, currentId)
  const unit = isWeight ? 'kg' : current.kind === 'time' ? 's' : 'powt.'
  const first = points[0]?.[activeMetric] ?? 0
  const last = points[points.length - 1]?.[activeMetric] ?? 0
  const change = Math.round((last - first) * 10) / 10

  return (
    <div className="pb-28">
      <ScreenTitle title="Postępy" subtitle="Wykres i rekordy dla każdego ćwiczenia" />

      <select
        value={currentId}
        onChange={(e) => setSelected(e.target.value)}
        className="mb-3 w-full appearance-none rounded-lg border border-line bg-card px-4 py-3.5 text-lg font-bold outline-none"
        aria-label="Wybierz ćwiczenie"
      >
        {ids.map((id) => (
          <option key={id} value={id}>
            {exercises.get(id)!.name}
          </option>
        ))}
      </select>

      <Card className="mb-3 !px-2">
        <div className="mb-2 flex items-center justify-between px-2">
          <div>
            <div className="font-display text-6xl font-extrabold leading-none">
              {last} <span className="text-base font-semibold text-muted">{unit}</span>
            </div>
            <div className={`text-sm font-semibold ${change >= 0 ? 'text-accent' : 'text-red-500'}`}>
              {change >= 0 ? '+' : ''}
              {change} {unit} od {points[0] ? shortDate(points[0].date) : '—'}
            </div>
          </div>
          {isWeight && (
            <div className="flex rounded-md border border-line p-0.5 text-sm font-semibold">
              {(
                [
                  ['topWeight', 'Ciężar'],
                  ['e1rm', '1RM'],
                ] as const
              ).map(([m, label]) => (
                <button key={m} onClick={() => setMetric(m)} className={`rounded-lg px-3 py-1.5 ${activeMetric === m ? 'bg-accent text-accent-ink' : 'text-muted'}`}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {points.length < 2 ? (
          <p className="px-2 py-8 text-center text-sm text-muted">Wykres pojawi się po drugim treningu z tym ćwiczeniem.</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={shortDate} stroke="var(--muted)" fontSize={11} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis stroke="var(--muted)" fontSize={11} tickLine={false} axisLine={false} domain={['dataMin - 5', 'dataMax + 5']} allowDecimals={false} />
                <Tooltip
                  labelFormatter={(v) => formatDate(Number(v))}
                  formatter={(v) => [`${v} ${unit}`, activeMetric === 'e1rm' ? 'szac. 1RM' : 'najlepsza seria']}
                  contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)' }}
                />
                <Area type="monotone" dataKey={activeMetric} stroke="var(--accent)" strokeWidth={3} fill="url(#fill)" dot={{ r: 3, fill: 'var(--accent)' }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="mb-6 grid grid-cols-3 gap-2">
        {isWeight ? (
          <>
            <Stat value={`${rec.maxWeight} kg`} label="max ciężar" />
            <Stat value={`${rec.best1RM} kg`} label="szac. 1RM" />
            <Stat value={points.length} label="treningów" />
          </>
        ) : (
          <>
            <Stat value={`${rec.maxReps} ${unit}`} label="najlepsza seria" />
            <Stat value={points.length} label="treningów" />
            <Stat value={points[0] ? shortDate(points[0].date) : '—'} label="od" />
          </>
        )}
      </div>

      <h2 className="mb-2 flex items-center gap-2 px-1 text-lg font-extrabold">
        <Icon name="trophy" className="size-5 text-gold" /> Rekordy osobiste
      </h2>
      <Card className="!p-0">
        <ul className="divide-y divide-line">
          {ids.map((id) => {
            const ex = exercises.get(id)!
            const r = personalRecords(data.workouts, id)
            return (
              <li key={id}>
                <button onClick={() => setSelected(id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                  <span className={id === currentId ? 'font-bold text-accent' : ''}>{ex.name}</span>
                  <span className="font-bold">
                    {ex.kind === 'weight' ? `${r.maxWeight} kg` : `${r.maxReps} ${ex.kind === 'time' ? 's' : 'powt.'}`}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}
