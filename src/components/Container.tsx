import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

/** Fluid page column that scales cleanly across wide screens with balanced gutters. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('mx-auto w-full max-w-[1920px] px-5 sm:px-6 lg:px-[clamp(28px,3.2vw,60px)]', className)}>{children}</div>
}
