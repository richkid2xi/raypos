import { Container } from '../components/Container'
import { Logo, renderBrand } from '../components/Logo'
import { brand, footer } from '../content'
import { Link } from '../lib/router'

export function Footer() {
  return (
    <footer className="pb-12">
      <Container>
        <div className="grid gap-12 border-t border-line pt-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link href="/" aria-label={`${brand.name} home`} className="-m-2 inline-flex rounded-control-sm p-2">
              <Logo wordmark />
            </Link>
            <p className="mt-4 max-w-[260px] text-[15px] leading-6 text-muted">{footer.blurb}</p>
          </div>
          {footer.columns.map((col) => (
            <div key={col.title}>
              <h2 className="text-[15px] text-muted">{col.title}</h2>
              <ul className="mt-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="inline-flex min-h-10 min-w-10 items-center text-[15px] text-ink-2 hover:text-ink">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-2 text-[13px] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>{renderBrand(footer.legal)}</p>
          <p>
            Designed and developed by{' '}
            <a
              href={brand.developer.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
            >
              {brand.developer.name}
            </a>
          </p>
        </div>
      </Container>
    </footer>
  )
}
