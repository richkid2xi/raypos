import { brand, hero } from '../content'
import { useSeo } from '../lib/seo'
import { Cta } from '../sections/Cta'
import { Features } from '../sections/Features'
import { Hero } from '../sections/Hero'
import { Integrate } from '../sections/Integrate'
import { PlansTeaser } from '../sections/PlansTeaser'
import { Stats } from '../sections/Stats'
import { Workflow } from '../sections/Workflow'

const homeDescription =
  'RayPos is a free pharmacy inventory and POS system built in Ghana. Track batches and expiry dates, take cash, card or mobile money, and reorder in time.'

export function Home() {
  useSeo({
    title: brand.name,
    description: homeDescription,
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          name: 'RayPos',
          url: brand.url,
          email: brand.email,
          areaServed: { '@type': 'Country', name: 'Ghana' },
          founder: { '@type': 'Person', name: brand.developer.name, url: brand.developer.url },
        },
        {
          '@type': 'WebSite',
          name: 'RayPos',
          url: brand.url,
          inLanguage: 'en-GH',
        },
        {
          '@type': 'SoftwareApplication',
          name: 'RayPos',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web, Windows, macOS, Android',
          description: hero.pitch,
          url: brand.url,
          areaServed: { '@type': 'Country', name: 'Ghana' },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'GHS',
            price: '0',
            url: `${brand.url}/pricing`,
          },
        },
      ],
    },
  })
  return (
    <>
      <Hero />
      <Features />
      <Workflow />
      <Stats />
      <Integrate />
      <PlansTeaser />
      <Cta />
    </>
  )
}
