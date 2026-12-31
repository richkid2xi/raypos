import { useEffect, useId, useMemo, useRef, useState } from 'react'

const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const pad = (n: number) => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const fmt = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Pick a date'
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
}
const monthTitle = (y: number, m: number) =>
  new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m, 1)))

export function DateField({
  label,
  value,
  onChange,
  min,
  max,
  className = '',
  compact,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  className?: string
  compact?: boolean
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const initial = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date().toISOString().slice(0, 10)
  const [view, setView] = useState(() => ({ y: Number(initial.slice(0, 4)), m: Number(initial.slice(5, 7)) - 1 }))

  const days = useMemo(() => {
    const first = new Date(Date.UTC(view.y, view.m, 1))
    const offset = (first.getUTCDay() + 6) % 7
    const total = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate()
    const cells: (string | null)[] = Array.from({ length: offset }, () => null)
    for (let d = 1; d <= total; d++) cells.push(iso(view.y, view.m, d))
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
  }, [view])

  function align() {
    const control = toggle.current
    const menu = popup.current
    if (!control || !menu) return
    const rect = control.getBoundingClientRect()
    const width = 288
    const height = menu.offsetHeight || 320
    const viewportHeight = window.innerHeight
    const below = viewportHeight - rect.bottom - 10
    const above = rect.top - 10
    const upward = below < height && above > below
    Object.assign(menu.style, {
      width: `${Math.min(width, window.innerWidth - 16)}px`,
      left: `${Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))}px`,
      top: upward ? 'auto' : `${rect.bottom + 6}px`,
      bottom: upward ? `${viewportHeight - rect.top + 6}px` : 'auto',
    })
  }

  useEffect(() => {
    if (!open) return
    const menu = popup.current
    const control = toggle.current
    if (!menu || !control) return
    setView({ y: Number(initial.slice(0, 4)), m: Number(initial.slice(5, 7)) - 1 })
    menu.showPopover()
    align()
    const onResize = () => align()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target) && !menu.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => {
      if (menu.matches(':popover-open')) menu.hidePopover()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open, initial])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); toggle.current?.focus({ preventScroll: true }) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const move = (delta: number) => setView(current => {
    const next = new Date(Date.UTC(current.y, current.m + delta, 1))
    return { y: next.getUTCFullYear(), m: next.getUTCMonth() }
  })

  function pick(day: string) {
    onChange(day)
    setOpen(false)
    toggle.current?.focus({ preventScroll: true })
  }

  return <div ref={root} className={`min-w-0 ${className}`}>
    <button
      ref={toggle}
      type="button"
      aria-label={`${label}: ${fmt(value)}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={id}
      onClick={() => setOpen(o => !o)}
      className={`flex ${compact ? 'h-10' : 'h-11'} w-full items-center justify-between gap-2 rounded-xl border border-line bg-soft px-3 text-left text-sm font-medium text-ink transition-colors duration-150 ease-out hover:bg-raise focus-visible:border-accent aria-expanded:border-accent`}
    >
      <span className="min-w-0 truncate font-mono">{fmt(value)}</span>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>
    </button>
    <div
      ref={popup}
      id={id}
      popover="manual"
      role="dialog"
      aria-label={label}
      className="fixed inset-auto m-0 rounded-xl border border-line bg-panel p-3 text-ink open:animate-drop"
    >
      <div className="flex items-center justify-between gap-2 pb-2">
        <button type="button" aria-label="Previous month" onClick={() => move(-1)} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m14 6-6 6 6 6"/></svg>
        </button>
        <strong className="text-sm font-semibold">{monthTitle(view.y, view.m)}</strong>
        <button type="button" aria-label="Next month" onClick={() => move(1)} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m10 6 6 6-6 6"/></svg>
        </button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 pb-1 text-center text-[13px] font-semibold text-muted">
        {DAYS.map(day => <span key={day} className="py-1">{day}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day, index) => {
          if (!day) return <span key={`empty-${index}`} />
          const disabled = Boolean((min && day < min) || (max && day > max))
          const selected = day === value
          const today = day === new Date().toISOString().slice(0, 10)
          return <button
            key={day}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            aria-label={fmt(day)}
            onClick={() => pick(day)}
            className={`grid h-9 place-items-center rounded-lg text-[13px] font-medium tabular-nums transition-colors duration-150 disabled:cursor-not-allowed disabled:text-muted disabled:opacity-40 ${selected ? 'bg-primary text-white hover:bg-primary/90' : today ? 'bg-tint text-accent hover:bg-raise' : 'text-ink hover:bg-soft'}`}
          >{Number(day.slice(8))}</button>
        })}
      </div>
    </div>
  </div>
}
