import { cx } from '../lib/cx'

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md'; className?: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <span
      aria-hidden
      className={cx(
        'round grid shrink-0 place-items-center rounded-full bg-panel-3 font-medium text-ink-2 ring-1 ring-ink/[0.06]',
        size === 'sm' ? 'size-7 text-[11px]' : 'size-9 text-[13px]',
        className,
      )}
    >
      {initials}
    </span>
  )
}
