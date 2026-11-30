import { useEffect, useRef, useState } from 'react'
import '../styles/section.css'

const VALID_VARIANTS = new Set([
  'fade-up',
  'fade-in',
  'reveal-left',
  'reveal-right',
  'reveal-scale',
  'reveal-blur',
])

// Fait apparaître son contenu avec une variante éditoriale quand il entre dans l'écran.
// Un élément déjà dépassé (saut vers une ancre située plus bas) est aussi révélé,
// pour qu'aucun contenu ne reste invisible au retour en arrière.
function Reveal({
  as: Tag = 'div',
  variant = 'fade-up',
  delay = 0,
  duration,
  className = '',
  style,
  children,
  ...props
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')
  const safeVariant = VALID_VARIANTS.has(variant) ? variant : 'fade-up'

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined

    let frame = 0
    const stop = () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
    const show = () => {
      setVisible(true)
      stop()
    }
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (el.getBoundingClientRect().bottom < 0) show()
      })
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) show()
      },
      { threshold: 0.12 },
    )

    observer.observe(el)
    window.addEventListener('scroll', onScroll, { passive: true })
    return stop
  }, [])

  const mergedStyle = {
    '--reveal-delay': `${delay}ms`,
    ...(duration !== undefined ? { '--reveal-duration': `${duration}ms` } : {}),
    ...style,
  }

  return (
    <Tag
      ref={ref}
      className={`reveal reveal--${safeVariant} ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={mergedStyle}
      {...props}
    >
      {children}
    </Tag>
  )
}

export default Reveal
