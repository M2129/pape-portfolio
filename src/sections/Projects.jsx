import { CircleAlert, LoaderCircle } from 'lucide-react'
import ProjectCard from '../components/ProjectCard'
import Reveal from '../components/Reveal'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProjects } from '../services/publicPortfolio'
import '../styles/projects.css'

function Projects() {
  const { items: projects, loading, error, retry } = usePublicSectionData(
    fetchPublicProjects,
    [],
  )

  return (
    <section
      id="projets"
      className="section section--light projects"
      aria-labelledby="projects-title"
    >
      <div className="container">
        <Reveal className="projects__header">
          <div className="projects__heading-group">
            <p className="eyebrow">02 · Projets</p>
            <h2 id="projects-title" className="projects__title">
              Ce que j&apos;ai{' '}
              <span className="editorial-serif projects__serif">construit.</span>
            </h2>
            <p className="projects__intro">
              Une sélection de projets réalisés pour mettre en pratique mes compétences. D&apos;autres viendront s&apos;y ajouter.
            </p>
          </div>
          {!loading && !error && projects.length > 0 && (
            <p className="projects__count" aria-label={`${projects.length} projets publiés`}>
              {String(projects.length).padStart(2, '0')} projets
            </p>
          )}
        </Reveal>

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
          <div className="projects__showcase">
            {projects.map((project, index) => (
              <ProjectCard
                key={project.id ?? project.name}
                project={project}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Projects
