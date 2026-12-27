import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { cx } from '../lib/cx'
import { money, shortDate } from '../shared/format'
import type { Point } from '../shared/series'

/*
  Revenue (solid white) over cost (dashed grey), with the margin between them
  hatched, as in the reference. Hover or focus and use the arrow keys to read
  any day. `compact` drops the axis for the hero card.
*/
export function LineChart({
  points,
  height = 240,
  compact = false,
  label,
  className,
  revenueLabel = 'Revenue',
  costLabel = 'Cost',
}: {
  points: Point[]
  height?: number
  compact?: boolean
  label: string
  className?: string
  revenueLabel?: string
  costLabel?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [active, setActive] = useState<number | null>(null)
  const hatch = useId().replace(/:/g, '')

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    setWidth(el.clientWidth || 600)
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(e.contentRect.width, 120)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const padTop = compact ? 14 : 16
  const padBottom = compact ? 6 : 28
  const padX = compact ? 6 : 0
  const innerH = height - padTop - padBottom

  const geo = useMemo(() => {
    const max = Math.max(...points.map((p) => p.revenue)) * 1.06
    const min = compact ? Math.min(...points.map((p) => p.cost)) * 0.55 : 0
    const x = (i: number) => padX + (i / Math.max(points.length - 1, 1)) * (width - padX * 2)
    const y = (v: number) => padTop + innerH - ((v - min) / (max - min)) * innerH
    const line = (key: 'revenue' | 'cost') => points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')
    const rev = line('revenue')
    const cost = line('cost')
    const band =
      rev +
      ' ' +
      points
        .map((_, j) => {
          const i = points.length - 1 - j
          return `L${x(i).toFixed(1)},${y(points[i].cost).toFixed(1)}`
        })
        .join(' ') +
      ' Z'
    const ticks = compact ? [] : [0.25, 0.5, 0.75, 1].map((f) => ({ v: max * f, y: y(max * f) }))
    return { x, y, rev, cost, band, ticks }
  }, [points, width, innerH, padTop, padX, compact])

  // Reset the cursor when the data set changes (range switch).
  useEffect(() => setActive(null), [points])

  const onMove = (clientX: number) => {
    const rect = wrap.current?.getBoundingClientRect()
    if (!rect) return
    const r = (clientX - rect.left - padX) / (rect.width - padX * 2)
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(r * (points.length - 1)))))
  }

  const onKey = (e: KeyboardEvent) => {
    const last = points.length - 1
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      setActive((a) => {
        const cur = a ?? last
        return Math.max(0, Math.min(last, cur + (e.key === 'ArrowRight' ? 1 : -1)))
      })
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(last)
    } else if (e.key === 'Escape') setActive(null)
  }

  const last = points.length - 1
  const at = active ?? null
  const p = at !== null ? points[at] : null
  const tipLeft = at !== null ? geo.x(at) : 0
  const tipFlip = tipLeft > width * 0.62

  return (
    <div className={cx('relative min-w-0', className)}>
      <div
        ref={wrap}
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to read each day.`}
        onPointerMove={(e) => onMove(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        className="relative rounded-control-sm outline-offset-4"
        style={{ height }}
      >
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 block overflow-visible" aria-hidden>
          <defs>
            <pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke="var(--color-line-strong)" strokeWidth="1.2" />
            </pattern>
          </defs>
          {geo.ticks.map((t) => (
            <line key={t.v} x1={0} x2={width} y1={t.y} y2={t.y} stroke="var(--color-line)" />
          ))}
          <line x1={padX} x2={width - padX} y1={padTop + innerH} y2={padTop + innerH} stroke="var(--color-line)" />
          <path d={geo.band} fill={`url(#${hatch})`} className="animate-fade-in" />
          <path d={geo.cost} fill="none" stroke="var(--color-muted)" strokeWidth="1.4" strokeDasharray="2 3" />
          <path d={geo.rev} fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray="1" className="animate-draw" />
          {at === null && (
            <>
              <circle cx={geo.x(last)} cy={geo.y(points[last].cost)} r="2.5" fill="var(--color-silver)" />
              <circle cx={geo.x(last)} cy={geo.y(points[last].revenue)} r="4" fill="var(--color-ink)" />
            </>
          )}
          {p && at !== null && (
            <>
              <line x1={geo.x(at)} x2={geo.x(at)} y1={padTop - 6} y2={padTop + innerH} stroke="var(--color-muted)" />
              <circle cx={geo.x(at)} cy={geo.y(p.cost)} r="3" fill="var(--color-panel-2)" stroke="var(--color-silver)" strokeWidth="1.5" />
              <circle cx={geo.x(at)} cy={geo.y(p.revenue)} r="4" fill="var(--color-ink)" />
            </>
          )}
          {!compact &&
            geo.ticks.map((t) => (
              <text key={`l${t.v}`} x={4} y={t.y - 6} fill="var(--color-faint)" fontSize="11" fontFamily="var(--font-mono)">
                {t.v >= 1000 ? `GH₵${(t.v / 1000).toFixed(1)}k` : `GH₵${Math.round(t.v)}`}
              </text>
            ))}
          {!compact && points.length > 1 && (
            <>
              <text x={0} y={height - 6} fill="var(--color-faint)" fontSize="11" fontFamily="var(--font-mono)">
                {shortDate(points[0].date)}
              </text>
              <text x={width} y={height - 6} fill="var(--color-faint)" fontSize="11" fontFamily="var(--font-mono)" textAnchor="end">
                {shortDate(points[last].date)}
              </text>
            </>
          )}
        </svg>
        {p && at !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-max min-w-[150px] rounded-control-sm border border-line-strong bg-bar/95 px-3 py-2 text-[12px] shadow-float backdrop-blur"
            style={{ left: tipLeft, transform: `translateX(${tipFlip ? 'calc(-100% - 12px)' : '12px'})` }}
          >
            <div className="text-muted">{shortDate(p.date)}</div>
            <div className="tabular mt-1 flex justify-between gap-4 text-ink">
              <span>{revenueLabel}</span>
              <span>{money(p.revenue)}</span>
            </div>
            <div className="tabular flex justify-between gap-4 text-muted">
              <span>{costLabel}</span>
              <span>{money(p.cost)}</span>
            </div>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {p ? `${shortDate(p.date)}: ${revenueLabel} ${money(p.revenue)}, ${costLabel} ${money(p.cost)}` : ''}
      </p>
    </div>
  )
}

/** The reference's legend: a solid and a dashed swatch with values. */
export function ChartLegend({ items, className }: { items: { label: string; value?: string; dashed?: boolean }[]; className?: string }) {
  return (
    <div className={cx('flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-muted', className)}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-2">
          <span aria-hidden className={cx('inline-block w-3.5', it.dashed ? 'border-t border-dashed border-muted' : 'h-[2px] bg-ink')} />
          {it.label}
          {it.value && <span className="tabular">{it.value}</span>}
        </span>
      ))}
    </div>
  )
}
