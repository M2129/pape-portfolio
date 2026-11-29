import { useState } from 'react'
import { Code, ExternalLink, Image } from 'lucide-react'
import Button from './Button'
import '../styles/projects.css'

function ProjectCard({ project, index }) {
  const { name, description, technologies, status, image, demoUrl, repoUrl } = project
  const [imageError, setImageError] = useState(false)
  const number = String(index + 1).padStart(2, '0')
  const showImage = Boolean(image) && !imageError

  return (
    <article className="project-card">
      <div className={`project-card__cover ${showImage ? '' : 'is-placeholder'}`}>
        {showImage ? (
          <img
            src={image}
            alt={`Capture d'écran du projet ${name}`}
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <>
            <span className="project-card__number" aria-hidden="true">{number}</span>
            <span className="project-card__placeholder">
              <Image size={16} aria-hidden="true" />
              Aperçu à venir
            </span>
          </>
        )}
      </div>

      <div className="project-card__body">
        <div className="project-card__head">
          <h3 className="project-card__title">{name}</h3>
          {status && <span className="project-card__status">{status}</span>}
        </div>
        <p className="project-card__description">{description}</p>

        <ul className="project-card__tags" aria-label={`Technologies de ${name}`}>
          {technologies.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>

        {(demoUrl || repoUrl) && (
          <div className="project-card__actions">
            {demoUrl && (
              <Button href={demoUrl} icon={ExternalLink} aria-label={`Voir le projet ${name}`}>
                Voir le projet
              </Button>
            )}
            {repoUrl && (
              <Button href={repoUrl} variant="outline" icon={Code} aria-label={`Code source de ${name}`}>
                Code source
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export default ProjectCard
