import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'

import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { CodeBlock } from '../components/CodeBlock'
import { Container } from '../components/Container'
import { Input } from '../components/Field'
import { Panel } from '../components/Panel'
import { Segmented } from '../components/Segmented'
import { docs } from '../content'
import type { Lang } from '../content'
import { api } from '../lib/api'
import { cx } from '../lib/cx'
import { useSeo } from '../lib/seo'
import { Link } from '../lib/router'
import { KEYS, useStored } from '../lib/store'
import { validateEvent } from '../shared/validate'

const toc = [...docs.steps.map((s) => ({ id: s.id, title: s.title })), { id: docs.try.id, title: docs.try.title }]
const tocIds = toc.map((t) => t.id)

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    // The current section is the last one whose top has passed 35% of the
    // viewport; at the very bottom of the page it is the last section.
    let raf = 0
    const update = () => {
      raf = 0
      const line = window.innerHeight * 0.35
      let current = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) current = id
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = ids[ids.length - 1]
      setActive(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ids])
  return active
}

type Result = { status: number; body: unknown } | null

function TryIt() {
  const [form, setForm] = useState({ event: 'stock.sold', customer: 'cus_branch1', value: '2' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<Result>(null)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // The page checks fields first; "Send anyway" skips that to show the
  // Worker's own 422.
  const send = async (skipCheck: boolean) => {
    const local = validateEvent(form)
    setErrors(skipCheck ? {} : local)
    if (!skipCheck && Object.keys(local).length) return
    setLoading(true)
    const body = { ...form, value: form.value === '' ? '' : Number(form.value) }
    const res = await api('/api/events', { body })
    setLoading(false)
    setResult({ status: res.status, body: res.data ?? { error: 'network_error', message: 'Could not reach the Worker.' } })
    if (res.status === 422) setErrors(((res.data as { errors?: Record<string, string> }) ?? {}).errors ?? {})
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    send(false)
  }
  const hasLocalErrors = Object.keys(errors).length > 0

  return (
    <div className="grid gap-1.5 lg:grid-cols-2">
      <Panel variant="inset" className="p-6">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Input label={docs.try.event} mono value={form.event} onChange={set('event')} error={errors.event} spellCheck={false} autoCapitalize="off" />
          <Input label={docs.try.customer} mono value={form.customer} onChange={set('customer')} error={errors.customer} spellCheck={false} autoCapitalize="off" />
          <Input label={docs.try.value} mono inputMode="decimal" value={form.value} onChange={set('value')} error={errors.value} />
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="submit" loading={loading}>
              {docs.try.submit}
            </Button>
            {hasLocalErrors && !loading && (
              <Button variant="ghost" onClick={() => send(true)}>
                Send anyway
              </Button>
            )}
          </div>
        </form>
      </Panel>
      <div className="flex min-h-[300px] flex-col overflow-hidden rounded-card-sm border border-line bg-panel">
        <div className="flex min-h-11 items-center justify-between border-b border-line px-4 text-[13px] text-muted">
          <span className="font-mono">POST /api/events</span>
          {result && (
            <Badge tone={result.status >= 200 && result.status < 300 ? 'success' : 'danger'} dot>
              {result.status || 'Network error'}
            </Badge>
          )}
        </div>
        <pre className="flex-1 overflow-x-auto p-4 font-mono text-[13px] leading-6 text-ink-2" aria-live="polite" tabIndex={0} aria-label={docs.try.response}>
          {result ? JSON.stringify(result.body, null, 2) : <span className="text-faint">{docs.try.idle}</span>}
        </pre>
      </div>
    </div>
  )
}

export function DocsPage() {
  useSeo({
    title: 'Setup guide and stock API',
    description: 'Set up RayPos for your Ghanaian pharmacy in one afternoon. Import products from CSV, receive deliveries, open the till and try the stock API.',
    path: '/docs',
  })
  const [lang, setLang] = useStored<Lang>(KEYS.lang, 'ts')
  const active = useScrollSpy(tocIds)

  return (
    <section className="pb-24 pt-6 sm:pt-8">
      <Container className="grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <aside className="hidden lg:block">
          <nav aria-label={docs.onThisPage} className="sticky top-[104px]">
            <p className="text-[13px] text-muted">{docs.onThisPage}</p>
            <ol className="mt-3 space-y-0.5 border-l border-line">
              {toc.map((t, i) => (
                <li key={t.id}>
                  <Link
                    href={`#${t.id}`}
                    aria-current={active === t.id ? 'location' : undefined}
                    className={cx('-ml-px flex min-h-10 items-center gap-2 border-l py-1 pl-4 text-[14px] transition-colors', active === t.id ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink')}
                  >
                    <span className="tabular w-4 font-mono text-[12px] text-faint">{i + 1}</span>
                    {t.title}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="min-w-0 max-w-[860px]">
          <p className="text-[15px] text-muted">Setup</p>
          <h1 className="mt-3 text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">{docs.title}</h1>
          <p className="mt-4 max-w-[640px] text-[17px] leading-7 text-muted">{docs.lead}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Segmented label="Code language" options={docs.langs} value={lang} onChange={setLang} />
          </div>

          <ol className="mt-12 space-y-14">
            {docs.steps.map((s, i) => (
              <li key={s.id} id={s.id} className="scroll-mt-8">
                <div className="flex items-baseline gap-3">
                  <span className="tabular font-mono text-[13px] text-faint">{String(i + 1).padStart(2, '0')}</span>
                  <h2 className="text-[22px] tracking-[-0.015em]">{s.title}</h2>
                </div>
                <p className="mt-2 max-w-[640px] text-[15px] leading-7 text-muted">{s.body}</p>
                <CodeBlock className="mt-5" code={s.code[lang]} title={docs.langs.find((l) => l.value === lang)?.label} />
              </li>
            ))}
            <li id={docs.try.id} className="scroll-mt-8">
              <div className="flex items-baseline gap-3">
                <span className="tabular font-mono text-[13px] text-faint">{String(docs.steps.length + 1).padStart(2, '0')}</span>
                <h2 className="text-[22px] tracking-[-0.015em]">{docs.try.title}</h2>
              </div>
              <p className="mt-2 max-w-[640px] text-[15px] leading-7 text-muted">{docs.try.body}</p>
              <div className="mt-5">
                <TryIt />
              </div>
            </li>
          </ol>

          <div className="mt-16 border-t border-line pt-10">
            <h2 className="text-[18px]">{docs.next.title}</h2>
            <ul className="mt-3">
              {docs.next.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="group inline-flex min-h-10 items-center gap-2 text-[15px] text-ink-2 hover:text-ink">
                    {l.label}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  )
}
