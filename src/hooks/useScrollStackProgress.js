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
    const setProgress = (progress) => {
      el.style.setProperty(cssVar, progress.toFixed(4))
      el.style.setProperty('--stack-visual-scale', (1 + progress * 0.045).toFixed(4))
      el.style.setProperty('--stack-visual-y', `${(-progress * 18).toFixed(2)}px`)
      el.style.setProperty('--stack-visual-opacity', `${(1 - progress * 0.14).toFixed(4)}`)
    }

    if (!enabled || mqReduced.matches) {
      setProgress(0)
      return undefined
    }

    let rafId = 0

    const update = () => {
      rafId = 0
      if (window.innerWidth < minDesktopWidth || mqReduced.matches) {
        setProgress(0)
        return
      }
      const rect = el.getBoundingClientRect()
      // Une section plus haute que le viewport peut fournir une progression
      // complète de 0 à 1, même si son contenu interne est sticky.
      const scrollDistance = Math.max(rect.height - window.innerHeight, 1)
      const progress = -rect.top / scrollDistance

      const clamped = Math.min(1, Math.max(0, progress))
      setProgress(clamped)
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
