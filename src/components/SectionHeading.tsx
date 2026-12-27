import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

/** The reference's two-tone heading: a white line, then a grey continuation. */
export function SectionHeading({ title, lead, eyebrow, as: Tag = 'h2', size = 'md', className }: { title: ReactNode; lead?: ReactNode; eyebrow?: ReactNode; as?: 'h1' | 'h2'; size?: 'md' | 'lg'; className?: string }) {
  return (
    <div className={className}>
      {eyebrow && <p className="mb-4 text-[15px] text-muted">{eyebrow}</p>}
      <Tag className={cx('text-balance font-normal tracking-[-0.025em]', size === 'lg' ? 'text-[34px] leading-[1.12] sm:text-[40px]' : 'text-[28px] leading-[1.15] sm:text-[32px]')}>
        <span className="text-ink">{title}</span>
        {lead && (
          <>
            {' '}
            <span className="block text-muted">{lead}</span>
          </>
        )}
      </Tag>
    </div>
  )
}
