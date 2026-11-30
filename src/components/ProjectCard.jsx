import { useState } from 'react'
import { Code, ExternalLink } from 'lucide-react'
import Button from './Button'
import Reveal from './Reveal'
import '../styles/projects.css'

// Compositions graphiques abstraites sobres (utilisées tant qu'aucune image CMS n'est enregistrée).
function ProjectArtwork({ index, number, name }) {
  const variant = index % 4

  return (
    <div className={`project-artwork project-artwork--v${variant}`} aria-hidden="true">
      <svg
        className="project-artwork__svg"
        viewBox="0 0 400 250"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {variant === 0 && (
          <>
            <circle cx="240" cy="125" r="88" stroke="currentColor" strokeOpacity="0.14" />
            <circle cx="240" cy="125" r="54" stroke="var(--color-accent)" strokeOpacity="0.75" />
            <line x1="60" y1="125" x2="340" y2="125" stroke="currentColor" strokeOpacity="0.12" />
            <circle cx="240" cy="125" r="5" fill="var(--color-accent)" />
          </>
        )}
        {variant === 1 && (
          <>
            <rect x="75" y="45" width="90" height="160" stroke="currentColor" strokeOpacity="0.14" />
            <rect x="155" y="75" width="90" height="130" stroke="var(--color-accent)" strokeOpacity="0.7" />
            <rect x="235" y="105" width="90" height="100" stroke="currentColor" strokeOpacity="0.18" />
          </>
        )}
        {variant === 2 && (
          <>
            <line x1="40" y1="210" x2="360" y2="40" stroke="currentColor" strokeOpacity="0.14" />
            <line x1="40" y1="160" x2="310" y2="20" stroke="var(--color-accent)" strokeOpacity="0.72" />
            <rect x="186" y="111" width="28" height="28" stroke="var(--color-accent)" strokeOpacity="0.85" />
          </>
        )}
        {variant === 3 && (
          <>
            <path d="M55 190 A145 145 0 0 1 345 190" stroke="currentColor" strokeOpacity="0.16" />
            <path d="M95 190 A105 105 0 0 1 305 190" stroke="var(--color-accent)" strokeOpacity="0.75" />
            <line x1="55" y1="190" x2="345" y2="190" stroke="currentColor" strokeOpacity="0.16" />
          </>
        )}
      </svg>

      <span className="project-artwork__number">{number}</span>
      <span className="project-artwork__label">{name}</span>
    </div>
  )
}

function ProjectCard({ project, index }) {
  const { name, description, technologies = [], status, image, demoUrl, repoUrl } = project
  const [imageError, setImageError] = useState(false)
  const number = String(index + 1).padStart(2, '0')
  const showImage = Boolean(image) && !imageError
  const isReverse = index % 2 === 1

  return (
    <Reveal
      as="article"
      variant="fade-up"
      delay={Math.min(index * 70, 210)}
      className={`project-row ${isReverse ? 'project-row--reverse' : ''}`}
    >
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
              <Button href={demoUrl} icon={ExternalLink} aria-label={`Voir le projet ${name}`}>
                Voir le projet
              </Button>
            )}
            {repoUrl && (
              <Button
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
    </Reveal>
  )
}

export default ProjectCard
