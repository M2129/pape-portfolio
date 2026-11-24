import { useEffect, useRef, useState } from 'react'
import '../styles/section.css'

// Fait apparaître son contenu en fondu quand il entre dans l'écran.
// Un élément déjà dépassé (saut vers une ancre située plus bas) est aussi révélé,
// pour qu'aucun contenu ne reste invisible au retour en arrière.
// `delay` (en ms) permet un léger décalage entre éléments voisins.
function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...props }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')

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
    // Un saut d'ancre ne produit aucune notification pour les éléments survolés.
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

  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={{ '--reveal-delay': `${delay}ms` }}
      {...props}
    >
      {children}
    </Tag>
  )
}

export default Reveal
