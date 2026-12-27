import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'outline'

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-panel-3 text-ink-2',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  outline: 'border border-line-strong text-ink-2',
}

export function Badge({ tone = 'neutral', children, dot, className }: { tone?: BadgeTone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex h-6 items-center gap-1.5 rounded-pill px-2.5 text-[12px] font-medium whitespace-nowrap', tones[tone], className)}>
      {dot && <span className="round size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  )
}
