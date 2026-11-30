import { ArrowUpRight } from 'lucide-react'
import '../styles/skills.css'

const statusLabels = {
  learning: 'En apprentissage',
}

function SkillCard({ index, name, icon, status, relatedProjects = [] }) {
  return (
    <li className="skill-row">
      <div className="skill-row__main">
        <span className="skill-row__index" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
        {icon && (
          <img className="skill-row__icon" src={icon} alt="" loading="lazy" />
        )}
        <span className="skill-row__name">{name}</span>
      </div>

      <div className="skill-row__meta">
        {statusLabels[status] && (
          <span className="skill-row__badge">{statusLabels[status]}</span>
        )}
        {relatedProjects.length > 0 && (
          <a
            href="#projets"
            className="skill-row__projects"
            title={`Utilisé dans : ${relatedProjects.join(', ')}`}
          >
            <span>
              {relatedProjects.length}{' '}
              {relatedProjects.length > 1 ? 'projets' : 'projet'}
            </span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  )
}

export default SkillCard
