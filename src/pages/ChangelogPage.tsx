import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Check, Inbox } from 'lucide-react'

import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Input } from '../components/Field'
import { Notice } from '../components/Notice'
import { Panel } from '../components/Panel'
import { Reveal } from '../components/Reveal'
import { Segmented } from '../components/Segmented'
import { changelog, images } from '../content'
import type { ChangeTag } from '../content'
import { api } from '../lib/api'
import { Link } from '../lib/router'
import { useSeo } from '../lib/seo'
import type { FieldErrors } from '../lib/api'
import { longDate } from '../shared/format'
import { validateEmail } from '../shared/validate'

const PAGE = 4

function Subscribe() {
  const s = changelog.subscribe
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'failed'>('idle')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const err = validateEmail(email)
    setError(err)
    if (err) return
    setState('loading')
    const res = await api<FieldErrors>('/api/subscribe', { body: { email } })
    if (res.ok) setState('done')
    else if (res.status === 422) {
      setError(res.data?.errors?.email ?? 'Check your email.')
      setState('idle')
    } else setState('failed')
  }
  return (
    <Panel variant="inset" className="p-6">
      <h2 className="text-[17px]">{s.title}</h2>
      <p className="mt-1 text-[14px] leading-6 text-muted">{s.body}</p>
      {state === 'done' ? (
        <Notice tone="success" className="mt-5">
          {s.done}
        </Notice>
      ) : (
        <form onSubmit={submit} noValidate className="mt-5 space-y-3">
          <Input label={s.label} type="email" autoComplete="email" placeholder={s.placeholder} value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          {state === 'failed' && <Notice tone="error">Could not subscribe you. Try again.</Notice>}
          <Button type="submit" variant="secondary" block loading={state === 'loading'}>
            {s.submit}
          </Button>
        </form>
      )}
    </Panel>
  )
}

export function ChangelogPage() {
  useSeo({
    title: 'Changelog',
    description: 'Real updates and milestones shipped for RayPos: blog & SEO guides, POS workspace, Cashier queue, Orders, multi-tenant pharmacy backend, deep blue rebrand and free access.',
    path: '/changelog',
  })
  const [tag, setTag] = useState<'all' | ChangeTag>('all')
  const [shown, setShown] = useState(PAGE)
  const filtered = changelog.releases.filter((r) => tag === 'all' || (r.tags as ChangeTag[]).includes(tag))
  const visible = filtered.slice(0, shown)

  return (
    <section className="pb-24 pt-6 sm:pt-8">
      <Container>
        <h1 className="text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">
          <span className="block">{changelog.title}</span>
          <span className="block text-muted">{changelog.lead}</span>
        </h1>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
          <div className="min-w-0">
            <Segmented
              label="Filter releases"
              value={tag}
              onChange={(v) => {
                setTag(v)
                setShown(PAGE)
              }}
              options={[{ value: 'all' as const, label: changelog.all }, ...changelog.tags.map((t) => ({ value: t, label: t }))]}
              className="max-w-full overflow-x-auto"
            />

            {visible.length === 0 ? (
              <EmptyState icon={<Inbox className="size-5" aria-hidden />} title={changelog.empty} className="mt-10 rounded-card-sm border border-dashed border-line" />
            ) : (
              <ol className="mt-10">
                {visible.map((r) => (
                  <li key={r.id} id={r.id} className="grid gap-4 border-t border-line py-10 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-8">
                    <div>
                      <time dateTime={r.date} className="text-[14px] text-ink-2">
                        {longDate(r.date)}
                      </time>
                      <div className="mt-1 font-mono text-[13px] text-faint">{r.version}</div>
                    </div>
                    <Reveal>
                      <article>
                        <div className="flex flex-wrap gap-1.5">
                          {r.tags.map((t) => (
                            <Badge key={t} tone="outline">
                              {t}
                            </Badge>
                          ))}
                        </div>
                        <h2 className="mt-3 text-[24px] leading-[1.25] tracking-[-0.02em]">{r.title}</h2>
                        {'image' in r && r.image && (
                          <div className="relative mt-5 aspect-[16/9] overflow-hidden rounded-card-sm bg-panel-2">
                            <img src={images[r.image]} alt="" loading="lazy" className="size-full object-cover" />
                            <div className="grain pointer-events-none absolute inset-0 opacity-30" aria-hidden />
                          </div>
                        )}
                        <p className="mt-5 max-w-[640px] text-[15px] leading-7 text-muted">{r.body}</p>
                        <ul className="mt-4 space-y-2">
                          {r.items.map((it) => (
                            <li key={it} className="flex items-start gap-2.5 text-[15px] text-ink-2">
                              <Check className="mt-1 size-4 shrink-0 text-muted" aria-hidden />
                              {it}
                            </li>
                          ))}
                        </ul>
                        {'link' in r && r.link && (
                          <Link href={r.link.href} className="group mt-5 inline-flex min-h-10 items-center gap-1.5 text-[15px] font-medium text-accent hover:text-ink">
                            {r.link.label}
                            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                          </Link>
                        )}
                      </article>
                    </Reveal>
                  </li>
                ))}
              </ol>
            )}

            {filtered.length > shown && (
              <Button variant="outline" onClick={() => setShown((n) => n + PAGE)} className="mt-2">
                {changelog.more}
              </Button>
            )}
          </div>

          <aside className="lg:pt-[60px]">
            <div className="lg:sticky lg:top-[104px]">
              <Subscribe />
            </div>
          </aside>
        </div>
      </Container>
    </section>
  )
}
