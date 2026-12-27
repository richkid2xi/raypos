import { cx } from '../lib/cx'

/**
 * The RayPos mark: three slanted green strokes. Two raster variants keep it
 * readable in both themes: a mint version for dark pages and the deep green
 * version for light pages. `styles.css` swaps them on `data-theme`.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cx('block size-7 shrink-0', className)} aria-hidden>
      <img src="/raypos-mark-dark.png" alt="" draggable={false} className="logo-mark-dark size-full object-contain" />
      <img src="/raypos-mark-light.png" alt="" draggable={false} className="logo-mark-light size-full object-contain" />
    </span>
  )
}

export function Logo({ className, wordmark = false, small = false }: { className?: string; wordmark?: boolean; small?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-ink', className)}>
      <LogoMark className={small ? 'size-[20px]' : undefined} />
      {wordmark && <span className={cx('font-medium tracking-[-0.02em]', small ? 'text-[15px]' : 'text-[18px]')}>RayPos</span>}
    </span>
  )
}
