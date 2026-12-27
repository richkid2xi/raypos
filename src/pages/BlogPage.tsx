import { ArrowRight, Check, X } from 'lucide-react'

import { Badge } from '../components/Badge'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { blog } from '../content'
import type { BlogSection } from '../content'
import { Link } from '../lib/router'
import { useSeo } from '../lib/seo'
import { longDate } from '../shared/format'

/* The comparison table: RayPos against the options a Ghanaian pharmacy
   usually weighs up. Each cell is a short string or a true/false mark. */
function ComparisonTable() {
  return (
    <div className="relative overflow-x-auto rounded-card-sm border border-line" tabIndex={0} role="region" aria-label={blog.compare.title}>
      <table className="w-full min-w-[720px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-line text-muted">
            <th scope="col" className="sticky left-0 z-10 bg-page px-6 py-4 font-normal">
              <span className="sr-only">Feature</span>
            </th>
            {blog.compare.columns.map((c, i) => (
              <th key={c} scope="col" className={i === 0 ? 'px-6 py-4 font-medium text-ink' : 'px-6 py-4 font-normal text-ink-2'}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {blog.compare.rows.map((r) => (
            <tr key={r.label} className="border-b border-line last:border-0">
              <th scope="row" className="sticky left-0 z-10 bg-page px-6 py-4 font-normal text-muted">
                {r.label}
              </th>
              {r.values.map((v, i) => (
                <td key={i} className={i === 0 ? 'px-6 py-4 text-ink' : 'px-6 py-4 text-ink-2'}>
                  {typeof v === 'string' ? (
                    v
                  ) : v ? (
                    <>
                      <Check className="size-4 text-ink" aria-hidden />
                      <span className="sr-only">Yes</span>
                    </>
                  ) : (
                    <>
                      <X className="size-4 text-faint" aria-hidden />
                      <span className="sr-only">No</span>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function BlogPostPage({ slug }: { slug: string }) {
  const post = blog.posts.find((p) => p.slug === slug) ?? null
  const nf = blog.notFound
  useSeo(
    post
      ? {
          title: post.title,
          description: post.excerpt,
          path: `/blog/${post.slug}`,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.excerpt,
            datePublished: post.date,
            dateModified: post.date,
            url: `https://raypos.com.gh/blog/${post.slug}`,
            author: { '@type': 'Person', name: 'Richard Elikem Amenorpe', url: 'https://elidex.vercel.app' },
            publisher: { '@type': 'Organization', name: 'RayPos', url: 'https://raypos.com.gh' },
            about: post.tags,
          },
        }
      : { title: nf.title, description: nf.body, path: `/blog/${slug}` },
  )

  if (!post) {
    return (
      <section className="pb-24 pt-10 sm:pt-14">
        <Container>
          <h1 className="text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">{nf.title}</h1>
          <p className="mt-3 max-w-[560px] text-[17px] leading-7 text-muted">{nf.body}</p>
          <ButtonLink href="/blog" className="mt-8">
            {nf.back}
          </ButtonLink>
        </Container>
      </section>
    )
  }

  return (
    <article className="pb-24 pt-6 sm:pt-8">
      <Container className="max-w-[820px]">
        <Link href="/blog" className="inline-flex min-h-10 items-center gap-1.5 text-[14px] text-muted hover:text-ink">
          <ArrowRight className="size-4 rotate-180" aria-hidden />
          {blog.back}
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-muted">
          <time dateTime={post.date}>{longDate(post.date)}</time>
          <span aria-hidden>·</span>
          <span>{post.readTime}</span>
        </div>
        <h1 className="mt-3 text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">{post.title}</h1>
        <p className="mt-4 text-[18px] leading-8 text-muted">{post.excerpt}</p>
        <div className="mt-6 flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <Badge key={t} tone="outline">
              {t}
            </Badge>
          ))}
        </div>

        <div className="mt-10 space-y-10">
          {post.sections.map((s: BlogSection) => (
            <section key={s.heading}>
              <h2 className="text-[24px] leading-[1.25] tracking-[-0.02em]">{s.heading}</h2>
              {s.body.map((p) => (
                <p key={p} className="mt-3 text-[16px] leading-7 text-ink-2">
                  {p}
                </p>
              ))}
              {s.points && (
                <ul className="mt-4 space-y-2">
                  {s.points.map((it) => (
                    <li key={it} className="flex items-start gap-2.5 text-[15px] leading-6 text-ink-2">
                      <Check className="mt-1 size-4 shrink-0 text-muted" aria-hidden />
                      {it}
                    </li>
                  ))}
                </ul>
              )}
              {s.negative && (
                <ul className="mt-4 space-y-2">
                  {s.negative.map((it) => (
                    <li key={it} className="flex items-start gap-2.5 text-[15px] leading-6 text-muted">
                      <X className="mt-1 size-4 shrink-0 text-faint" aria-hidden />
                      {it}
                    </li>
                  ))}
                </ul>
              )}
              {s.table && (
                <div className="mt-5">
                  <ComparisonTable />
                  <p className="mt-2 text-[13px] text-muted sm:hidden">{blog.compare.hint}</p>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="mt-14 rounded-card-sm bg-panel-2 p-6 ring-1 ring-ink/[0.04] sm:p-8">
          <h2 className="text-[20px] tracking-[-0.015em]">{blog.cta.title}</h2>
          <p className="mt-2 max-w-[520px] text-[15px] leading-6 text-muted">{blog.cta.body}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/pricing">{blog.cta.primary}</ButtonLink>
            <ButtonLink href="/docs" variant="secondary">
              {blog.cta.secondary}
            </ButtonLink>
          </div>
        </div>

        <p className="mt-8 text-[14px] text-muted">
          {blog.writtenBy}{' '}
          <a href="https://elidex.vercel.app" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            Richard Elikem Amenorpe
          </a>
        </p>
      </Container>
    </article>
  )
}

export function BlogPage() {
  useSeo({
    title: 'Blog and pharmacy POS comparison',
    description: blog.seoDescription,
    path: '/blog',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: `${blog.title} · RayPos`,
      url: 'https://raypos.com.gh/blog',
      blogPost: blog.posts.map((p) => ({
        '@type': 'BlogPosting',
        headline: p.title,
        description: p.excerpt,
        datePublished: p.date,
        url: `https://raypos.com.gh/blog/${p.slug}`,
        author: { '@type': 'Person', name: 'Richard Elikem Amenorpe', url: 'https://elidex.vercel.app' },
      })),
    },
  })

  return (
    <section className="pb-24 pt-6 sm:pt-8">
      <Container>
        <p className="text-[15px] text-muted">{blog.eyebrow}</p>
        <h1 className="mt-3 max-w-[860px] text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">{blog.title}</h1>
        <p className="mt-4 max-w-[640px] text-[17px] leading-7 text-muted">{blog.lead}</p>

        <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
          <div className="min-w-0">
            <Reveal>
              <h2 className="text-[26px] tracking-[-0.02em]">{blog.compare.title}</h2>
              <p className="mt-2 max-w-[640px] text-[15px] leading-6 text-muted">{blog.compare.lead}</p>
            </Reveal>
            <div className="mt-6">
              <ComparisonTable />
              <p className="mt-2 text-[13px] text-muted sm:hidden">{blog.compare.hint}</p>
            </div>
            <p className="mt-3 text-[13px] text-faint">{blog.compare.note}</p>

            <div className="mt-16 grid gap-6 sm:grid-cols-2">
              {blog.reasons.map((r, i) => (
                <Reveal key={r.title} delay={i * 0.05}>
                  <div className="h-full rounded-card-sm bg-panel-2 p-6 ring-1 ring-ink/[0.04]">
                    <h3 className="text-[18px] tracking-[-0.01em] text-ink">{r.title}</h3>
                    <p className="mt-2 text-[15px] leading-6 text-muted">{r.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <div className="mt-16">
              <h2 className="text-[26px] tracking-[-0.02em]">{blog.postsTitle}</h2>
              <ol className="mt-6">
                {blog.posts.map((p) => (
                  <li key={p.slug} className="border-t border-line py-8 last:border-b">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                      <time dateTime={p.date}>{longDate(p.date)}</time>
                      <span aria-hidden>·</span>
                      <span>{p.readTime}</span>
                    </div>
                    <h3 className="mt-2 text-[22px] leading-[1.25] tracking-[-0.02em]">
                      <Link href={`/blog/${p.slug}`} className="transition-colors hover:text-muted">
                        {p.title}
                      </Link>
                    </h3>
                    <p className="mt-2 max-w-[640px] text-[15px] leading-7 text-muted">{p.excerpt}</p>
                    <Link href={`/blog/${p.slug}`} className="group mt-3 inline-flex min-h-10 items-center gap-2 text-[15px] font-medium text-ink">
                      Read the article
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <aside className="lg:pt-[52px]">
            <div className="rounded-card-sm bg-panel-2 p-6 ring-1 ring-ink/[0.04] lg:sticky lg:top-[104px]">
              <Badge tone="success">{blog.cta.badge}</Badge>
              <h2 className="mt-4 text-[18px] tracking-[-0.01em]">{blog.cta.title}</h2>
              <p className="mt-2 text-[15px] leading-6 text-muted">{blog.cta.body}</p>
              <ButtonLink href="/pricing" block className="mt-6">
                {blog.cta.primary}
              </ButtonLink>
              <ButtonLink href="/docs" variant="secondary" block className="mt-2">
                {blog.cta.secondary}
              </ButtonLink>
            </div>
          </aside>
        </div>
      </Container>
    </section>
  )
}
