import { useEffect, useRef, useState } from 'react'
import ProjectCard from './ProjectCard'
import { projectAnchor } from '../utils/portfolioLinks'

function ProjectScene({ projects }) {
  const sceneRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const scene = sceneRef.current
    const anchors = [...scene.querySelectorAll('.project-scene__anchor')]
    const choices = [...scene.querySelectorAll('.project-scene__choice')]
    const media = window.matchMedia('(min-width: 901px) and (min-height: 761px) and (prefers-reduced-motion: no-preference)')
    let frame = 0
    const update = () => {
      frame = 0
      const positions = anchors.map(anchor => anchor.getBoundingClientRect().top)
      const target = Math.min(window.innerHeight * 0.32, 260)
      let nextIndex = 0
      positions.forEach((top, index) => {
        if (top <= target) nextIndex = index
      })
      const nextTop = positions[nextIndex + 1]
      const fraction = nextTop === undefined ? 0 : Math.max(0, Math.min(1, (target - positions[nextIndex]) / Math.max(1, nextTop - positions[nextIndex])))
      const progress = nextIndex + fraction
      choices.forEach((choice, index) => {
        const depth = media.matches ? Math.min(3, Math.abs(index - progress)) : 0
        choice.style.setProperty('--project-depth', depth.toFixed(3))
      })
      setActiveIndex(Math.min(projects.length - 1, Math.round(progress)))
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
  }, [projects])

  const currentIndex = Math.min(activeIndex, projects.length - 1)

  return (
    <div className="project-scene" ref={sceneRef}>
      <nav className="project-scene__nav" aria-label="Choisir une réalisation">
        <p className="eyebrow">Les réalisations</p>
        <p className="project-scene__chapter">Du code.<br /><span className="editorial-serif">Du concret.</span></p>
        <p className="project-scene__hint">Défile ou choisis un projet</p>
        <ol className="project-scene__choices">
          {projects.map((project, index) => (
            <li key={projectAnchor(project)} className="project-scene__choice">
              <a href={`#${projectAnchor(project)}`} aria-current={index === currentIndex ? 'location' : undefined}>
                <span className="project-scene__number">{String(index + 1).padStart(2, '0')}</span>
                <span className="project-scene__name">{project.name}</span>
                <span className="project-scene__open" aria-hidden="true">Explorer ↗</span>
              </a>
            </li>
          ))}
        </ol>
        <div className="project-scene__progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${(currentIndex + 1) / projects.length})` }} />
        </div>
        <p className="project-scene__counter" aria-hidden="true">{String(currentIndex + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</p>
      </nav>
      <div className="projects__showcase projects__showcase--stack">
        {projects.map((project, index) => (
          <ProjectCard key={projectAnchor(project)} project={project} index={index} />
        ))}
      </div>
    </div>
  )
}

export default ProjectScene
