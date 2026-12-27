import { useState } from 'react'
import type { FormEvent } from 'react'
import { Check, ChevronRight, Minus } from 'lucide-react'

import { Accordion } from '../components/Accordion'
import { Badge } from '../components/Badge'
import { Button, ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { Input } from '../components/Field'
import { Notice } from '../components/Notice'
import { Panel } from '../components/Panel'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { Segmented } from '../components/Segmented'
import { Slider } from '../components/Slider'
import { pricing } from '../content'
import type { Plan } from '../content'
import { api } from '../lib/api'
import type { FieldErrors } from '../lib/api'
import { cx } from '../lib/cx'
import { useSeo } from '../lib/seo'
import { KEYS, useStored } from '../lib/store'
import { money, money0 } from '../shared/format'
import { validateEmail } from '../shared/validate'

type Period = 'monthly' | 'yearly'

/** Monthly cost of a plan for N branches, or null when the plan does not fit or is custom-priced. */
function planCost(plan: Plan, branches: number, period: Period) {
  if (plan.monthly === null) return null
  if (plan.id === 'counter' && branches > 1) return null
  const base = period === 'yearly' ? plan.monthly * 0.8 : plan.monthly
  const extra = plan.id === 'pharmacy' ? Math.max(0, branches - pricing.calculator.includedPharmacyBranches) * pricing.calculator.extraBranch : 0
  return { base, extra, total: base + extra }
}

function StartupForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'failed'>('idle')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const err = validateEmail(email)
    setError(err)
    if (err) return
    setState('loading')
    const res = await api<FieldErrors>('/api/subscribe', { body: { email, list: 'startups' } })
    if (res.ok) setState('done')
    else if (res.status === 422) {
      setError(res.data?.errors?.email ?? 'Check your email.')
      setState('idle')
    } else setState('failed')
  }
  if (state === 'done') return <Notice tone="success">Thanks. We will reply to {email.trim()} within two working days.</Notice>
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <Input label={pricing.startups.cta} type="email" autoComplete="email" placeholder="you@pharmacy.com.gh" value={email} onChange={(e) => setEmail(e.target.value)} error={error} className="flex-1" />
      <Button type="submit" loading={state === 'loading'} className="sm:mt-[26px]">
        Apply
      </Button>
      {state === 'failed' && <Notice tone="error">Could not send your application. Try again.</Notice>}
    </form>
  )
}

