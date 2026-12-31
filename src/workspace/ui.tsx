import { useEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Loader2, MoreHorizontal, Search, SlidersHorizontal, X } from 'lucide-react'
import { AnimatedValue, useScrollLock } from './workspace-ui'

/*
  RayPos Geo-Brutalist UI Primitives
  - Radius: 0 everywhere
  - Borders: 2px solid var(--surface-line) on major blocks & controls; 1px dividers between table rows
  - Hard 4px offset shadow (.rp-overlay-shadow) ONLY on overlays (drawers, dialogs, dropdowns, toasts)
  - Type: Archivo (800 titles/numbers, 600 labels, 500 body) · IBM Plex Mono (money, qty, codes)
  - Minimum font size: 13px
*/

export const btnBase =
  'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-line px-4 text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-150 ease-out active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50'
export const btnPrimary = `${btnBase} bg-brand text-white border-line hover:bg-[var(--brand-hover)]`
export const btnOutline = `${btnBase} bg-panel text-ink hover:bg-soft`
export const btnDanger = `${btnBase} bg-[var(--status-red)] text-white border-line hover:opacity-90`
export const inputBase =
  'h-10 w-full min-w-0 rounded-md border border-line bg-panel px-3 text-[15px] font-medium text-ink placeholder:text-muted transition-colors duration-150 hover:bg-soft/40 focus:border-brand focus:outline-none'

