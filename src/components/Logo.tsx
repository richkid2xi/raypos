import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

/**
 * The RayPos mark: three slanted blue strokes. Two raster variants keep it
 * readable in both themes: a light blue version for dark pages and the deep blue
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

/** Wordmark with the logo blue "P" that adapts to dark and light themes via `text-accent`. */
export function BrandName() {
  return (
    <>
      Ray<span className="text-accent">P</span>os
    </>
  )
}

/** Highlights every `RayPos` occurrence inside a plain string with the blue "P". */
export function renderBrand(text: string): ReactNode {
  if (!text.includes('RayPos')) return text
  const parts = text.split('RayPos')
  return parts.flatMap((part, i) => (i < parts.length - 1 ? [part, <BrandName key={i} />] : [part]))
}

export function Logo({ className, wordmark = false, small = false }: { className?: string; wordmark?: boolean; small?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-ink', className)}>
      <LogoMark className={small ? 'size-[20px]' : undefined} />
      {wordmark && (
        <span className={cx('font-medium tracking-[-0.02em]', small ? 'text-[15px]' : 'text-[18px]')}>
          <BrandName />
        </span>
      )}
    </span>
  )
}