export function PricingPage() {
  useSeo({
    title: 'Pricing in Ghana Cedis',
    description:
      'Simple RayPos pricing in Ghana Cedis. GH₵199 a month for one pharmacy counter, GH₵599 for up to five branches. Flat monthly fee, no per-sale charges and a 14-day free trial.',
    path: '/pricing',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: pricing.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  })
  const [period, setPeriod] = useStored<Period>(KEYS.billing, 'monthly')
  const [branches, setBranches] = useState(3)
  const costs: { plan: Plan; cost: { base: number; extra: number; total: number } | null }[] = pricing.plans.map((p) => ({ plan: p as Plan, cost: planCost(p, branches, period) }))
  const priced = costs.flatMap((c) => (c.cost ? [{ plan: c.plan, cost: c.cost }] : []))
  const best = priced.reduce((a, b) => (b.cost.total < a.cost.total ? b : a))

  return (
    <>
      <section className="pb-16 pt-6 sm:pt-8">
        <Container>
          <SectionHeading as="h1" size="lg" title={pricing.title} lead={pricing.lead} className="max-w-[860px]" />
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Segmented
              label="Billing period"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'monthly', label: pricing.billing.monthly },
                { value: 'yearly', label: pricing.billing.yearly },
              ]}
            />
            <Badge tone="outline">{pricing.billing.save}</Badge>
          </div>

          <div className="mt-8 grid gap-1.5 lg:grid-cols-3">
            {pricing.plans.map((p, i) => {
              const price = p.monthly === null ? null : period === 'yearly' ? Math.round(p.monthly * 0.8) : p.monthly
              return (
                <Reveal key={p.id} delay={i * 0.05}>
                  <article className={cx('flex h-full flex-col rounded-card-sm p-7 sm:p-8', p.featured ? 'bg-panel-3 ring-1 ring-ink/[0.1]' : 'bg-panel-2 ring-1 ring-ink/[0.04]')}>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-[20px] tracking-[-0.01em]">{p.name}</h2>
                      {p.featured && <Badge tone="success">{pricing.popular}</Badge>}
                    </div>
                    <p className="mt-1 text-[15px] text-muted">{p.blurb}</p>
                    <p className="tabular mt-8 text-[44px] leading-none tracking-[-0.03em]">
                      {price === null ? pricing.custom : money0(price)}
                      {price !== null && <span className="text-[16px] text-muted">{pricing.perMonth}</span>}
                    </p>
                    <p className="mt-2 text-[14px] text-muted">{pricing.branchNote(p.branches)}</p>
                    <ButtonLink href={p.href} variant={p.featured ? 'primary' : 'secondary'} block className="mt-8">
                      {p.cta}
                    </ButtonLink>
                    <ul className="mt-8 space-y-3 border-t border-line pt-6">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-[15px] text-ink-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </Container>
      </section>

      <section id="calculator" aria-labelledby="calc-title" className="scroll-mt-24 py-16">
        <Container>
          <Panel className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <h2 id="calc-title" className="text-[26px] tracking-[-0.02em]">
                {pricing.calculator.title}
              </h2>
              <p className="mt-2 text-[15px] leading-6 text-muted">{pricing.calculator.lead}</p>
              <div className="mt-8">
                <Slider
                  label={pricing.calculator.branchesLabel}
                  value={branches}
                  min={1}
                  max={12}
                  step={1}
                  onChange={(v) => setBranches(Math.round(v))}
                  display={pricing.calculator.branchesUnit(branches)}
                  valueText={pricing.calculator.branchesUnit(branches)}
                />
              </div>
              <p className="mt-6 text-[14px] leading-6 text-muted">
                {best.plan.id === 'pharmacy' && branches > pricing.calculator.includedPharmacyBranches
                  ? `${pricing.calculator.extraBranchNote}: ${money0(pricing.calculator.extraBranch)} ${pricing.perMonth} each.`
                  : pricing.calculator.customNote}
              </p>
            </div>
            <div className="rounded-card-sm bg-panel-2 p-6 sm:p-8">
              <p className="text-[14px] text-muted">{pricing.calculator.best}</p>
              <p className="mt-1 text-[20px]">{best.plan.name}</p>
              <p className="mt-6 text-[14px] text-muted">{pricing.calculator.result}</p>
              <p className="tabular mt-1 text-[44px] leading-none tracking-[-0.03em]" aria-live="polite">
                {money(best.cost.total)}
                <span className="text-[16px] text-muted">{pricing.perMonth}</span>
              </p>
              <dl className="mt-6 space-y-2 border-t border-line pt-5 text-[14px]">
                {[
                  [pricing.calculator.breakdownBase, best.cost.base],
                  [pricing.calculator.breakdownExtra, best.cost.extra],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between">
                    <dt className="text-muted">{k}</dt>
                    <dd className="tabular text-ink-2">{money(v as number)}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 grid grid-cols-3 gap-1.5">
                {costs.map((c) => (
                  <div key={c.plan.id} className={cx('rounded-control-sm px-3 py-2.5 text-[13px]', c.plan.id === best.plan.id ? 'bg-panel-3 text-ink ring-1 ring-ink/[0.06]' : 'text-muted')}>
                    <div>{c.plan.name}</div>
                    <div className="tabular mt-0.5">{c.cost === null ? pricing.custom : money0(c.cost.total)}</div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </Container>
      </section>

      <section id="compare" aria-labelledby="compare-title" className="scroll-mt-24 py-16">
        <Container>
          <h2 id="compare-title" className="text-[26px] tracking-[-0.02em]">
            {pricing.compare.title}
          </h2>
          <div className="relative mt-8 overflow-x-auto rounded-card-sm border border-line" tabIndex={0} role="region" aria-labelledby="compare-title">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th scope="col" className="sticky left-0 z-10 bg-page px-6 py-4 font-normal">
                    <span className="sr-only">Feature</span>
                  </th>
                  {pricing.plans.map((p) => (
                    <th key={p.id} scope="col" className="px-6 py-4 font-normal text-ink">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pricing.compare.rows.map((r) => (
                  <tr key={r.label} className="border-b border-line last:border-0">
                    <th scope="row" className="sticky left-0 z-10 bg-page px-6 py-4 font-normal text-muted">
                      {r.label}
                    </th>
                    {r.values.map((v, i) => (
                      <td key={i} className="px-6 py-4 text-ink-2">
                        {typeof v === 'string' ? (
                          v
                        ) : v ? (
                          <>
                            <Check className="size-4 text-ink" aria-hidden />
                            <span className="sr-only">Included</span>
                          </>
                        ) : (
                          <>
                            <Minus className="size-4 text-faint" aria-hidden />
                            <span className="sr-only">Not included</span>
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[13px] text-muted sm:hidden">{pricing.compare.hint}</p>
        </Container>
      </section>

      <section id="startups" aria-labelledby="startups-title" className="scroll-mt-24 py-16">
        <Container>
          <Panel variant="card" className="grid gap-8 p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 id="startups-title" className="text-[26px] tracking-[-0.02em]">
                {pricing.startups.title}
              </h2>
              <p className="mt-2 max-w-[480px] text-[15px] leading-6 text-muted">{pricing.startups.body}</p>
            </div>
            <StartupForm />
          </Panel>
        </Container>
      </section>

      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-24 pb-24 pt-16">
        <Container className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            <h2 id="faq-title" className="text-[26px] tracking-[-0.02em]">
              Questions
            </h2>
            <ButtonLink href="/docs" variant="ghost" className="-ml-3 mt-4" icon={<ChevronRight className="size-4" aria-hidden />}>
              Read the setup guide
            </ButtonLink>
          </div>
          <Accordion items={pricing.faq} />
        </Container>
      </section>
    </>
  )
}
