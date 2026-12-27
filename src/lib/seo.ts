import { useEffect } from 'react'

import { brand } from '../content'

/*
  Small head manager: every page calls useSeo() on mount to set its own
  title, description, canonical URL, social cards and (optionally) a JSON-LD
  block. Base tags for the home page live in index.html so crawlers see them
  without running JavaScript.
*/

const ORIGIN = brand.url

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
  /** Structured data for this page, as a plain JSON-LD object. */
  jsonLd?: Record<string, unknown>
}

export function useSeo({ title, description, path, jsonLd }: SeoInput) {
  useEffect(() => {
    const full = title === brand.name ? 'RayPos: Pharmacy Inventory & POS System in Ghana' : `${title} · RayPos`
    const url = `${ORIGIN}${path === '/' ? '/' : path}`
    document.title = full
    setMeta('meta[name="description"]', 'name', 'description', description)
    setLink('canonical', url)
    setMeta('meta[property="og:title"]', 'property', 'og:title', full)
    setMeta('meta[property="og:description"]', 'property', 'og:description', description)
    setMeta('meta[property="og:url"]', 'property', 'og:url', url)
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', full)
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)

    const id = 'page-jsonld'
    document.getElementById(id)?.remove()
    if (jsonLd) {
      const script = document.createElement('script')
      script.id = id
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }
  }, [title, description, path, jsonLd])
}
