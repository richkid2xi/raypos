import { ChartColumn, ClipboardList, PackageSearch, ScanBarcode, ShoppingCart } from 'lucide-react'
import type { ComponentType } from 'react'

import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { featureSection } from '../content'
import { cx } from '../lib/cx'

const icons: Record<string, ComponentType<{ className?: string }>> = {
  checkout: ShoppingCart,
  batches: ScanBarcode,
  inventory: PackageSearch,
  reorder: ClipboardList,
  reports: ChartColumn,
}

/* Small illustrations, one per feature, drawn in CSS/SVG. */
function Art({ id }: { id: string }) {
  if (id === 'checkout')
    return (
      <div className="space-y-2 text-[12.5px] font-mono" aria-hidden>
        {[
          ['Paracetamol 500mg × 2', 'GH₵4.00'],
          ['Amoxicillin 500mg × 10', 'GH₵65.00'],
        ].map(([a, b]) => (
          <div key={a} className="flex justify-between text-faint">
            <span>{a}</span>
            <span className="tabular text-ink-2">{b}</span>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-line pt-2 text-ink">
          <span>Scan to receipt</span>
          <span className="tabular inline-flex items-center gap-1.5">
            <span className="round size-1.5 rounded-full bg-success" />
            1.8 s
          </span>
        </div>
      </div>
    )
  if (id === 'batches')
    return (
      <div className="space-y-2 text-[12.5px]" aria-hidden>
        {[
          ['Lot B2-093', 'Aug 2027', '86'],
          ['Lot A4-118', 'Mar 2027', '4'],
          ['Lot S9-204', 'Jan 2027', '6'],
        ].map(([lot, exp, qty]) => (
          <div key={lot} className="grid grid-cols-[92px_1fr_auto] items-center gap-2 border-b border-line pb-2 font-mono text-faint last:border-0 last:pb-0">
            <span>{lot}</span>
            <span>exp {exp}</span>
            <span className="tabular text-ink-2">{qty} left</span>
          </div>
        ))}
      </div>
    )
  if (id === 'inventory')
    return (
      <div className="flex h-[72px] items-end gap-1.5" aria-hidden>
        {[52, 64, 44, 70, 36, 78, 58, 48, 86, 62, 74, 68].map((h, i) => (
          <span key={i} className={cx('w-full rounded-[3px]', h < 50 ? 'bg-warning' : 'bg-ink')} style={{ height: `${h}%`, opacity: h < 50 ? 0.85 : 0.25 + i * 0.06 }} />
        ))}
      </div>
    )
  if (id === 'reorder')
    return (
      <div className="space-y-2 text-[13px]" aria-hidden>
        {[
          ['Amoxicillin 500mg', '100 caps'],
          ['Insulin 100 IU', '12 vials'],
          ['Salbutamol nebule', '40 nebules'],
        ].map(([a, b]) => (
          <div key={a} className="flex justify-between border-b border-line pb-2 text-muted last:border-0 last:pb-0">
            <span>{a}</span>
            <span className="tabular text-ink-2">{b}</span>
          </div>
        ))}
      </div>
    )
  return (
    <svg viewBox="0 0 220 72" className="h-[72px] w-full" aria-hidden>
      <path d="M0 60 C40 55 60 40 100 36 S170 18 220 8" fill="none" stroke="var(--color-ink)" strokeWidth="1.6" />
      <path d="M0 66 C50 64 90 58 130 54 S190 46 220 42" fill="none" stroke="var(--color-muted)" strokeWidth="1.2" strokeDasharray="2 3" />
    </svg>
  )
}

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-24 py-20 lg:py-28">
      <Container>
        <Reveal>
          <SectionHeading eyebrow={featureSection.eyebrow} title={<span id="features-title">{featureSection.title}</span>} lead={featureSection.lead} className="max-w-[820px]" />
        </Reveal>
        <div className="mt-14 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-6">
          {featureSection.items.map((f, i) => {
            const Icon = icons[f.id]
            return (
              <Reveal key={f.id} delay={i * 0.05} className={cx(i < 2 ? 'lg:col-span-3' : 'lg:col-span-2', i === 4 && 'sm:col-span-2 lg:col-span-2')}>
                <article className="flex h-full flex-col rounded-card-sm bg-panel-2 p-7 ring-1 ring-ink/[0.04] transition-shadow duration-300 hover:shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-control bg-accent-bg text-accent">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="text-right">
                      <div className="tabular text-[22px] tracking-[-0.02em] text-ink">{f.stat}</div>
                      <div className="text-[12px] text-muted">{f.statLabel}</div>
                    </div>
                  </div>
                  <div className="my-8 min-h-[72px]">
                    <Art id={f.id} />
                  </div>
                  <h3 className="mt-auto text-[18px] tracking-[-0.01em] text-ink">{f.title}</h3>
                  <p className="mt-2 text-[15px] leading-6 text-muted">{f.body}</p>
                </article>
              </Reveal>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
