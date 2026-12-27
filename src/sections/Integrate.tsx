import { ArrowRight, Check } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { CodeBlock } from '../components/CodeBlock'
import { Container } from '../components/Container'
import { renderBrand } from '../components/Logo'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { integrate } from '../content'

const steps = ['Export your stock list from Excel or your old POS', 'Map columns to the RayPos template and upload', 'Scan your shelf labels and open the first till']

export function Integrate() {
  return (
    <section aria-labelledby="integrate-title" className="py-20 lg:py-28">
      <Container className="grid items-start gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-[54px]">
        <Reveal>
          <SectionHeading eyebrow={integrate.eyebrow} title={<span id="integrate-title">{integrate.title}</span>} lead={integrate.lead} />
          <ul className="mt-8 space-y-3">
            {steps.map((s) => (
              <li key={s} className="flex items-start gap-3 text-[15px] leading-6 text-ink-2">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-bg text-accent">
                  <Check className="size-3" aria-hidden />
                </span>
                {renderBrand(s)}
              </li>
            ))}
          </ul>
          <ButtonLink href="/docs" variant="secondary" className="mt-10" icon={<ArrowRight className="size-4" aria-hidden />}>
            {integrate.cta}
          </ButtonLink>
        </Reveal>
        <Reveal delay={0.1} className="min-w-0">
          <CodeBlock
            code={integrate.file.code}
            title={
              <span>
                <span className="font-mono text-ink-2">{integrate.file.name}</span>
                <span className="ml-2 text-faint">· {integrate.file.summary}</span>
              </span>
            }
          />
          <div className="mt-3 flex flex-wrap gap-2 text-[12.5px] text-muted">
            {['Barcodes checked', 'Expiry dates parsed', 'Prices and VAT set'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 rounded-pill border border-line px-3 py-1">
                <span className="round size-1.5 rounded-full bg-success" aria-hidden />
                {t}
              </span>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
