import { ChevronRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'

import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { renderBrand } from '../components/Logo'
import { hero, images } from '../content'
import type { HeroFeature } from '../content'
import { cx } from '../lib/cx'
import { HeroCard } from './HeroCard'

const ease = [0.22, 1, 0.36, 1] as const

export function Hero() {
  const [feature, setFeature] = useState<HeroFeature | null>(null)
  const [hover, setHover] = useState<HeroFeature | null>(null)
  const shown = hover ?? feature

  return (
    <section aria-labelledby="hero-title" className="relative pb-24 pt-6 sm:pt-10 lg:pb-[160px]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-[84px] h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-accent-bg),transparent_70%)]"
      />
      <Container className="relative">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <motion.h1
            id="hero-title"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease }}
            className="max-w-[820px] text-[32px] font-normal leading-[1.22] tracking-[-0.025em] sm:text-[clamp(34px,2.5625vw,41px)]"
          >
            <span className="block text-ink">{renderBrand(hero.title)}</span>
            <span className="block text-muted">{hero.subtitle}</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease }}
            className="shrink-0"
          >
            <ButtonLink href={hero.cta.href} size="lg" icon={<ChevronRight className="size-4" aria-hidden />}>
              {hero.cta.label}
            </ButtonLink>
          </motion.div>
        </div>

        <div className="mt-14 grid items-center gap-10 sm:mt-[clamp(48px,4.4vw,72px)] lg:grid-cols-[minmax(0,1025fr)_minmax(0,341fr)] lg:gap-[clamp(32px,3.4vw,54px)]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.15, ease }}
            className="@container relative overflow-hidden rounded-frame bg-[#0a1f38] shadow-float"
          >
            <img src={images.heroWaves} alt="" aria-hidden className="absolute inset-0 size-full object-cover animate-drift" fetchPriority="high" />
            <div className="grain pointer-events-none absolute inset-0 opacity-30" aria-hidden />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_65%_at_50%_45%,rgb(0_0_0/0.42),rgb(10_31_56/0.72))]" aria-hidden />
            <div className="relative px-3 py-8 sm:p-[5.3%]">
              <HeroCard feature={shown} />
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3, ease }}>
            <h2 className="text-[26px] font-normal leading-[1.3] tracking-[-0.02em] sm:text-[clamp(26px,2vw,32px)]">
              <span className="block text-ink">{hero.pitchTitle}</span>
              <span className="block text-muted">{hero.pitch}</span>
            </h2>
            <h3 className="mt-[clamp(40px,3.6vw,58px)] text-[clamp(16px,1.125vw,18px)] text-muted">{hero.featuresLabel}</h3>
            <ul className="mt-2.5" onPointerLeave={() => setHover(null)}>
              {hero.features.map((f) => {
                const active = feature === f.id
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFeature(active ? null : f.id)}
                      onPointerEnter={() => setHover(f.id)}
                      onFocus={() => setHover(f.id)}
                      onBlur={() => setHover(null)}
                      className={cx(
                        'group flex min-h-10 items-center lg:min-h-[31px] rounded-[6px] py-0.5 text-left text-[clamp(16px,1.125vw,18px)] tracking-[-0.01em] transition-colors',
                        shown && shown !== f.id ? 'text-muted' : 'text-ink',
                      )}
                    >
                      <span className={cx('h-px bg-accent transition-[width] duration-300', active ? 'mr-2 w-4' : 'w-0 group-hover:mr-2 group-hover:w-2')} aria-hidden />
                      {f.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </motion.div>
        </div>
      </Container>
    </section>
  )
}
