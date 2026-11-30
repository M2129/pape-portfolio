import { useState } from 'react'
import { ArrowUpRight, ChevronDown, Code, ExternalLink } from 'lucide-react'
import Button from './Button'
import '../styles/projects.css'

// Compositions graphiques abstraites originales (utilisées tant qu'aucune image CMS n'est enregistrée).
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
            <circle cx="235" cy="125" r="88" stroke="currentColor" strokeOpacity="0.16" />
            <circle cx="235" cy="125" r="56" stroke="var(--text-accent)" strokeOpacity="0.6" />
            <line x1="60" y1="125" x2="340" y2="125" stroke="currentColor" strokeOpacity="0.14" />
            <line x1="235" y1="20" x2="235" y2="230" stroke="currentColor" strokeOpacity="0.14" />
            <circle cx="235" cy="125" r="5" fill="var(--text-accent)" />
          </>
        )}
        {variant === 1 && (
          <>
            <rect x="75" y="45" width="90" height="160" stroke="currentColor" strokeOpacity="0.14" />
            <rect x="155" y="75" width="90" height="130" stroke="var(--text-accent)" strokeOpacity="0.54" />
            <rect x="235" y="105" width="90" height="100" stroke="currentColor" strokeOpacity="0.22" />
            <line x1="50" y1="205" x2="350" y2="205" stroke="currentColor" strokeOpacity="0.2" />
          </>
        )}
        {variant === 2 && (
          <>
            <line x1="40" y1="210" x2="360" y2="40" stroke="currentColor" strokeOpacity="0.16" />
            <line x1="40" y1="160" x2="310" y2="20" stroke="var(--color-accent-soft)" strokeOpacity="0.58" />
            <line x1="90" y1="230" x2="360" y2="90" stroke="currentColor" strokeOpacity="0.14" />
            <rect x="186" y="111" width="28" height="28" stroke="var(--text-accent)" strokeOpacity="0.72" />
          </>
        )}
        {variant === 3 && (
          <>
            <path d="M55 190 A145 145 0 0 1 345 190" stroke="currentColor" strokeOpacity="0.18" />
            <path d="M95 190 A105 105 0 0 1 305 190" stroke="var(--text-accent)" strokeOpacity="0.58" />
            <path d="M135 190 A65 65 0 0 1 265 190" stroke="currentColor" strokeOpacity="0.22" />
            <line x1="55" y1="190" x2="345" y2="190" stroke="currentColor" strokeOpacity="0.18" />
          </>
        )}
      </svg>

      <span className="project-card__number">{number}</span>
      <span className="project-card__placeholder">
        {name} · Visuel à venir
      </span>
    </div>
  )
}

function ProjectCard({ project, index }) {
  const { name, description, technologies, status, image, demoUrl, repoUrl } = project
  const [imageError, setImageError] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const number = String(index + 1).padStart(2, '0')
  const showImage = Boolean(image) && !imageError
  const isFeatured = index === 0

  return (
    <article className={`project-card ${isFeatured ? 'project-card--featured' : ''}`}>
      <div className={`project-card__cover ${showImage ? '' : 'is-placeholder'}`}>
        {showImage ? (
          <>
            <img
              src={image}
              alt={`Capture d'écran du projet ${name}`}
              loading="lazy"
              onError={() => setImageError(true)}
            />
            <span className="project-card__cover-index" aria-hidden="true">
              {number}
            </span>
          </>
        ) : (
          <ProjectArtwork index={index} number={number} name={name} />
        )}
      </div>

      <div className="project-card__body">
        <div className="project-card__meta-row">
          <span className="project-card__index">PROJET {number}</span>
          {status && <span className="project-card__status">{status}</span>}
        </div>

        <h3 className="project-card__title">{name}</h3>
        <p className="project-card__description">{description}</p>

        <ul className="project-card__tags" aria-label={`Technologies de ${name}`}>
          {technologies.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>

        <div className="project-card__footer">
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

          <button
            type="button"
            className={`project-card__details-btn ${showDetails ? 'is-open' : ''}`}
            onClick={() => setShowDetails((open) => !open)}
            aria-expanded={showDetails}
          >
            <span>{showDetails ? 'Masquer fiche' : 'Fiche projet'}</span>
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        </div>

        {showDetails && (
          <div className="project-card__drawer">
            <dl className="project-card__specs">
              <div>
                <dt>État actuel</dt>
                <dd>{status || 'Non précisé'}</dd>
              </div>
              <div>
                <dt>Stack</dt>
                <dd>
                  {technologies.length > 0
                    ? technologies.join(' · ')
                    : 'Non renseignée'}
                </dd>
              </div>
              <div>
                <dt>Accès</dt>
                <dd>
                  {demoUrl || repoUrl ? (
                    <span className="project-card__spec-links">
                      {demoUrl && (
                        <a href={demoUrl} target="_blank" rel="noopener noreferrer">
                          Démo <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      )}
                      {repoUrl && (
                        <a href={repoUrl} target="_blank" rel="noopener noreferrer">
                          Dépôt <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      )}
                    </span>
                  ) : (
                    'Liens publics non encore publiés'
                  )}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </article>
  )
}

export default ProjectCard