/* ---------------- StatusBadge (solid blocks with crisp white text) ---------------- */
export type StatusTone = 'good' | 'warn' | 'bad' | 'violet' | 'grey' | 'brand'
const toneStyles: Record<StatusTone, string> = {
  good: 'bg-[var(--status-green-solid)] text-white',
  warn: 'bg-[var(--status-amber-solid)] text-white',
  bad: 'bg-[var(--status-red-solid)] text-white',
  violet: 'bg-[var(--status-violet-solid)] text-white',
  grey: 'bg-[var(--status-grey-solid)] text-white',
  brand: 'bg-brand text-white',
}
export function StatusBadge({ tone = 'grey', children }: { tone?: StatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[13px] leading-[1.2] font-semibold whitespace-nowrap ${toneStyles[tone]}`}>
      {children}
    </span>
  )
}

/* ---------------- ActionButton (press -> spinner -> check) ---------------- */
export function ActionButton({
  variant = 'primary',
  busy = false,
  done = false,
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'danger'
  busy?: boolean
  done?: boolean
}) {
  const styles = variant === 'primary' ? btnPrimary : variant === 'danger' ? btnDanger : btnOutline
  return (
    <button className={`${styles} ${className}`} disabled={busy || rest.disabled} {...rest}>
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : done ? <Check className="size-4" aria-hidden="true" /> : null}
      {children}
    </button>
  )
}

/* ---------------- PageHeader (title 28px/800, tight layout) ---------------- */
export function PageHeader({
  title,
  tag,
  actions,
}: {
  title: string
  tag?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <h1 className="text-[28px] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink">{title}</h1>
        {tag}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/* ---------------- MetricBand (single flat 2px-bordered block split by 1px/2px dividers) ---------------- */
export type MetricItem = {
  id: string
  label: string
  value: string | number
  tone?: 'default' | 'warn' | 'bad' | 'good'
  active?: boolean
  onClick?: () => void
}
export function ProgressBar({ value, max = 100, label, tone = 'primary', className = '' }: { value: number; max?: number; label?: string; tone?: 'primary' | 'success' | 'warning' | 'danger'; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const color = tone === 'primary' ? 'bg-primary' : tone === 'success' ? 'bg-success' : tone === 'warning' ? 'bg-warning' : 'bg-danger'
  return (
    <div className={className}>
      {label && <div className="mb-1 flex items-center justify-between text-[12px] font-medium text-muted"><span>{label}</span><span>{pct.toFixed(0)}%</span></div>}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-soft">
        <div className={`h-full rounded-full transition-[width] duration-700 ease-out ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function MetricBand({ items, label = 'Summary metrics', size = 'default' }: { items: MetricItem[]; label?: string; size?: 'default' | 'lg' }) {
  const valueTone = (tone: MetricItem['tone'], active?: boolean) => {
    if (active) return 'text-white'
    if (tone === 'bad') return 'text-[var(--status-red)]'
    if (tone === 'warn') return 'text-[var(--status-amber)]'
    if (tone === 'good') return 'text-[var(--status-green)]'
    return 'text-ink'
  }

  const px = size === 'lg' ? 'px-5' : 'px-4'
  const py = size === 'lg' ? 'py-4' : 'py-3'
  const labelSize = size === 'lg' ? 'text-[14px]' : 'text-[13px]'
  const valueSize = size === 'lg' ? 'text-[26px]' : 'text-[24px]'

  return (
    <section
      aria-label={label}
      className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-panel md:grid-cols-4"
    >
      {items.map((item, i) => {
        const interactive = typeof item.onClick === 'function'
        const borders = [
          i >= 2 ? 'border-t border-line md:border-t-0' : '',
          i % 2 === 1 ? 'border-l border-line' : '',
          i > 0 ? 'md:border-l md:border-line' : '',
        ].join(' ')
        const inner = (
          <>
            <span className={`block ${labelSize} font-semibold ${item.active ? 'text-white/85' : 'text-muted'}`}>{item.label}</span>
            <span className={`mt-1 block font-mono ${valueSize} leading-none font-semibold tabular-nums whitespace-nowrap ${valueTone(item.tone, item.active)}`}>
              {typeof item.value === 'number' ? <AnimatedValue value={item.value} format={n => Math.round(n).toLocaleString('en-GH')}/> : item.value}
            </span>
          </>
        )
        return interactive ? (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.active}
            onClick={item.onClick}
            className={`relative ${px} ${py} text-left transition-colors duration-150 ease-out ${borders} ${
              item.active ? 'bg-primary text-white' : 'bg-panel hover:bg-soft'
            }`}
          >
            {inner}
            {item.active && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-white/80"/>}
          </button>
        ) : (
          <div key={item.id} className={`${px} ${py} ${borders}`}>
            {inner}
          </div>
        )
      })}
    </section>
  )
}

/* ---------------- SelectMenu (custom square dropdown replacing ALL native selects) ---------------- */
export type SelectOption = { value: string; label: string }
export function SelectMenu({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select…',
  className = '',
  searchable,
}: {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  searchable?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const [canScrollDown, setCanScrollDown] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const showSearch = searchable ?? options.length > 5

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter(o => o.label.toLowerCase().includes(q)) : options
  }, [options, query])

  const selected = options.find(o => o.value === value)

  useEffect(() => {
    if (!open) return
    setQuery('')
    const idx = Math.max(0, options.findIndex(o => o.value === value))
    setHighlight(idx)
    const onOutside = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, options, value])

  useEffect(() => {
    const el = listRef.current
    if (!el || !open) return
    const check = () => setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 2)
    check()
    el.addEventListener('scroll', check, { passive: true })
    return () => el.removeEventListener('scroll', check)
  }, [open, filtered.length])

  useEffect(() => {
    if (!open) return
    listRef.current?.querySelectorAll<HTMLButtonElement>('button')[highlight]?.scrollIntoView({ block: 'nearest' })
  }, [highlight, open, filtered.length])

  const onTriggerKey = (e: React.KeyboardEvent) => {
    if (open) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setHighlight(h => Math.min(filtered.length - 1, h + 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlight(h => Math.max(0, h - 1))
      } else if (e.key === 'Home') {
        e.preventDefault()
        setHighlight(0)
      } else if (e.key === 'End') {
        e.preventDefault()
        setHighlight(Math.max(0, filtered.length - 1))
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
      } else if ((e.key === 'Enter' || e.key === ' ') && filtered[highlight]) {
        e.preventDefault()
        onChange(filtered[highlight].value)
        setOpen(false)
      }
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (e.key === 'ArrowUp') setHighlight(Math.max(0, options.length - 1))
      setOpen(true)
    }
  }

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight(h => Math.min(filtered.length - 1, h + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight(h => Math.max(0, h - 1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setHighlight(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setHighlight(Math.max(0, filtered.length - 1))
    } else if (e.key === 'Enter' && filtered[highlight]) {
      e.preventDefault()
      onChange(filtered[highlight].value)
      setOpen(false)
    }
  }

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
        onKeyDown={onTriggerKey}
        className="flex h-10 w-full min-w-[140px] items-center justify-between gap-2 rounded-md border border-line bg-panel px-3 text-[14px] font-semibold text-ink transition-colors duration-150 hover:bg-soft aria-expanded:border-accent"
      >
        <span className="truncate">{selected?.label ?? placeholder}</span>
        <ChevronDown className={`size-4 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          onKeyDown={onListKey}
          className="absolute top-full left-0 z-50 mt-1 w-full min-w-[200px] animate-drop overflow-hidden rounded-xl border border-line bg-panel"
        >
          {showSearch && (
            <div className="border-b border-line p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  autoFocus
                  type="text"
                  aria-label={`Filter ${label}`}
                  placeholder="Type to search…"
                  value={query}
                  onChange={e => {
                    setQuery(e.target.value)
                    setHighlight(0)
                  }}
                  className="h-9 w-full border border-line bg-page pr-2 pl-8 text-[14px] font-medium text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                />
              </div>
            </div>
          )}
          <div className="relative">
            <ul ref={listRef} role="listbox" aria-label={label} style={canScrollDown ? { maskImage: 'linear-gradient(to bottom, #000 calc(100% - 22px), transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, #000 calc(100% - 22px), transparent 100%)' } : undefined} className="rp-no-scrollbar max-h-[220px] overflow-y-auto overscroll-contain">
              {filtered.map((opt, idx) => {
                const isSelected = opt.value === value
                const isActive = idx === highlight
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlight(idx)}
                      onClick={() => {
                        onChange(opt.value)
                        setOpen(false)
                      }}
                      className={`flex h-10 w-full items-center justify-between gap-2 px-3 text-left text-[14px] font-medium whitespace-nowrap ${
                        isSelected
                          ? 'bg-brand text-white'
                          : isActive
                            ? 'bg-soft text-ink'
                            : 'bg-panel text-ink hover:bg-soft'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check className="size-4 shrink-0" aria-hidden="true" />}
                    </button>
                  </li>
                )
              })}
              {filtered.length === 0 && <li className="px-3 py-4 text-center text-[13px] text-muted">No matches</li>}
            </ul>
            {canScrollDown && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-6 border-t border-faintline bg-panel/80 text-center text-[13px] leading-6 font-semibold text-muted"
              >
                ↓
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------- Toolbar ---------------- */
export function Toolbar({
  search,
  onSearch,
  placeholder = 'Search…',
  searchLabel = 'Search',
  filters,
  activeFilterCount = 0,
}: {
  search: string
  onSearch: (v: string) => void
  placeholder?: string
  searchLabel?: string
  filters?: ReactNode
  activeFilterCount?: number
}) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            aria-label={searchLabel}
            value={search}
            onChange={e => onSearch(e.target.value)}
            placeholder={placeholder}
            className={`${inputBase} pl-9`}
          />
        </div>
        {filters && (
          <>
            <div className="hidden items-center gap-2 md:flex">{filters}</div>
            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(v => !v)}
              className={`${btnOutline} md:hidden ${activeFilterCount > 0 ? 'bg-brand text-white' : ''}`}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          </>
        )}
      </div>
      {filters && filtersOpen && (
        <div className="flex flex-wrap items-center gap-2 border border-line bg-panel p-3 md:hidden">
          {filters}
        </div>
      )}
    </div>
  )
}

