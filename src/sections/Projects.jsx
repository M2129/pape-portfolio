import { useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  LayoutGrid,
  LoaderCircle,
  StretchHorizontal,
} from 'lucide-react'
import ProjectCard from '../components/ProjectCard'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProjects } from '../services/publicPortfolio'
import '../styles/projects.css'

function getCardDepthClass(index, activeIndex) {
  const diff = index - activeIndex
  if (diff === 0) return 'is-active'
  if (diff === -1) return 'is-prev'
  if (diff === 1) return 'is-next'
  if (diff <= -2) return 'is-far-prev'
  return 'is-far-next'
}

function Projects() {
  const { items: projects, loading, error, retry } = usePublicSectionData(
    fetchPublicProjects,
    [],
  )
  const [viewMode, setViewMode] = useState('carousel')
  const [activeIndex, setActiveIndex] = useState(0)
  const trackRef = useRef(null)

  const safeActiveIndex =
    projects.length > 0 ? Math.min(activeIndex, projects.length - 1) : 0

  const scrollToCard = (targetIndex) => {
    const track = trackRef.current
    if (!track || projects.length === 0) return
    const clamped = Math.max(0, Math.min(targetIndex, projects.length - 1))
    const card = track.children[clamped]
    if (!card) return
    card.scrollIntoView({
      behavior: 'smooth',
      inline: 'start',
      block: 'nearest',
    })
    setActiveIndex(clamped)
  }

  const handleTrackScroll = () => {
    const track = trackRef.current
    if (!track || projects.length === 0) return
    const children = Array.from(track.children)
    const trackLeft = track.getBoundingClientRect().left
    let closestIdx = 0
    let closestDist = Infinity
    children.forEach((child, idx) => {
      const dist = Math.abs(child.getBoundingClientRect().left - trackLeft)
      if (dist < closestDist) {
        closestDist = dist
        closestIdx = idx
      }
    })
    setActiveIndex(closestIdx)
  }

  const handleTrackKeyDown = (event) => {
    if (viewMode !== 'carousel' || projects.length <= 1) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      scrollToCard(safeActiveIndex + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      scrollToCard(safeActiveIndex - 1)
    }
  }

  const progressPct =
    projects.length > 1 ? Math.round(((safeActiveIndex + 1) / projects.length) * 100) : 100

  return (
    <section
      id="projets"
      className="section section--light section-stack projects"
      style={{ '--stack-z': 4 }}
      aria-labelledby="projects-title"
    >
      <div className="container">
        <div className="projects__header">
          <Reveal>
            <SectionHeading
              id="projects-title"
              eyebrow="04 · Projets"
              title={
                <>
                  Ce que j&apos;ai <span className="projects__title-accent">construit.</span>
                </>
              }
              intro="Une sélection de projets réalisés pour mettre en pratique mes compétences. D'autres viendront s'y ajouter."
            />
          </Reveal>

          {!loading && !error && projects.length > 0 && (
            <div className="projects__controls" aria-label="Contrôles de la galerie">
              <div className="projects__view-toggle" role="group" aria-label="Mode d'affichage">
                <button
                  type="button"
                  className={`projects__view-btn ${viewMode === 'carousel' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('carousel')}
                  aria-pressed={viewMode === 'carousel'}
                >
                  <StretchHorizontal size={15} aria-hidden="true" />
                  <span>Galerie</span>
                </button>
                <button
                  type="button"
                  className={`projects__view-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  aria-pressed={viewMode === 'grid'}
                >
                  <LayoutGrid size={15} aria-hidden="true" />
                  <span>Grille</span>
                </button>
              </div>

              {viewMode === 'carousel' && projects.length > 1 && (
                <div className="projects__arrows">
                  <button
                    type="button"
                    className="projects__arrow"
                    onClick={() => scrollToCard(safeActiveIndex - 1)}
                    disabled={safeActiveIndex === 0}
                    aria-label="Projet précédent"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <span className="projects__counter" aria-live="polite">
                    {String(safeActiveIndex + 1).padStart(2, '0')} /{' '}
                    {String(projects.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    className="projects__arrow"
                    onClick={() => scrollToCard(safeActiveIndex + 1)}
                    disabled={safeActiveIndex >= projects.length - 1}
                    aria-label="Projet suivant"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div className="section-status" role="status" aria-live="polite">
            <LoaderCircle className="section-status__spin" size={18} aria-hidden="true" />
            <span>Chargement des projets…</span>
          </div>
        ) : error ? (
          <div className="section-status section-status--error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
            <button type="button" className="section-status__retry" onClick={retry}>
              Réessayer
            </button>
          </div>
        ) : projects.length === 0 ? (
          <div className="section-status">
            <span>Aucun projet publié pour le moment.</span>
          </div>
        ) : (
          <>
            <ul
              ref={trackRef}
              tabIndex={viewMode === 'carousel' ? 0 : undefined}
              aria-label={viewMode === 'carousel' ? 'Galerie de projets (navigation avec flèches gauche et droite)' : undefined}
              onKeyDown={handleTrackKeyDown}
              onScroll={viewMode === 'carousel' ? handleTrackScroll : undefined}
              className={viewMode === 'carousel' ? 'projects__track' : 'projects__grid'}
            >
              {projects.map((project, index) => (
                <li
                  key={project.id}
                  className={`projects__item ${
                    viewMode === 'carousel' ? getCardDepthClass(index, safeActiveIndex) : ''
                  }`}
                >
                  <ProjectCard project={project} index={index} />
                </li>
              ))}
            </ul>

            {viewMode === 'carousel' && projects.length > 1 && (
              <div className="projects__progress-wrap" aria-hidden="true">
                <div className="projects__progress-track">
                  <div
                    className="projects__progress-bar"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="projects__progress-hint">
                  Glisser ou utiliser les flèches · {projects.length} projets
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default Projects
