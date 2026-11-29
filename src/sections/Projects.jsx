import { CircleAlert, LoaderCircle } from 'lucide-react'
import ProjectCard from '../components/ProjectCard'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProjects } from '../services/publicPortfolio'
import '../styles/projects.css'

function Projects() {
  const { items: projects, loading, error, retry } = usePublicSectionData(
    fetchPublicProjects,
    [],
  )

  return (
    <section id="projets" className="section section--light projects" aria-labelledby="projects-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="projects-title"
            eyebrow="Projets"
            title="Ce que j'ai construit"
            intro="Une sélection de projets réalisés pour mettre en pratique mes compétences. D'autres viendront s'y ajouter."
          />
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
          <ul className="projects__grid">
            {projects.map((project, index) => (
              <Reveal as="li" key={project.id} delay={(index % 2) * 100}>
                <ProjectCard project={project} index={index} />
              </Reveal>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default Projects