/* ---------------- ActionMenu ("..." dropdown overlay) ---------------- */
export type MenuEntry = { label: string; onSelect: () => void; danger?: boolean; icon?: ReactNode }
export function ActionMenu({
  label,
  items,
  align = 'right',
}: {
  label: string
  items: MenuEntry[]
  align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onOutside = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={e => {
          e.stopPropagation()
          setOpen(v => !v)
        }}
        className="inline-grid size-10 place-items-center border border-line bg-panel text-ink hover:bg-soft"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-full z-50 mt-1 min-w-[190px] animate-drop overflow-hidden rounded-xl border border-line bg-panel ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={e => {
                e.stopPropagation()
                setOpen(false)
                item.onSelect()
              }}
              className={`flex h-10 w-full items-center gap-2 px-3 text-left text-[14px] font-semibold whitespace-nowrap ${
                idx > 0 ? 'border-t border-faintline' : ''
              } ${item.danger ? 'text-[var(--status-red)] hover:bg-[var(--status-red)] hover:text-white' : 'text-ink hover:bg-brand hover:text-white'}`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- DataTable (solid ink header, 44px rows, stacked on phones) ---------------- */
export type Column<T> = {
  key: string
  header: string
  align?: 'left' | 'right'
  nowrap?: boolean
  render: (row: T) => ReactNode
}
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  highlightId,
  emptyTitle,
  emptyBody,
  emptyAction,
  mobileCard,
  ariaLabel,
}: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  onRowClick?: (row: T) => void
  highlightId?: string | number | null
  emptyTitle: string
  emptyBody?: string
  emptyAction?: ReactNode
  mobileCard: (row: T) => ReactNode
  ariaLabel: string
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-panel px-4 py-12 text-center">
        <p className="text-[18px] font-extrabold text-ink">{emptyTitle}</p>
        {emptyBody && <p className="mt-1 text-[15px] text-muted">{emptyBody}</p>}
        {emptyAction && <div className="mt-4">{emptyAction}</div>}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-panel">
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block" role="region" aria-label={ariaLabel}>
        <table className="w-full text-left text-[15px]">
          <thead className="rp-thead border-b border-line">
            <tr>
              {columns.map(col => (
                <th
                  key={col.key}
                  scope="col"
                  className={`h-11 px-4 text-[13px] font-semibold whitespace-nowrap ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-faintline">
            {rows.map((row, index) => {
              const id = rowKey(row)
              const highlighted = highlightId === id
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  style={{ animationDelay: `${Math.min(index, 10) * 24}ms` }}
                  className={`h-11 animate-arrive transition-colors duration-150 ${onRowClick ? 'cursor-pointer hover:bg-hover' : ''} ${highlighted ? 'animate-row-flash' : ''}`}
                >
                  {columns.map(col => (
                    <td
                      key={col.key}
                      className={`px-4 py-2 ${col.align === 'right' ? 'text-right font-mono tabular-nums' : 'text-left'} ${col.nowrap ? 'whitespace-nowrap' : ''}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Stacked phone rows (<768px) */}
      <ul className="divide-y divide-faintline md:hidden" aria-label={ariaLabel}>
        {rows.map((row, index) => {
          const id = rowKey(row)
          const highlighted = highlightId === id
          return (
            <li
              key={id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              style={{ animationDelay: `${Math.min(index, 10) * 24}ms` }}
              className={`animate-arrive p-3 transition-colors duration-150 ${onRowClick ? 'cursor-pointer active:bg-hover' : ''} ${highlighted ? 'animate-row-flash' : ''}`}
            >
              {mobileCard(row)}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ---------------- Compact Dialog (420px wide, height fits content) ---------------- */
export function Dialog({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  useScrollLock(true)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 animate-arrive bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-[420px] animate-arrive overflow-hidden rounded-xl border border-line bg-panel">
        <header className="flex h-12 items-center justify-between gap-2 bg-brand px-4 text-white">
          <h2 className="truncate text-[16px] font-extrabold">{title}</h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="inline-grid size-8 place-items-center bg-white text-brand hover:opacity-90"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        <div className="rp-slim-scroll max-h-[min(70dvh,560px)] overflow-y-auto overscroll-contain p-4">{children}</div>
        {footer && <footer className="flex items-center justify-end gap-2 border-t border-line bg-page px-4 py-3">{footer}</footer>}
      </div>
    </div>
  )
}

/* ---------------- Drawer (440px, solid blue header, pinned bottom actions, full screen on phones) ---------------- */
export function Drawer({
  title,
  onClose,
  children,
  footer,
  tabs,
  activeTab,
  onTabChange,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  tabs?: { id: string; label: string }[]
  activeTab?: string
  onTabChange?: (id: string) => void
}) {
  useScrollLock(true)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 z-40 animate-arrive bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="relative z-50 flex h-full w-full max-w-[460px] animate-drawer-in flex-col border-l border-line bg-panel">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-brand px-5 py-4 text-white">
          <h2 className="truncate text-[18px] font-extrabold">{title}</h2>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="inline-grid size-9 shrink-0 place-items-center bg-white text-brand transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        {tabs && tabs.length > 0 && (
          <div className="flex shrink-0 gap-1 border-b border-line bg-page px-4 pt-3" role="tablist">
            {tabs.map(t => {
              const active = t.id === activeTab
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange?.(t.id)}
                  className={`relative h-10 shrink-0 px-3.5 text-[13px] font-semibold transition-colors duration-200 ${active ? 'text-ink' : 'text-muted hover:text-ink'}`}
                >
                  {t.label}
                  <span aria-hidden="true" className={`pointer-events-none absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-primary transition-transform duration-300 ease-out ${active ? 'scale-x-100' : 'scale-x-0'}`}/>
                </button>
              )
            })}
          </div>
        )}
        <div className="rp-slim-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
        {footer && <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-page px-5 py-3">{footer}</footer>}
      </div>
    </div>,
    document.querySelector('.rp-workspace') ?? document.body
  )
}

/* ---------------- Toast ---------------- */
export function Toast({ message, tone = 'default' }: { message: string; tone?: 'default' | 'error' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed right-4 bottom-4 z-[60] flex max-w-[calc(100vw-32px)] animate-arrive items-center gap-2 rounded-xl border px-4 py-3 text-[14px] font-semibold ${
        tone === 'error' ? 'border-negative/30 bg-negative-soft text-negative' : 'border-accent/25 bg-tint text-ink'
      }`}
    >
      {tone !== 'error' && <Check className="size-4 shrink-0" aria-hidden="true" />}
      {message}
    </div>
  )
}

/* ---------------- Inline Error with Retry ---------------- */
export function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-negative/30 bg-negative-soft px-3 py-2.5 text-[14px] font-semibold text-negative animate-shake"
    >
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="underline underline-offset-4 hover:opacity-80">
          Retry
        </button>
      )}
    </div>
  )
}
