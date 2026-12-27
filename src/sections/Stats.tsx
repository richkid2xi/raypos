import { Container } from '../components/Container'
import { renderBrand } from '../components/Logo'
import { Reveal } from '../components/Reveal'
import { brand, stats } from '../content'

export function Stats() {
  return (
    <section aria-label={`${brand.name} in numbers`} className="py-12">
      <Container>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 border-y border-line py-12 lg:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.05}>
              <dt className="text-[14px] text-muted">{renderBrand(s.label)}</dt>
              <dd className="tabular mt-2 text-[34px] tracking-[-0.03em] text-ink sm:text-[40px]">{s.value}</dd>
            </Reveal>
          ))}
        </dl>
      </Container>
    </section>
  )
}
