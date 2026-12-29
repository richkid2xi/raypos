import { ChevronRight } from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { cta, images } from '../content'

export function Cta() {
  return (
    <section aria-labelledby="cta-title" className="pb-24 pt-12">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-frame bg-[#0a1f38] px-6 py-20 text-[#f4f4f4] sm:px-14 sm:py-28">
            <img src={images.ctaWaves} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full object-cover opacity-90" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/15" aria-hidden />
            <div className="relative max-w-[560px]">
              <h2 id="cta-title" className="text-[32px] leading-[1.15] tracking-[-0.025em] text-[#f4f4f4] sm:text-[40px]">
                {cta.title}
              </h2>
              <p className="mt-4 text-[17px] leading-7 text-[#d6d6d6]">{cta.body}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <ButtonLink href="/dashboard?mode=signup" size="lg" className="!bg-white !text-[#0b0b0b] hover:!bg-[#e4e4e4]" icon={<ChevronRight className="size-4" aria-hidden />}>
                  {cta.primary}
                </ButtonLink>
                <ButtonLink href="/demo" size="lg" variant="secondary" className="!bg-white/10 !text-[#f4f4f4] hover:!bg-white/15">
                  {cta.secondary}
                </ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
