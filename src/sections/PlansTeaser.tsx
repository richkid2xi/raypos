import { ArrowRight, Check } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { pricing } from '../content'
import { cx } from '../lib/cx'
import { money0 } from '../shared/format'

export function PlansTeaser() {
  return (
    <section aria-labelledby="plans-title" className="py-20 lg:py-28">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading eyebrow="Pricing" title={<span id="plans-title">{pricing.title}</span>} lead={pricing.lead} className="max-w-[760px]" />
          </Reveal>
          <ButtonLink href="/pricing" variant="outline" icon={<ArrowRight className="size-4" aria-hidden />}>
            Compare plans
          </ButtonLink>
        </div>
        <div className="mt-12 grid gap-1.5 md:grid-cols-3">
          {pricing.plans.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.06}>
              <div className={cx('h-full rounded-card-sm p-7', p.featured ? 'bg-panel-3 ring-1 ring-ink/[0.1]' : 'bg-panel-2 ring-1 ring-ink/[0.04]')}>
                <h3 className="text-[18px] text-ink">{p.name}</h3>
                <p className="mt-1 text-[14px] text-muted">{p.blurb}</p>
                <p className="tabular mt-6 text-[34px] tracking-[-0.03em]">
                  {p.monthly === null ? pricing.custom : p.monthly === 0 ? 'Free' : money0(p.monthly)}
                  {p.monthly !== null && <span className="text-[15px] text-muted">{p.monthly === 0 ? ' forever' : pricing.perMonth}</span>}
                </p>
                <p className="text-[14px] text-muted">{pricing.branchNote(p.branches)}</p>
                <ul className="mt-6 space-y-2.5">
                  {p.features.slice(0, 3).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[14px] text-ink-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
