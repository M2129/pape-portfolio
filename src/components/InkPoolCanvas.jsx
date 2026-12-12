import { useEffect, useRef } from 'react'

// Toile fluide interactive inspirée de l'effet "ink pool" :
// le mouvement du curseur remue l'encre et le clic dépose une nouvelle onde.
function InkPoolCanvas({ containerRef, variant = 'hero' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const container = containerRef?.current
    const canvas = canvasRef.current
    if (!container || !canvas) return undefined

    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = mqReduced.matches
    let darkTheme = document.documentElement.dataset.theme === 'dark'

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0

    const blobs = Array.from({ length: variant === 'hero' ? 7 : 5 }, (_, i) => ({
      x: 0.15 + ((i * 0.19) % 0.72),
      y: 0.2 + ((i * 0.23) % 0.62),
      vx: (Math.random() - 0.5) * 0.00045,
      vy: (Math.random() - 0.5) * 0.00045,
      r: 0.14 + (i % 3) * 0.06,
      tone: i % 2 === 0 ? 'ink' : 'champagne',
    }))

    const ripples = []
    let pointerX = -1
    let pointerY = -1
    let lastPx = -1
    let lastPy = -1

    const resize = () => {
      const rect = container.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const addRipple = (nx, ny, strength = 1) => {
      if (reduced) return
      ripples.push({
        x: nx * width,
        y: ny * height,
        radius: 6,
        maxRadius: Math.min(width, height) * (0.22 + strength * 0.16),
        alpha: 0.22 * strength,
        lineWidth: 1.5 * strength,
      })
      if (ripples.length > 18) ripples.shift()
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      // Dessin des masses fluides d'encre et de champagne
      for (const blob of blobs) {
        if (!reduced) {
          if (pointerX >= 0) {
            const dx = blob.x - pointerX
            const dy = blob.y - pointerY
            const dist = Math.hypot(dx, dy)
            if (dist < 0.35 && dist > 0.001) {
              const force = (1 - dist / 0.35) * 0.0009
              blob.vx += (dx / dist) * force
              blob.vy += (dy / dist) * force
            }
          }

          blob.vx *= 0.985
          blob.vy *= 0.985
          blob.x += blob.vx
          blob.y += blob.vy

          if (blob.x < 0.06 || blob.x > 0.94) blob.vx *= -1
          if (blob.y < 0.08 || blob.y > 0.92) blob.vy *= -1
          blob.x = Math.max(0.05, Math.min(0.95, blob.x))
          blob.y = Math.max(0.06, Math.min(0.94, blob.y))
        }

        const cx = blob.x * width
        const cy = blob.y * height
        const radius = Math.min(width, height) * blob.r
        const grad = ctx.createRadialGradient(cx, cy, radius * 0.06, cx, cy, radius)

        if (blob.tone === 'ink') {
          grad.addColorStop(0, darkTheme ? 'rgba(139, 226, 205, 0.14)' : 'rgba(16, 32, 29, 0.11)')
          grad.addColorStop(0.55, darkTheme ? 'rgba(139, 226, 205, 0.05)' : 'rgba(16, 32, 29, 0.045)')
          grad.addColorStop(1, darkTheme ? 'rgba(139, 226, 205, 0)' : 'rgba(16, 32, 29, 0)')
        } else {
          grad.addColorStop(0, darkTheme ? 'rgba(80, 146, 132, 0.3)' : 'rgba(107, 159, 145, 0.28)')
          grad.addColorStop(0.55, darkTheme ? 'rgba(80, 146, 132, 0.1)' : 'rgba(107, 159, 145, 0.1)')
          grad.addColorStop(1, darkTheme ? 'rgba(80, 146, 132, 0)' : 'rgba(107, 159, 145, 0)')
        }

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fill()
      }

      // Ondes concentriques au mouvement & clic
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const rp = ripples[i]
        rp.radius += (rp.maxRadius - rp.radius) * 0.06 + 1.4
        rp.alpha *= 0.955

        if (rp.alpha < 0.008 || rp.radius >= rp.maxRadius) {
          ripples.splice(i, 1)
          continue
        }

        ctx.strokeStyle = darkTheme
          ? `rgba(139, 226, 205, ${rp.alpha.toFixed(3)})`
          : `rgba(16, 32, 29, ${rp.alpha.toFixed(3)})`
        ctx.lineWidth = rp.lineWidth
        ctx.beginPath()
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2)
        ctx.stroke()
      }

      if (!reduced) {
        rafId = requestAnimationFrame(draw)
      }
    }

    const onPointerMove = (event) => {
      if (reduced) return
      const rect = container.getBoundingClientRect()
      const nx = (event.clientX - rect.left) / Math.max(1, rect.width)
      const ny = (event.clientY - rect.top) / Math.max(1, rect.height)
      pointerX = nx
      pointerY = ny

      if (lastPx >= 0 && Math.hypot(nx - lastPx, ny - lastPy) > 0.05) {
        addRipple(nx, ny, 0.45)
        lastPx = nx
        lastPy = ny
      } else if (lastPx < 0) {
        lastPx = nx
        lastPy = ny
      }
    }

    const onPointerDown = (event) => {
      if (reduced) return
      const rect = container.getBoundingClientRect()
      const nx = (event.clientX - rect.left) / Math.max(1, rect.width)
      const ny = (event.clientY - rect.top) / Math.max(1, rect.height)
      addRipple(nx, ny, 1.15)
    }

    const onPointerLeave = () => {
      pointerX = -1
      pointerY = -1
      lastPx = -1
      lastPy = -1
    }

    const onReducedChange = (event) => {
      reduced = event.matches
      if (reduced && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
        draw()
      } else if (!reduced && !rafId) {
        rafId = requestAnimationFrame(draw)
      }
    }

    const themeObserver = new MutationObserver(() => {
      darkTheme = document.documentElement.dataset.theme === 'dark'
      if (reduced) draw()
    })

    resize()
    draw()

    window.addEventListener('resize', resize, { passive: true })
    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerdown', onPointerDown, { passive: true })
    container.addEventListener('pointerleave', onPointerLeave, { passive: true })
    mqReduced.addEventListener('change', onReducedChange)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointerleave', onPointerLeave)
      mqReduced.removeEventListener('change', onReducedChange)
      themeObserver.disconnect()
    }
  }, [containerRef, variant])

  return <canvas ref={canvasRef} className="ink-pool-canvas" aria-hidden="true" />
}

export default InkPoolCanvas
