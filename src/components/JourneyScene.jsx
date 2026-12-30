import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, GraduationCap, Wrench } from 'lucide-react'

function JourneyScene({ groups }) {
  const entries = groups.flatMap(group => group.items.map((item, index) => ({
    ...item,
    key: `${group.id}-${item.id ?? index}`,
    category: group.title,
    kind: group.id,
    code: `${group.id === 'formation' ? 'F' : 'E'}·${String(index + 1).padStart(2, '0')}`,
  })))
  const sceneRef = useRef(null)
  const panelId = useId()
  const [active, setActive] = useState(0)
  const currentIndex = Math.min(active, entries.length - 1)
  const current = entries[currentIndex]
  const count = entries.length

  useEffect(() => {
    const scene = sceneRef.current
    const media = window.matchMedia('(min-width: 901px) and (min-height: 761px) and (prefers-reduced-motion: no-preference)')
    let frame = 0
    const update = () => {
      frame = 0
      if (!media.matches || !count) return
      const bounds = scene.getBoundingClientRect()
      const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(bounds.height - innerHeight, 1)))
      setActive(Math.min(count - 1, Math.floor(progress * count)))
      scene.style.setProperty('--journey-progress', progress.toFixed(4))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    media.addEventListener('change', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', schedule)
    }
  }, [count])

  if (!current) return null

  const select = (index) => {
    const next = Math.max(0, Math.min(count - 1, index))
    setActive(next)
    if (window.matchMedia('(min-width: 901px) and (min-height: 761px) and (prefers-reduced-motion: no-preference)').matches) {
      const scene = sceneRef.current
      const top = scene.getBoundingClientRect().top + scrollY
      const distance = Math.max(0, scene.offsetHeight - innerHeight)
      window.scrollTo({ top: top + distance * ((next + 0.2) / count), behavior: 'instant' })
    }
  }
  const Icon = current.kind === 'formation' ? GraduationCap : Wrench

  return (
    <div className="journey-scene" ref={sceneRef} style={{ '--journey-count': count }}>
      <div className="journey-scene__stage">
        <nav className="journey-scene__nav" aria-label="Explorer le parcours">
          <p className="journey-scene__caption">Les étapes de mon parcours</p>
          <ol>
            {entries.map((entry, index) => <li key={entry.key}>
              <button type="button" className="journey-node" aria-pressed={currentIndex === index} aria-controls={panelId} onClick={() => select(index)}>
                <span className="journey-node__dot" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span><small>{entry.category}</small><strong>{entry.title}</strong></span>
              </button>
            </li>)}
          </ol>
        </nav>
        <div className="journey-scene__connector" aria-hidden="true"><span /><i><Icon size={30} /></i><span /></div>
        <div className="journey-scene__panel" id={panelId} role="region" aria-label="Étape sélectionnée du parcours">
          <article className="journey-detail" key={current.key}>
            <div className="journey-detail__top"><span>{current.code} · {current.category}</span><Icon size={24} aria-hidden="true" /></div>
            <div>
              <h3>{current.title}</h3>
              {current.organization && <p className="journey-detail__organization">{current.organization}</p>}
              {current.location && <p className="journey-detail__location">{current.location}</p>}
              {current.duration && <p className="journey-detail__duration">{current.duration}</p>}
              {current.description && <p className="journey-detail__description">{current.description}</p>}
            </div>
            <p className="journey-detail__category">{current.category} <span aria-hidden="true">↗</span></p>
          </article>
          <div className="journey-scene__controls">
            <button type="button" onClick={() => select(currentIndex - 1)} disabled={currentIndex === 0} aria-label="Étape précédente"><ArrowLeft size={18} aria-hidden="true" /></button>
            <span aria-live="polite">{String(currentIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
            <button type="button" onClick={() => select(currentIndex + 1)} disabled={currentIndex === count - 1} aria-label="Étape suivante"><ArrowRight size={18} aria-hidden="true" /></button>
          </div>
        </div>
        <div className="journey-scene__progress" aria-hidden="true"><span /></div>
      </div>
    </div>
  )
}

export default JourneyScene
