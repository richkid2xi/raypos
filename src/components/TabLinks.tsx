import { cx } from '../lib/cx'
import { isCurrent, Link, useLocation } from '../lib/router'

/** Page-level tabs that are real links (each tab has its own URL). */
export function TabLinks({ items, label, className }: { items: { label: string; href: string }[]; label: string; className?: string }) {
  const { path } = useLocation()
  return (
    <nav aria-label={label} className={cx('flex gap-1 overflow-x-auto', className)}>
      {items.map((t) => {
        const on = isCurrent(t.href, path, { exact: true })
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            className={cx(
              'relative inline-flex h-10 items-center rounded-control-sm px-3 text-[14px] font-medium transition-colors',
              on ? 'text-ink' : 'text-muted hover:bg-ink/[0.04] hover:text-ink',
            )}
          >
            {t.label}
            {on && <span className="absolute inset-x-3 -bottom-[9px] h-px bg-ink" aria-hidden />}
          </Link>
        )
      })}
    </nav>
  )
}
