import { useEffect, useRef } from 'react'

function LiquidGlassOrbs({ containerRef }) {
  const layerRef = useRef(null)

  useEffect(() => {
    const container = containerRef?.current
    const layer = layerRef.current
    if (!container || !layer) return undefined

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mqReduced.matches) return undefined

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let velX = 0
    let velY = 0
    let rafId = 0

    const animate = () => {
      // Ressort liquide doux pour une inertie organique au mouvement du curseur
      const stiffness = 0.065
      const damping = 0.78

      velX = (velX + (targetX - currentX) * stiffness) * damping
      velY = (velY + (targetY - currentY) * stiffness) * damping
      currentX += velX
      currentY += velY

      const speed = Math.min(1, Math.hypot(velX, velY) * 6)

      layer.style.setProperty('--gx', currentX.toFixed(4))
      layer.style.setProperty('--gy', currentY.toFixed(4))
      layer.style.setProperty('--g-speed', speed.toFixed(4))
      layer.style.setProperty('--glx', `${(50 + currentX * 26).toFixed(2)}%`)
      layer.style.setProperty('--gly', `${(35 + currentY * 22).toFixed(2)}%`)

      if (
        Math.abs(targetX - currentX) > 0.0005 ||
        Math.abs(targetY - currentY) > 0.0005 ||
        Math.abs(velX) > 0.0005 ||
        Math.abs(velY) > 0.0005
      ) {
        rafId = requestAnimationFrame(animate)
      } else {
        rafId = 0
      }
    }

    const startLoop = () => {
      if (!rafId && !mqReduced.matches) {
        rafId = requestAnimationFrame(animate)
      }
    }

    const onPointerMove = (event) => {
      const rect = container.getBoundingClientRect()
      const nx = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1
      const ny = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1
      targetX = Math.max(-1, Math.min(1, nx))
      targetY = Math.max(-1, Math.min(1, ny))
      startLoop()
    }

    const onPointerLeave = () => {
      targetX = 0
      targetY = 0
      startLoop()
    }

    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerleave', onPointerLeave, { passive: true })

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [containerRef])

  return (
    <div ref={layerRef} className="hero-glass" aria-hidden="true">
      <div className="hero-glass__ambient" />
      <div className="hero-glass__orb hero-glass__orb--top" />
      <div className="hero-glass__orb hero-glass__orb--bottom" />
    </div>
  )
}

export default LiquidGlassOrbs
