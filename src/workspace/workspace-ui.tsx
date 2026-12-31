import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

type Choice = { value: string; label: string }

export function Dropdown({ label, value, options, onChange, className = '', trigger }: {
  label: string; value?: string; options: Choice[]; onChange: (value: string) => void; className?: string; trigger?: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [moreBelow, setMoreBelow] = useState(false)
  const [moreAbove, setMoreAbove] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const firstFocus = useRef(0)
  const selected = options.findIndex(option => option.value === value)
  const action = value === undefined
  function dismiss(restore = false) {
    setOpen(false)
    if (restore) toggle.current?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    const menu = popup.current
    const control = toggle.current
    if (!open || !menu || !control) return
    function align() {
      if (!menu || !control) return
      const rect = control.getBoundingClientRect()
      const width = Math.min(Math.max(rect.width, 184), window.innerWidth - 16)
      const viewportTop = window.visualViewport?.offsetTop ?? 0
      const viewportBottom = viewportTop + (window.visualViewport?.height ?? window.innerHeight)
      const below = viewportBottom - rect.bottom - 14
      const above = rect.top - viewportTop - 14
      const upward = below < Math.min(235, menu.scrollHeight) && above > below
      const height = Math.min(224, Math.max(48, upward ? above : below))
      Object.assign(menu.style, {
        width: `${width}px`, maxHeight: `${height}px`,
        left: `${Math.max(8, Math.min(action ? rect.right - width : rect.left, window.innerWidth - width - 8))}px`,
        top: upward ? 'auto' : `${rect.bottom + 6}px`,
        bottom: upward ? `${window.innerHeight - rect.top + 6}px` : 'auto',
      })
    }
    menu.showPopover()
    align()
    const edges = () => {
      const last = menu.querySelectorAll<HTMLButtonElement>('button')[firstFocus.current]
      if (last && menu.scrollHeight > menu.clientHeight) last.scrollIntoView({ block: 'nearest' })
      setMoreAbove(menu.scrollTop > 2)
      setMoreBelow(menu.scrollTop + menu.clientHeight < menu.scrollHeight - 2)
    }
    edges()
    menu.addEventListener('scroll', edges, { passive: true })
    menu.querySelectorAll<HTMLButtonElement>('button')[firstFocus.current]?.focus({ preventScroll: true })
    window.addEventListener('resize', align)
    window.addEventListener('scroll', align, true)
    window.visualViewport?.addEventListener('resize', align)
    return () => {
      if (menu.matches(':popover-open')) menu.hidePopover()
      menu.removeEventListener('scroll', edges)
      window.removeEventListener('resize', align)
      window.removeEventListener('scroll', align, true)
      window.visualViewport?.removeEventListener('resize', align)
    }
  }, [open, action])
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) dismiss()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  function menuKeys(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(popup.current?.querySelectorAll('button') ?? [])
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'Escape') { event.stopPropagation(); event.preventDefault(); dismiss(true); return }
    if (event.key === 'Tab') { dismiss(true); return }
    if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (at + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length
      items[index]?.focus()
    } else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey) {
      const match = options.findIndex(option => option.label.toLowerCase().startsWith(event.key.toLowerCase()))
      if (match >= 0) items[match]?.focus()
    }
  }
  return <div ref={root} className={`min-w-0 ${className}`}>
    <button ref={toggle} type="button" aria-label={action ? label : `${label}: ${options[selected]?.label ?? ''}`} aria-haspopup={action ? 'menu' : 'listbox'} aria-expanded={open} aria-controls={id} onClick={() => {
      if (open) dismiss(true)
      else { firstFocus.current = Math.max(0, selected); setOpen(true) }
    }} onKeyDown={event => {
      if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault()
        firstFocus.current = selected >= 0 ? selected : event.key === 'ArrowUp' ? options.length - 1 : 0
        setOpen(true)
      }
    }} className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-transparent bg-soft px-3 text-left text-sm font-medium text-ink transition-colors duration-150 ease-out hover:bg-raise focus-visible:outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 aria-expanded:border-accent aria-expanded:bg-soft ${trigger ? 'sm:px-2.5' : ''}`}>
      <span className="min-w-0 truncate">{trigger ?? options[selected]?.label ?? label}</span><svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 5 5 5-5"/></svg>
    </button>
    <div ref={popup} id={id} popover="manual" role={action ? 'menu' : 'listbox'} aria-label={label} onKeyDown={menuKeys} style={{ maskImage: moreAbove && moreBelow ? 'linear-gradient(to bottom, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%)' : moreAbove ? 'linear-gradient(to bottom, transparent 0, #000 22px)' : moreBelow ? 'linear-gradient(to bottom, #000 calc(100% - 22px), transparent 100%)' : undefined, WebkitMaskImage: moreAbove && moreBelow ? 'linear-gradient(to bottom, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%)' : moreAbove ? 'linear-gradient(to bottom, transparent 0, #000 22px)' : moreBelow ? 'linear-gradient(to bottom, #000 calc(100% - 22px), transparent 100%)' : undefined }} className="rp-no-scrollbar fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-xl border border-line bg-panel p-1 text-ink open:animate-arrive">
      {options.map(option => <button key={option.value} role={action ? 'menuitem' : 'option'} aria-selected={action ? undefined : option.value === value} tabIndex={-1} type="button" onClick={() => { dismiss(true); onChange(option.value) }} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm font-medium hover:bg-soft focus-visible:bg-soft focus-visible:outline-offset-[-2px] aria-selected:bg-tint aria-selected:text-accent">
        {option.label}{option.value === value && <span aria-hidden="true">✓</span>}
      </button>)}
    </div>
  </div>
}

export function AnimatedValue({ value, format = String, className }: { value: number; format?: (n: number) => string; className?: string }) {
  const displayed = useRef(0)
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      displayed.current = value
      setCurrent(value)
      return
    }
    const from = displayed.current
    if (from === value) return
    const start = performance.now()
    let frame = 0
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / 520)
      displayed.current = progress === 1 ? value : from + (value - from) * (1 - (1 - progress) ** 3)
      setCurrent(displayed.current)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <span className={className}><span aria-hidden="true">{format(current)}</span><span className="sr-only">{format(value)}</span></span>
}

export function RefreshSkeleton({ view }: { view: string }) {
  const bone = 'rounded-md bg-line/70 motion-safe:animate-skeleton'
  const del = (index: number) => ({ animationDelay: `${index * 70}ms` })
  const pos = view === 'POS'
  const cashier = view === 'Cashier'
  const orders = view === 'Orders'
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden bg-page px-3 py-4 sm:px-4">
    <div className={`${bone} mb-2 h-6 w-40`}/><div className={`${bone} mb-4 h-4 w-60 max-w-full`}/>
    {orders ? <>
      <div className="mb-3.5 grid grid-cols-2 gap-2.5 @min-[790px]/workspace:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="rounded-2xl border border-line bg-panel px-4 py-3"><div className={`${bone} h-3 w-24`} style={del(i)}/><div className={`${bone} mt-2.5 h-5 w-28`} style={del(i)}/><div className={`${bone} mt-2.5 h-3 w-20`} style={del(i)}/><div className={`${bone} mt-3 h-3 w-32 max-w-full`} style={del(i)}/></div>)}</div>
      <div className="rounded-2xl border border-line bg-panel">
        <div className="flex items-center justify-between gap-3 p-4"><div className={`${bone} h-5 w-32`}/><div className={`${bone} h-9 w-24`}/></div>
        <div className="flex flex-wrap gap-2 px-4 pb-4"><div className={`${bone} h-10 min-w-[160px] flex-1`}/><div className={`${bone} h-10 w-28`}/><div className={`${bone} h-10 w-28`}/><div className={`${bone} h-10 w-32`}/></div>
        <div className="border-t border-faintline">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="flex h-13 items-center justify-between gap-6 border-b border-faintline px-4 last:border-0 sm:px-5"><div className={`${bone} h-3.5 w-12 shrink-0`} style={del(i)}/><div className={`${bone} hidden h-3.5 max-w-[40%] flex-1 @min-[650px]/workspace:block`} style={del(i)}/><div className={`${bone} h-3.5 w-16 shrink-0`} style={del(i)}/><div className={`${bone} h-3.5 w-14 shrink-0`} style={del(i)}/></div>)}</div>
      </div>
    </> : <div className={`grid items-start gap-4 ${pos ? '@min-[820px]/workspace:grid-cols-[minmax(0,1fr)_300px]' : cashier ? '@min-[755px]/workspace:grid-cols-[minmax(230px,.72fr)_minmax(0,1.6fr)]' : ''}`}>
      <div className="min-w-0 rounded-2xl border border-line bg-panel">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5"><div className={`${bone} h-5 w-36`}/><div className={`${bone} h-8 w-20`}/></div>
        {cashier ? <div className="space-y-1 p-2">{[0, 1, 2].map(i => <div key={i} className="flex h-12 items-center justify-between gap-4 rounded-xl bg-soft/60 px-3"><div><div className={`${bone} h-3.5 w-24`} style={del(i)}/><div className={`${bone} mt-1.5 h-3 w-32`} style={del(i)}/></div><div className={`${bone} h-3.5 w-16 shrink-0`} style={del(i)}/></div>)}</div>
          : <>{[0, 1, 2, 3, 4, 5, 6].map(i => <div key={i} className="flex h-13 items-center justify-between gap-6 border-t border-faintline px-4 sm:px-5"><div className={`${bone} h-3.5`} style={{ width: `${[48, 40, 46, 36, 44, 38, 50][i]}%`, ...del(i) }}/><div className={`${bone} h-3.5 w-12 shrink-0`} style={del(i)}/></div>)}</>}
      </div>
      {cashier ? <div className="hidden min-w-0 rounded-2xl border border-line bg-panel p-5 @min-[755px]/workspace:block">
        <div className="flex items-start justify-between gap-3"><div><div className={`${bone} h-5 w-28`}/><div className={`${bone} mt-2 h-3.5 w-40`}/></div><div className={`${bone} h-6 w-24`}/></div>
        <div className="mt-5 space-y-3">{[0, 1, 2].map(i => <div key={i} className="flex items-center justify-between gap-4"><div className={`${bone} h-3.5 w-1/2`} style={del(i)}/><div className={`${bone} h-3.5 w-16 shrink-0`} style={del(i)}/></div>)}</div>
        <div className={`${bone} mt-5 h-11 w-full`}/><div className={`${bone} mt-3 h-10 w-full`}/><div className={`${bone} mt-3 h-12 w-full`}/>
      </div> : pos ? <div className="hidden min-w-0 space-y-3 rounded-2xl border border-line bg-panel p-4 @min-[820px]/workspace:block">
        <div className={`${bone} h-5 w-28`}/><div className="grid grid-cols-2 gap-1.5"><div className={`${bone} h-9 w-full`}/><div className={`${bone} h-9 w-full`}/></div>
        {[0, 1, 2].map(i => <div key={i} className="flex items-center justify-between gap-4 pt-1"><div><div className={`${bone} h-3.5 w-28`} style={del(i)}/><div className={`${bone} mt-1.5 h-3 w-20`} style={del(i)}/></div><div className={`${bone} h-3.5 w-14 shrink-0`} style={del(i)}/></div>)}
        <div className={`${bone} h-11 w-full`}/>
      </div> : null}
    </div>}
  </div>
}

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    const root = document.querySelector('.rp-workspace')
    root?.classList.add('rp-modal-open')
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      root?.classList.remove('rp-modal-open')
      document.body.style.overflow = previous
    }
  }, [active])
}

export function WorkspaceDrawer({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useScrollLock(true)
  useEffect(() => { closeRef.current?.focus({ preventScroll: true }) }, [])
  return <div className="pointer-events-none absolute inset-0 z-10 flex justify-end">
    <div className="pointer-events-auto absolute inset-0 animate-arrive bg-black/35" aria-hidden="true" onClick={onClose}/>
    <section role="region" aria-labelledby="workspace-detail-title" className="pointer-events-auto relative flex h-full w-full max-w-[470px] animate-drawer-in flex-col border-l border-line bg-panel">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5">
        <h2 id="workspace-detail-title" className="font-display text-lg font-medium tracking-[-0.02em]">{title}</h2>
        <button ref={closeRef} type="button" aria-label="Close order details" onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </header>
      <div className="rp-slim-scroll min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-5">{children}</div>
    </section>
  </div>
}
