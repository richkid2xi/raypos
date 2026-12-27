import type { HTMLAttributes, ReactNode } from 'react'

import { cx } from '../lib/cx'

/*
  Surfaces. `card` is the outer graphite shell of the hero product card;
  `inset` the slightly lighter panels inside it; `plain` a bordered block for
  page content.
*/
export type PanelVariant = 'card' | 'inset' | 'plain'

const variants: Record<PanelVariant, string> = {
  card: 'rounded-card bg-panel shadow-card ring-1 ring-ink/[0.05]',
  inset: 'rounded-card-sm bg-panel-2',
  plain: 'rounded-card border border-line bg-panel',
}

export function Panel({ variant = 'plain', className, children, ...rest }: { variant?: PanelVariant; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx(variants[variant], className)} {...rest}>
      {children}
    </div>
  )
}
