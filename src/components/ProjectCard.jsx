import { useState } from 'react'
import { Code, ExternalLink } from 'lucide-react'
import Button from './Button'
import ProjectArtwork from './ProjectArtwork'
import Reveal from './Reveal'
import { projectAnchor } from '../utils/portfolioLinks'
import '../styles/projects.css'

function ProjectCard({ project, index }) {
  const {
    name,
    description,
    technologies = [],
    status,
    image,
    demoUrl,
    repoUrl,
  } = project
  const [imageError, setImageError] = useState(false)
  const number = String(index + 1).padStart(2, '0')
  const showImage = Boolean(image) && !imageError
  const isReverse = index % 2 === 1
  const rowClassName = `project-row ${isReverse ? 'project-row--reverse' : ''}`
  const stackStyle = {
    '--project-stack-top': `${Math.min(index * 0.45, 2).toFixed(2)}rem`,
    '--project-stack-index': index + 10,
  }

  const content = (
    <>
      <div className="project-row__media">
        <div className={`project-row__frame ${showImage ? '' : 'is-placeholder'}`}>
          {showImage ? (
            <img
              src={image}
              alt={`Aperçu du projet ${name}`}
              loading="lazy"
              onError={() => setImageError(true)}
            />
          ) : (
            <ProjectArtwork index={index} number={number} name={name} />
          )}
        </div>
      </div>

      <div className="project-row__content">
        <div className="project-row__meta">
          <span className="project-row__index">{number}</span>
          {status && <span className="project-row__status">{status}</span>}
        </div>

        <h3 className="project-row__title">{name}</h3>

        {description && <p className="project-row__description">{description}</p>}

        {technologies.length > 0 && (
          <ul className="project-row__techs" aria-label={`Technologies de ${name}`}>
            {technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        )}

        {(demoUrl || repoUrl) && (
          <div className="project-row__actions">
            {demoUrl && (
              <Button animated href={demoUrl} icon={ExternalLink} aria-label={`Voir le projet ${name}`}>
                Voir le projet
              </Button>
            )}
            {repoUrl && (
              <Button
                animated
                href={repoUrl}
                variant="outline"
                icon={Code}
                aria-label={`Code source de ${name}`}
              >
                Code source
              </Button>
            )}
          </div>
        )}
      </div>
    </>
  )

  return (
    <>
    <div id={projectAnchor(project)} className="project-scene__anchor" aria-hidden="true" />
    <article className="project-stack__item" style={stackStyle} aria-label={name}>
      <span className="project-folder__tab" aria-hidden="true">Dossier {number} · {name}</span>
      <Reveal
        as="div"
        variant="fade-up"
        delay={Math.min(index * 70, 210)}
        className={rowClassName}
      >
        {content}
      </Reveal>
    </article>
    </>
  )
}

export default ProjectCard
