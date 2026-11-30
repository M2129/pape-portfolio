import { ArrowUpRight } from 'lucide-react'
import '../styles/skills.css'

const statusLabels = {
  learning: 'En apprentissage',
}

// `status` est optionnel : seule une valeur connue affiche une pastille.
// `relatedProjects` liste les projets publiés qui utilisent cette technologie.
function SkillCard({ index, name, icon, status, relatedProjects = [] }) {
  const delayMs = Math.min(index - 1, 8) * 35
  return (
    <li className="skill-card" style={{ '--skill-delay': `${delayMs}ms` }}>
      <div className="skill-card__header">
        <span className="skill-card__index" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
        {icon && (
          <span className="skill-card__icon-wrap">
            <img className="skill-card__icon" src={icon} alt="" loading="lazy" />
          </span>
        )}
      </div>

      <div className="skill-card__body">
        <span className="skill-card__name">{name}</span>
      </div>

      {(statusLabels[status] || relatedProjects.length > 0) && (
        <div className="skill-card__meta">
          {statusLabels[status] && (
            <span className="skill-card__badge">{statusLabels[status]}</span>
          )}
          {relatedProjects.length > 0 && (
            <a
              href="#projets"
              className="skill-card__projects"
              title={`Utilisé dans : ${relatedProjects.join(', ')}`}
            >
              <span>
                {relatedProjects.length} {relatedProjects.length > 1 ? 'projets' : 'projet'}
              </span>
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </li>
  )
}

export default SkillCard
