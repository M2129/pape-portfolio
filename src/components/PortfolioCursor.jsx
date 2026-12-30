import { useEffect, useRef } from 'react'
import '../styles/cursor.css'

function PortfolioCursor({ portfolioRef }) {
  const cursorRef = useRef(null)
  const dotRef = useRef(null)
  const ringRef = useRef(null)

  useEffect(() => {
    const root = portfolioRef.current
    const cursor = cursorRef.current
    const dot = dotRef.current
    const ring = ringRef.current
    if (!root || !cursor || !dot || !ring) return undefined

    const media = window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)')
    let frame = 0
    let targetX = 0
    let targetY = 0
    let ringX = 0
    let ringY = 0
    let tracking = false
    let previousTime = 0

    const hide = () => {
      tracking = false
      root.classList.remove('has-custom-cursor')
      cursor.classList.remove('is-visible', 'is-interactive', 'is-pressed')
      cancelAnimationFrame(frame)
      frame = 0
      previousTime = 0
    }

    const updateTarget = (target) => {
      if (!target || !root.contains(target) || target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) {
        hide()
        return false
      }
      cursor.classList.toggle('is-interactive', Boolean(target.closest('a[href], button:not(:disabled):not([aria-disabled="true"]), summary, [role="button"], label[for]')))
      return true
    }

    const drawRing = (time) => {
      frame = 0
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 16.67
      previousTime = time
      const smoothing = 1 - Math.pow(0.82, elapsed / 16.67)
      ringX += (targetX - ringX) * smoothing
      ringY += (targetY - ringY) * smoothing
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`
      if (Math.abs(targetX - ringX) + Math.abs(targetY - ringY) > 0.15) {
        frame = requestAnimationFrame(drawRing)
      } else {
        previousTime = 0
      }
    }

    const move = (event) => {
      if (!media.matches || event.pointerType !== 'mouse') {
        hide()
        return
      }
      if (!updateTarget(event.target)) return
      targetX = event.clientX
      targetY = event.clientY
      if (!tracking) {
        ringX = targetX
        ringY = targetY
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`
      }
      tracking = true
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`
      cursor.classList.add('is-visible')
      root.classList.add('has-custom-cursor')
      if (!frame) frame = requestAnimationFrame(drawRing)
    }

    const press = () => {
      if (tracking) cursor.classList.add('is-pressed')
    }
    const release = () => cursor.classList.remove('is-pressed')
    const scroll = () => {
      if (tracking) updateTarget(document.elementFromPoint(targetX, targetY))
    }
    const keyboard = (event) => {
      if (['Tab', 'Escape', 'Enter', ' '].includes(event.key)) hide()
    }

    root.addEventListener('pointermove', move, { passive: true })
    root.addEventListener('pointerleave', hide)
    root.addEventListener('pointerdown', press)
    window.addEventListener('pointerup', release)
    window.addEventListener('blur', hide)
    window.addEventListener('scroll', scroll, { passive: true })
    document.addEventListener('keydown', keyboard)
    document.addEventListener('visibilitychange', hide)
    media.addEventListener('change', hide)

    return () => {
      hide()
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', hide)
      root.removeEventListener('pointerdown', press)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('blur', hide)
      window.removeEventListener('scroll', scroll)
      document.removeEventListener('keydown', keyboard)
      document.removeEventListener('visibilitychange', hide)
      media.removeEventListener('change', hide)
    }
  }, [portfolioRef])

  return (
    <div className="portfolio-cursor" ref={cursorRef} aria-hidden="true">
      <span className="portfolio-cursor__dot" ref={dotRef} />
      <span className="portfolio-cursor__ring" ref={ringRef} />
    </div>
  )
}

export default PortfolioCursor
