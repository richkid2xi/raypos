import { cx } from '../lib/cx'

/** Usage against an alert threshold. Turns amber past 85%. */
export function MeterBar({ value, max, label, className }: { value: number; max: number; label: string; className?: string }) {
  const ratio = Math.min(value / max, 1)
  const hot = ratio >= 0.85
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${Math.round(ratio * 100)}% of alert threshold`}
      className={cx('h-1.5 w-full overflow-hidden rounded-pill bg-panel-3', className)}
    >
      <div className={cx('h-full rounded-pill transition-[width] duration-700 ease-out', hot ? 'bg-warning' : 'bg-ink')} style={{ width: `${ratio * 100}%` }} />
    </div>
  )
}
