import { ArrowRight, Check } from 'lucide-react'

import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { workflow } from '../content'
import { cx } from '../lib/cx'

/*
  The system in one picture: three steps that share one stock record.
  Numbered cards joined by a line on desktop, stacked on mobile.
*/
export function Workflow() {
  const last = workflow.steps.length - 1
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-24 py-20 lg:py-28">
      <Container>
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow={workflow.eyebrow} title={<span id="how-title">{workflow.title}</span>} lead={workflow.lead} className="max-w-[820px]" />
            <p className="inline-flex items-center gap-2 rounded-pill border border-line bg-panel-2 px-4 py-2 text-[13px] text-ink-2">
              <span className="round size-1.5 rounded-full bg-accent" aria-hidden />
              {workflow.note}
            </p>
          </div>
        </Reveal>

        <ol className="relative mt-14 grid gap-1.5 lg:grid-cols-3">
          {workflow.steps.map((s, i) => (
            <li key={s.id} className="relative">
              <Reveal delay={i * 0.08} className="h-full">
                <article className="group relative flex h-full flex-col overflow-hidden rounded-card bg-panel p-7 ring-1 ring-ink/[0.05] transition-shadow duration-300 hover:shadow-card sm:p-8">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-accent-bg blur-2xl transition-opacity duration-500 group-hover:opacity-100 opacity-60"
                  />
                  <div className="relative flex items-center justify-between">
                    <span className="tabular font-mono text-[13px] text-faint">{String(i + 1).padStart(2, '0')}</span>
                    {i < last && (
                      <span className="hidden size-8 place-items-center rounded-full border border-line text-muted lg:grid" aria-hidden>
                        <ArrowRight className="size-3.5" />
                      </span>
                    )}
                  </div>
                  <h3 className="relative mt-8 text-[26px] tracking-[-0.02em] text-ink sm:text-[28px]">{s.title}</h3>
                  <p className="relative mt-3 max-w-[380px] text-[15px] leading-6 text-muted">{s.body}</p>
                  <ul className="relative mt-7 space-y-2 border-t border-line pt-5">
                    {s.points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-[14px] text-ink-2">
                        <span className={cx('grid size-5 shrink-0 place-items-center rounded-full', i === 1 ? 'bg-accent text-accent-ink' : 'bg-panel-3 text-ink-2')}>
                          <Check className="size-3" aria-hidden />
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
