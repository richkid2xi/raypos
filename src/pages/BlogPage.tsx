import { ArrowRight, Check, X } from 'lucide-react'

import { Accordion } from '../components/Accordion'
import { Badge } from '../components/Badge'
import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { blog, brand } from '../content'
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
                      <Check className="size-4 text-accent" aria-hidden />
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
  const related = blog.posts.filter((p) => p.slug !== slug)
  const nf = blog.notFound
  const words = post ? post.sections.reduce((n, s) => n + s.body.join(' ').split(/\s+/).length, 0) : 0

  useSeo(
    post
      ? {
          title: post.title,
          description: post.excerpt,
          path: `/blog/${post.slug}`,
          type: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'BlogPosting',
                headline: post.title,
                description: post.excerpt,
                datePublished: post.date,
                dateModified: '2026-12-31',
                inLanguage: 'en-GH',
                wordCount: words,
                articleSection: 'Pharmacy POS & Inventory',
                keywords: post.tags.join(', '),
                image: `${brand.url}/og-image.png`,
                mainEntityOfPage: { '@type': 'WebPage', '@id': `${brand.url}/blog/${post.slug}` },
                url: `${brand.url}/blog/${post.slug}`,
                author: { '@type': 'Person', name: brand.developer.name, url: brand.developer.url },
                publisher: {
                  '@type': 'Organization',
                  name: brand.name,
                  url: brand.url,
                  logo: { '@type': 'ImageObject', url: `${brand.url}/favicon-512.png` },
                },
                about: [
                  { '@type': 'SoftwareApplication', name: 'RayPos', applicationCategory: 'BusinessApplication', operatingSystem: 'Web' },
                  ...post.tags.map((t) => ({ '@type': 'Thing', name: t })),
                ],
                mentions: [
                  { '@type': 'Thing', name: 'Pharmacy POS software in Ghana' },
                  { '@type': 'Thing', name: 'Generic retail POS systems' },
                  { '@type': 'Thing', name: 'Microsoft Excel spreadsheets' },
                  { '@type': 'Thing', name: 'MTN MoMo' },
                  { '@type': 'Thing', name: 'Telecel Cash' },
                  { '@type': 'Thing', name: 'AT Money' },
                ],
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${brand.url}/` },
                  { '@type': 'ListItem', position: 2, name: 'Blog', item: `${brand.url}/blog` },
                  { '@type': 'ListItem', position: 3, name: post.title, item: `${brand.url}/blog/${post.slug}` },
                ],
              },
            ],
          },
        }
      : { title: nf.title, description: nf.body, path: `/blog/${slug}`, noindex: true },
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
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span aria-hidden>/</span>
          <Link href="/blog" className="hover:text-ink">
            Blog
          </Link>
          <span aria-hidden>/</span>
          <span className="truncate text-ink-2">{post.title}</span>
        </nav>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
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
                      <Check className="mt-1 size-4 shrink-0 text-accent" aria-hidden />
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

        {/* Internal cross-links to other comparison guides and product pages */}
        <section aria-labelledby="related-title" className="mt-14 border-t border-line pt-10">
          <h2 id="related-title" className="text-[20px] tracking-[-0.015em]">
            {blog.relatedTitle}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/blog/${r.slug}`}
                className="group rounded-card-sm border border-line bg-panel-2 p-5 transition-colors hover:border-line-strong"
              >
                <div className="text-[12.5px] text-faint">{r.readTime}</div>
                <div className="mt-1.5 text-[16px] leading-snug text-ink group-hover:text-accent">{r.title}</div>
                <div className="mt-2 inline-flex items-center gap-1 text-[13.5px] text-muted group-hover:text-ink">
                  Read guide
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2 text-[13.5px]">
            {[
              { label: 'Full POS comparison table', href: '/blog#comparison' },
              { label: 'Free plans & FAQ', href: '/pricing' },
              { label: 'Pharmacy setup guide', href: '/docs' },
              { label: 'Latest releases', href: '/changelog' },
            ].map((l) => (
              <Link key={l.href} href={l.href} className="rounded-pill border border-line px-3.5 py-1.5 text-muted transition-colors hover:border-line-strong hover:text-ink">
                {l.label}
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-12 rounded-card-sm bg-panel-2 p-6 ring-1 ring-ink/[0.04] sm:p-8">
          <h2 className="text-[20px] tracking-[-0.015em]">{blog.cta.title}</h2>
          <p className="mt-2 max-w-[520px] text-[15px] leading-6 text-muted">{blog.cta.body}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/docs">{blog.cta.primary}</ButtonLink>
            <ButtonLink href="/pricing" variant="secondary">
              See free plans
            </ButtonLink>
          </div>
        </div>

        <p className="mt-8 text-[14px] text-muted">
          {blog.writtenBy}{' '}
          <a href={brand.developer.url} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            {brand.developer.name}
          </a>
        </p>
      </Container>
    </article>
  )
}

export function BlogPage() {
  useSeo({
    title: 'Blog & Pharmacy POS Comparison in Ghana',
    description: blog.seoDescription,
    path: '/blog',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Blog',
          name: `${blog.title} · RayPos`,
          description: blog.seoDescription,
          url: `${brand.url}/blog`,
          inLanguage: 'en-GH',
          publisher: { '@type': 'Organization', name: brand.name, url: brand.url },
          blogPost: blog.posts.map((p) => ({
            '@type': 'BlogPosting',
            headline: p.title,
            description: p.excerpt,
            datePublished: p.date,
            dateModified: '2026-12-31',
            url: `${brand.url}/blog/${p.slug}`,
            image: `${brand.url}/og-image.png`,
            author: { '@type': 'Person', name: brand.developer.name, url: brand.developer.url },
          })),
        },
        {
          '@type': 'ItemList',
          name: 'Pharmacy POS Buyer Guides & Comparisons in Ghana',
          itemListElement: blog.posts.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: p.title,
            url: `${brand.url}/blog/${p.slug}`,
          })),
        },
        {
          '@type': 'FAQPage',
          mainEntity: blog.faq.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${brand.url}/` },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: `${brand.url}/blog` },
          ],
        },
      ],
    },
  })

  return (
    <section className="pb-24 pt-6 sm:pt-8">
      <Container>
        <p className="text-[15px] text-muted">{blog.eyebrow}</p>
        <h1 className="mt-3 max-w-[860px] text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">{blog.title}</h1>
        <p className="mt-4 max-w-[640px] text-[17px] leading-7 text-muted">{blog.lead}</p>

        <nav aria-label="Quick guide links" className="mt-7 flex flex-wrap gap-2 text-[13.5px]">
          {blog.exploreLinks.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-pill border border-line bg-panel-2 px-3.5 py-1.5 text-ink-2 transition-colors hover:border-line-strong hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
          <div className="min-w-0">
            <div id="comparison" className="scroll-mt-28">
              <Reveal>
                <h2 className="text-[26px] tracking-[-0.02em]">{blog.compare.title}</h2>
                <p className="mt-2 max-w-[640px] text-[15px] leading-6 text-muted">{blog.compare.lead}</p>
              </Reveal>
              <div className="mt-6">
                <ComparisonTable />
                <p className="mt-2 text-[13px] text-muted sm:hidden">{blog.compare.hint}</p>
              </div>
              <p className="mt-3 text-[13px] text-faint">{blog.compare.note}</p>
            </div>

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

            <section id="faq" aria-labelledby="blog-faq-title" className="mt-16 scroll-mt-28">
              <h2 id="blog-faq-title" className="text-[26px] tracking-[-0.02em]">
                {blog.faqTitle}
              </h2>
              <div className="mt-6">
                <Accordion items={blog.faq} />
              </div>
            </section>
          </div>

          <aside className="lg:pt-[52px]">
            <div className="rounded-card-sm bg-panel-2 p-6 ring-1 ring-ink/[0.04] lg:sticky lg:top-[104px]">
              <Badge tone="success">{blog.cta.badge}</Badge>
              <h2 className="mt-4 text-[18px] tracking-[-0.01em]">{blog.cta.title}</h2>
              <p className="mt-2 text-[15px] leading-6 text-muted">{blog.cta.body}</p>
              <ButtonLink href="/docs" block className="mt-6">
                {blog.cta.primary}
              </ButtonLink>
              <ButtonLink href="/pricing" variant="secondary" block className="mt-2">
                See free plans
              </ButtonLink>
              <Link href="/changelog" className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] text-muted hover:text-ink">
                View latest releases
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </aside>
        </div>
      </Container>
    </section>
  )
}
