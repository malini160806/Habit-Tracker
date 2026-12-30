import { useEffect } from 'react'

const DEFAULT_TITLE = 'Life OS 2027 — Build better habits. Grow a better you.'
const DEFAULT_DESCRIPTION =
  'Life OS 2027 — a gamified personal productivity planner with a living habit garden, virtual forest, and calm, premium design.'
const SITE_ORIGIN = 'https://www.lifeos2027.in'

interface SeoOptions {
  /** Full page title, e.g. "Log in — Life OS 2027". */
  title?: string
  /** Page-specific meta/OG/Twitter description. */
  description?: string
  /** Path (e.g. "/login") used to build the canonical URL. Defaults to "/". */
  path?: string
  /** Set true on pages with no unique indexable content (auth walls, 404s, demo bootstraps). */
  noindex?: boolean
}

function setMeta(selector: string, attr: string, content: string) {
  const el = document.head.querySelector(selector)
  if (el) el.setAttribute(attr, content)
}

/**
 * Updates document.title, meta description/OG/Twitter copy, canonical link, and the
 * robots meta tag for the lifetime of the calling route — then restores the
 * index.html defaults on unmount. This is a pure client-rendered SPA with no SSR, so
 * this is the only way per-route <head> content exists at all (crawlers that execute
 * JS, like Googlebot, pick it up; link-preview bots that don't execute JS fall back to
 * index.html's static homepage tags, which is an acceptable default for a share link).
 */
export function useSeo({ title, description, path = '/', noindex = false }: SeoOptions) {
  useEffect(() => {
    const resolvedTitle = title ?? DEFAULT_TITLE
    const resolvedDescription = description ?? DEFAULT_DESCRIPTION
    const canonicalUrl = `${SITE_ORIGIN}${path}`

    document.title = resolvedTitle
    setMeta('meta[name="description"]', 'content', resolvedDescription)
    setMeta('meta[name="robots"]', 'content', noindex ? 'noindex, nofollow' : 'index, follow')
    setMeta('link[rel="canonical"]', 'href', canonicalUrl)
    setMeta('meta[property="og:title"]', 'content', resolvedTitle)
    setMeta('meta[property="og:description"]', 'content', resolvedDescription)
    setMeta('meta[property="og:url"]', 'content', canonicalUrl)
    setMeta('meta[name="twitter:title"]', 'content', resolvedTitle)
    setMeta('meta[name="twitter:description"]', 'content', resolvedDescription)

    return () => {
      document.title = DEFAULT_TITLE
      setMeta('meta[name="description"]', 'content', DEFAULT_DESCRIPTION)
      setMeta('meta[name="robots"]', 'content', 'index, follow')
      setMeta('link[rel="canonical"]', 'href', `${SITE_ORIGIN}/`)
      setMeta('meta[property="og:title"]', 'content', DEFAULT_TITLE)
      setMeta('meta[property="og:description"]', 'content', DEFAULT_DESCRIPTION)
      setMeta('meta[property="og:url"]', 'content', `${SITE_ORIGIN}/`)
      setMeta('meta[name="twitter:title"]', 'content', DEFAULT_TITLE)
      setMeta('meta[name="twitter:description"]', 'content', DEFAULT_DESCRIPTION)
    }
  }, [title, description, path, noindex])
}
