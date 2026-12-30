import { useEffect } from 'react'

export function usePortfolioMotion(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return undefined

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const clamp = (value) => Math.min(1, Math.max(0, value))
    const update = () => {
      frame = 0
      const desktop = window.innerWidth > 900
      const enabled = !preference.matches
      const orbit = root.querySelector('.skills-orbit')
      const cards = [...root.querySelectorAll('.project-stack__item')]
      const positions = cards.map((card) => card.getBoundingClientRect())
      const fits = cards.map((card) => card.offsetHeight + 150 < window.innerHeight)
      const orbitBounds = orbit?.getBoundingClientRect()
      const bridge = root.querySelector('.chapter-bridge')
      const bridgeBounds = bridge?.getBoundingClientRect()
      const footer = root.querySelector('.footer__name')
      const footerBounds = footer?.getBoundingClientRect()

      if (orbit && orbitBounds) {
        const progress = enabled && desktop
          ? clamp((window.innerHeight - orbitBounds.top) / (window.innerHeight + orbitBounds.height))
          : 0.5
        if (!enabled || !desktop || !orbit.matches(':hover, :focus-within')) {
          orbit.style.setProperty('--orbit-turn', `${(progress - 0.5) * 110}deg`)
        }
      }

      if (bridge && bridgeBounds) {
        const progress = enabled && desktop
          ? clamp(-bridgeBounds.top / Math.max(bridgeBounds.height - window.innerHeight, 1))
          : 1
        bridge.style.setProperty('--chapter-p', progress.toFixed(4))
      }

      if (footer && footerBounds) {
        const progress = enabled
          ? clamp((window.innerHeight - footerBounds.top) / Math.max(footerBounds.height + window.innerHeight * 0.25, 1))
          : 1
        footer.querySelectorAll('.footer__letter').forEach((letter, index) => {
          const wave = Math.sin(progress * Math.PI) * Math.sin(index * 0.65)
          letter.style.setProperty('--letter-stretch', (0.68 + progress * 0.32 + wave * 0.12).toFixed(4))
          letter.style.setProperty('--letter-rise', `${(wave * -16).toFixed(2)}px`)
        })
      }

      cards.forEach((card, index) => {
        card.dataset.stackFit = String(fits[index])
        const next = positions[index + 1]
        const overlap = enabled && desktop && fits[index] && window.innerHeight > 760 && next
          ? clamp((window.innerHeight * 0.8 - next.top) / (window.innerHeight * 0.65))
          : 0
        card.style.setProperty('--card-scale', (1 - overlap * 0.085).toFixed(4))
        card.style.setProperty('--card-tilt', `${(-overlap * 2).toFixed(3)}deg`)
      })
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new MutationObserver(schedule)
    observer.observe(root, { childList: true, subtree: true })
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    preference.addEventListener('change', schedule)
    schedule()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      preference.removeEventListener('change', schedule)
    }
  }, [ref])
}
