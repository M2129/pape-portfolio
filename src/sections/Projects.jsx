import { useMemo, useState } from 'react'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import ProjectCard from '../components/ProjectCard'
import Reveal from '../components/Reveal'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProjects } from '../services/publicPortfolio'
import '../styles/projects.css'

function projectKey(project, index) {
  return String(project.id ?? project.name ?? index)
}

function Projects() {
  const { items: projects, loading, error, retry } = usePublicSectionData(
    fetchPublicProjects,
    [],
  )
  const [selectedTech, setSelectedTech] = useState('all')

  const filterTags = useMemo(() => {
    const counts = new Map()
    for (const project of projects) {
      for (const tech of project.technologies ?? []) {
        counts.set(tech, (counts.get(tech) ?? 0) + 1)
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
  }, [projects])

  const visibleProjects = useMemo(() => {
    if (selectedTech === 'all') return projects
    return projects.filter((project) => (project.technologies ?? []).includes(selectedTech))
  }, [projects, selectedTech])

  return (
    <section
      id="projets"
      className="section section--light projects"
      aria-labelledby="projects-title"
    >
      <div className="container">
        <Reveal className="projects__header">
          <div className="projects__heading-group">
            <p className="eyebrow">01 · Projets</p>
            <h2 id="projects-title" className="projects__title">
              Travail <span className="editorial-serif projects__serif">sélectionné.</span>
            </h2>
            <p className="projects__intro">
              Une sélection de projets à découvrir au fil du défilement. Chaque carte rassemble le contexte, les choix techniques et les liens utiles.
            </p>
          </div>

          {!loading && !error && projects.length > 0 && (
            <p className="projects__count" aria-label={`${visibleProjects.length} projets affichés`}>
              {String(visibleProjects.length).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </p>
          )}
        </Reveal>

        {!loading && !error && filterTags.length > 0 && (
          <div className="projects__filters" role="group" aria-label="Filtrer les projets">
            <button
              type="button"
              aria-pressed={selectedTech === 'all'}
              className={`projects__filter ${selectedTech === 'all' ? 'is-active' : ''}`}
              onClick={() => setSelectedTech('all')}
            >
              <span>Tous</span>
              <span className="projects__filter-count">{projects.length}</span>
            </button>
            {filterTags.map(([tech, count]) => (
              <button
                key={tech}
                type="button"
                aria-pressed={selectedTech === tech}
                className={`projects__filter ${selectedTech === tech ? 'is-active' : ''}`}
                onClick={() => setSelectedTech(tech)}
              >
                <span>{tech}</span>
                <span className="projects__filter-count">{count}</span>
              </button>
            ))}
          </div>
        )}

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
        ) : visibleProjects.length === 0 ? (
          <div className="section-status">
            <span>Aucun projet publié pour le moment.</span>
          </div>
        ) : (
          <div className="projects__catalogue">
            <div className="projects__catalogue-header">
              <p className="eyebrow">Scroll stack</p>
              <p>Les cartes s&apos;empilent au défilement</p>
            </div>
            <div className="projects__showcase projects__showcase--stack">
              {visibleProjects.map((project, index) => (
                <ProjectCard
                  key={projectKey(project, index)}
                  project={project}
                  index={index}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default Projects
