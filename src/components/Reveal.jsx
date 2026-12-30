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
    const checkPosition = () => {
      frame = 0
      const bounds = el.getBoundingClientRect()
      if (el.contains(document.activeElement) || bounds.bottom < 0) {
        setVisible(true)
      } else if (bounds.top >= window.innerHeight) {
        setVisible(false)
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(checkPosition)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0 || el.contains(document.activeElement)) {
          setVisible(true)
        } else if (entry.boundingClientRect.top >= window.innerHeight) {
          setVisible(false)
        }
      },
      { threshold: [0, 0.12] },
    )

    observer.observe(el)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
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
