import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

import { cx } from '../lib/cx'

export type NoticeTone = 'info' | 'success' | 'error'

const tones: Record<NoticeTone, string> = {
  info: 'border-line-strong bg-panel-2 text-ink-2',
  success: 'border-success/25 bg-success-bg text-success',
  error: 'border-danger/30 bg-danger-bg text-danger',
}

export function Notice({ tone = 'info', children, action, className }: { tone?: NoticeTone; children: ReactNode; action?: ReactNode; className?: string }) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertCircle : Info
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex items-start gap-3 rounded-control border px-4 py-3 text-[14px] leading-6', tones[tone], className)}>
      <Icon className="mt-1 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  )
}
