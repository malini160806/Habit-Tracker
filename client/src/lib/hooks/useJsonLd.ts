import { useEffect } from 'react'

/**
 * Injects a <script type="application/ld+json"> into <head> for the lifetime of the
 * calling component, removing it on unmount. Separate from index.html's static
 * SoftwareApplication schema — use this for structured data that only applies to one
 * section of one route (e.g. FAQPage on the landing page's FAQ accordion).
 */
export function useJsonLd(data: object, key: string) {
  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.jsonldKey = key
    script.textContent = JSON.stringify(data)
    document.head.appendChild(script)
    return () => {
      script.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}
