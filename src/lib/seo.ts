import { useEffect } from 'react'

import { brand } from '../content'

/*
  Small head manager: every page calls useSeo() on mount to set its own
  title, description, canonical URL, robots directive, social cards and
  (optionally) a JSON-LD block. Base tags for the home page live in
  index.html so crawlers see them without running JavaScript.
*/

const ORIGIN = brand.url
const DEFAULT_IMAGE = `${ORIGIN}/og-image.png`

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export type SeoInput = {
  title: string
  description: string
  path: string
  image?: string
  imageAlt?: string
  type?: 'website' | 'article'
  noindex?: boolean
  /** Structured data for this page, as a plain JSON-LD object. */
  jsonLd?: Record<string, unknown>
}

export function useSeo({
  title,
  description,
  path,
  image = DEFAULT_IMAGE,
  imageAlt = 'RayPos: pharmacy inventory and POS system built in Ghana',
  type = 'website',
  noindex = false,
  jsonLd,
}: SeoInput) {
  useEffect(() => {
    const full = title === brand.name ? 'RayPos — Free Pharmacy Inventory & POS System in Ghana' : `${title} · RayPos`
    const normalizedPath = path === '/' ? '/' : path.startsWith('/') ? path : `/${path}`
    const url = `${ORIGIN}${normalizedPath}`
    const ogImage = image.startsWith('http') ? image : `${ORIGIN}${image}`

    document.title = full
    setMeta('meta[name="description"]', 'name', 'description', description)
    setMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    )
    setLink('canonical', url)

    setMeta('meta[property="og:type"]', 'property', 'og:type', type)
    setMeta('meta[property="og:title"]', 'property', 'og:title', full)
    setMeta('meta[property="og:description"]', 'property', 'og:description', description)
    setMeta('meta[property="og:url"]', 'property', 'og:url', url)
    setMeta('meta[property="og:image"]', 'property', 'og:image', ogImage)
    setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', imageAlt)

    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', full)
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage)
    setMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', imageAlt)

    const id = 'page-jsonld'
    document.getElementById(id)?.remove()
    if (jsonLd) {
      const script = document.createElement('script')
      script.id = id
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }
  }, [title, description, path, image, imageAlt, type, noindex, jsonLd])
}
