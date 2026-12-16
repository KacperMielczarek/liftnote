import { useEffect, useState } from 'react'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Liczba, która narasta od zera do `target` (easing: szybko na start, miękko na końcu). */
export function useCountUp(target: number, ms = 900): number {
  const [value, setValue] = useState(() => (reduced() ? target : 0))
  useEffect(() => {
    if (reduced()) {
      setValue(target)
      return
    }
    const t0 = performance.now()
    let raf = requestAnimationFrame(function tick(now) {
      const p = Math.min(1, (now - t0) / ms)
      setValue(target * (1 - Math.pow(1 - p, 4)))
      if (p < 1) raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return value
}
