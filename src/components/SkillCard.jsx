import '../styles/skills.css'

const statusLabels = {
  learning: 'En apprentissage',
}

// `status` est optionnel : seule une valeur connue affiche une pastille.
function SkillCard({ name, icon, status }) {
  return (
    <li className="skill-card">
      {icon && (
        <img className="skill-card__icon" src={icon} alt="" loading="lazy" />
      )}
      <span className="skill-card__name">{name}</span>
      {statusLabels[status] && <span className="skill-card__badge">{statusLabels[status]}</span>}
    </li>
  )
}

export default SkillCard
