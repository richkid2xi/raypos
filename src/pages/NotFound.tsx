import { ButtonLink } from '../components/Button'
import { Container } from '../components/Container'
import { notFound } from '../content'
import { useSeo } from '../lib/seo'

export function NotFound() {
  useSeo({ title: 'Page not found', description: 'The page you asked for does not exist or has moved.', path: window.location.pathname })
  return (
    <section className="py-28 sm:py-40">
      <Container>
        <p className="font-mono text-[14px] text-muted">404</p>
        <h1 className="mt-4 text-[34px] leading-[1.2] tracking-[-0.025em] sm:text-[41px]">
          <span className="block">{notFound.title}</span>
          <span className="block text-muted">{notFound.body}</span>
        </h1>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/">{notFound.home}</ButtonLink>
          <ButtonLink href="/docs" variant="secondary">
            {notFound.docs}
          </ButtonLink>
        </div>
      </Container>
    </section>
  )
}
