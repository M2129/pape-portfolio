import '../styles/skills.css'

const statusLabels = {
  learning: 'En apprentissage',
}

// `status` est optionnel : seule une valeur connue affiche une pastille.
// `relatedProjects` liste les projets publiés qui utilisent cette technologie.
function SkillCard({ name, icon, status, relatedProjects = [] }) {
  return (
    <li className="skill-card">
      <div className="skill-card__top">
        {icon && (
          <img className="skill-card__icon" src={icon} alt="" loading="lazy" />
        )}
        <span className="skill-card__name">{name}</span>
      </div>

      <div className="skill-card__meta">
        {statusLabels[status] && (
          <span className="skill-card__badge">{statusLabels[status]}</span>
        )}
        {relatedProjects.length > 0 && (
          <span
            className="skill-card__projects"
            title={`Utilisé dans : ${relatedProjects.join(', ')}`}
          >
            {relatedProjects.length} {relatedProjects.length > 1 ? 'projets' : 'projet'}
          </span>
        )}
      </div>
    </li>
  )
}

export default SkillCard
