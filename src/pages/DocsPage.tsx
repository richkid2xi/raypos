import { useEffect, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'

import { CodeBlock } from '../components/CodeBlock'
import { Container } from '../components/Container'
import { Panel } from '../components/Panel'
import { Segmented } from '../components/Segmented'
import { docs } from '../content'
import type { Lang } from '../content'
import { cx } from '../lib/cx'
import { useSeo } from '../lib/seo'
import { Link } from '../lib/router'
import { KEYS, useStored } from '../lib/store'

const toc = [...docs.steps.map((s) => ({ id: s.id, title: s.title })), { id: docs.checklist.id, title: docs.checklist.title }]
const tocIds = toc.map((t) => t.id)

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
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

function OpeningChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>({})
  const toggle = (id: string) => setDone((prev) => ({ ...prev, [id]: !prev[id] }))
  const completed = docs.checklist.items.filter((i) => done[i.id]).length

  return (
    <Panel variant="inset" className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3 text-[13px] text-muted">
        <span>
          {completed} of {docs.checklist.items.length} completed
        </span>
        {completed > 0 && (
          <button type="button" onClick={() => setDone({})} className="text-muted underline-offset-4 hover:text-ink hover:underline">
            Clear
          </button>
        )}
      </div>
      <ul className="space-y-2">
        {docs.checklist.items.map((item) => {
          const checked = !!done[item.id]
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={checked}
                onClick={() => toggle(item.id)}
                className={cx(
                  'flex w-full items-start gap-3 rounded-control-sm border px-4 py-3 text-left text-[15px] transition-colors',
                  checked ? 'border-accent/40 bg-accent-bg text-ink' : 'border-line bg-panel text-ink-2 hover:border-line-strong hover:text-ink',
                )}
              >
                <span
                  aria-hidden
                  className={cx(
                    'mt-0.5 grid size-5 shrink-0 place-items-center rounded-[6px] border transition-colors',
                    checked ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong bg-transparent',
                  )}
                >
                  {checked && <Check className="size-3.5" strokeWidth={2.5} />}
                </span>
                <span className={cx(checked && 'line-through opacity-80')}>{item.label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export function DocsPage() {
  useSeo({
    title: 'Setup guide',
    description: 'Set up RayPos for your Ghanaian pharmacy in one afternoon. Import products, receive deliveries, open the till and start selling.',
    path: '/docs',
  })
  const [storedView, setLang] = useStored<Lang>(KEYS.lang, 'py')
  const lang: Lang = storedView === 'ts' ? 'ts' : 'py'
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
            <Segmented label="View format" options={docs.langs} value={lang} onChange={setLang} />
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
            <li id={docs.checklist.id} className="scroll-mt-8">
              <div className="flex items-baseline gap-3">
                <span className="tabular font-mono text-[13px] text-faint">{String(docs.steps.length + 1).padStart(2, '0')}</span>
                <h2 className="text-[22px] tracking-[-0.015em]">{docs.checklist.title}</h2>
              </div>
              <p className="mt-2 max-w-[640px] text-[15px] leading-7 text-muted">{docs.checklist.body}</p>
              <div className="mt-5">
                <OpeningChecklist />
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
