import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

/** The page column: 1420px wide with the reference's 90px gutters at desktop. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('mx-auto w-full max-w-[1600px] px-5 sm:px-8 lg:px-[clamp(48px,5.625vw,90px)]', className)}>{children}</div>
}
