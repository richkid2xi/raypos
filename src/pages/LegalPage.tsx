import { Container } from '../components/Container'
import { brand, legal } from '../content'
import { useSeo } from '../lib/seo'
import { Link } from '../lib/router'

export function LegalPage({ page }: { page: 'terms' | 'privacy' }) {
  const doc = legal[page]
  useSeo({ title: doc.title, description: doc.summary, path: `/${page}` })

  return (
    <section className="pb-24 pt-6 sm:pt-8">
      <Container className="max-w-[820px]">
        <p className="text-[15px] text-muted">{legal.eyebrow}</p>
        <h1 className="mt-3 text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">{doc.title}</h1>
        <p className="mt-3 text-[14px] text-faint">
          {legal.updated}: {doc.updated}
        </p>
        <p className="mt-4 max-w-[660px] text-[17px] leading-7 text-muted">{doc.summary}</p>

        <div className="mt-12 space-y-10 border-t border-line pt-10">
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-[21px] leading-[1.3] tracking-[-0.015em]">{s.heading}</h2>
              {s.body.map((p) => (
                <p key={p} className="mt-3 text-[15px] leading-7 text-ink-2">
                  {p}
                </p>
              ))}
              {s.points && (
                <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-7 text-ink-2 marker:text-faint">
                  {s.points.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="mt-12 rounded-card-sm bg-panel-2 p-6 text-[14px] leading-6 text-muted ring-1 ring-ink/[0.04]">
          <p>
            Questions about this page? Email{' '}
            <a href={`mailto:${brand.email}`} className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
              {brand.email}
            </a>
            .
          </p>
          <p className="mt-2">
            See also the{' '}
            <Link href={page === 'terms' ? '/privacy' : '/terms'} className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
              {page === 'terms' ? legal.privacy.title : legal.terms.title}
            </Link>
            .
          </p>
        </div>
      </Container>
    </section>
  )
}
