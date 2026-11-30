import { useEffect } from 'react'

// Met à jour la variable CSS `--stack-p` (de 0 à 1) directement sur le nœud DOM
// pendant que la section sort du viewport, sans déclencher de re-rendu React.
export function useScrollStackProgress(
  ref,
  {
    enabled = true,
    cssVar = '--stack-p',
    minDesktopWidth = 1025,
  } = {},
) {
  useEffect(() => {
    const el = ref.current
    if (!el || typeof window === 'undefined') return undefined

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!enabled || mqReduced.matches) {
      el.style.setProperty(cssVar, '0')
      return undefined
    }

    let rafId = 0

    const update = () => {
      rafId = 0
      if (window.innerWidth < minDesktopWidth || mqReduced.matches) {
        el.style.setProperty(cssVar, '0')
        return
      }
      const rect = el.getBoundingClientRect()
      const height = Math.max(rect.height, 1)
      const isSticky = getComputedStyle(el).position === 'sticky'
      const nextEl = el.nextElementSibling

      const progress =
        isSticky && nextEl
          ? 1 - nextEl.getBoundingClientRect().top / height
          : -rect.top / height

      const clamped = Math.min(1, Math.max(0, progress))
      el.style.setProperty(cssVar, clamped.toFixed(4))
    }

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update)
      }
    }

    update()
    window.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('resize', onScrollOrResize, { passive: true })
    mqReduced.addEventListener('change', onScrollOrResize)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('resize', onScrollOrResize)
      mqReduced.removeEventListener('change', onScrollOrResize)
    }
  }, [ref, enabled, cssVar, minDesktopWidth])
}
