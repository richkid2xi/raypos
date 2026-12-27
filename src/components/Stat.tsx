import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

export function Stat({ label, value, sub, align = 'left', size = 'md', className }: { label: ReactNode; value: ReactNode; sub?: ReactNode; align?: 'left' | 'right'; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <div className={cx(align === 'right' && 'text-right', className)}>
      <div className="text-[13px] text-muted">{label}</div>
      <div className={cx('tabular mt-2 font-normal tracking-[-0.02em] text-ink', size === 'lg' ? 'text-[34px] leading-[40px]' : size === 'md' ? 'text-[28px] leading-[34px]' : 'text-[20px] leading-7')}>{value}</div>
      {sub && <div className="mt-1 text-[13px] text-muted">{sub}</div>}
    </div>
  )
}
