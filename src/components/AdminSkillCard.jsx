import {
  Eye,
  EyeOff,
  LoaderCircle,
  Pencil,
  Trash2,
} from 'lucide-react'
import { getSkillIconSrc } from '../services/adminSkills'

function AdminSkillCard({
  skill,
  onEdit,
  onToggleVisibility,
  onDelete,
  busyAction,
}) {
  const isBusy = Boolean(busyAction)
  const isToggling = busyAction === 'toggle'
  const isDeleting = busyAction === 'delete'
  const isVisible = Boolean(skill.is_visible)
  const iconSrc = getSkillIconSrc(skill.icon_key)
  const categoryTitle = skill.category?.title || 'Sans catégorie'

  return (
    <article
      className={`admin-message admin-project ${isVisible ? 'admin-project--published' : 'admin-project--draft'}`}
    >
      <div className="admin-message__header">
        <div className="admin-skill__head-info">
          {iconSrc && (
            <span className="admin-skill__icon-box" aria-hidden="true">
              <img src={iconSrc} alt="" loading="lazy" />
            </span>
          )}

          <div>
            <div className="admin-message__sender">
              <h2 className="admin-message__subject">{skill.name}</h2>

              <span
                className={`admin-badge ${isVisible ? 'admin-badge--published' : 'admin-badge--read'}`}
              >
                {isVisible ? 'Visible' : 'Masquée'}
              </span>

              {skill.status === 'learning' && (
                <span className="admin-badge admin-badge--status">
                  En apprentissage
                </span>
              )}
            </div>

            <p className="admin-project__meta">
              Catégorie : <strong>{categoryTitle}</strong> · Ordre :{' '}
              <strong>{skill.sort_order ?? 0}</strong>
              {skill.icon_key && (
                <>
                  {' '}
                  · Icône : <code>{skill.icon_key}</code>
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="admin-message__actions">
        <button
          type="button"
          className="admin-action-btn"
          onClick={() => onToggleVisibility(skill, !isVisible)}
          disabled={isBusy}
          aria-busy={isToggling}
        >
          {isToggling ? (
            <LoaderCircle className="admin-spin" size={16} aria-hidden="true" />
          ) : isVisible ? (
            <EyeOff size={16} aria-hidden="true" />
          ) : (
            <Eye size={16} aria-hidden="true" />
          )}
          <span>{isVisible ? 'Masquer' : 'Afficher'}</span>
        </button>

        <button
          type="button"
          className="admin-action-btn"
          onClick={() => onEdit(skill)}
          disabled={isBusy}
        >
          <Pencil size={16} aria-hidden="true" />
          <span>Modifier</span>
        </button>

        <button
          type="button"
          className="admin-action-btn admin-action-btn--danger"
          onClick={() => onDelete(skill)}
          disabled={isBusy}
          aria-busy={isDeleting}
        >
          {isDeleting ? (
            <LoaderCircle className="admin-spin" size={16} aria-hidden="true" />
          ) : (
            <Trash2 size={16} aria-hidden="true" />
          )}
          <span>Supprimer</span>
        </button>
      </div>
    </article>
  )
}

export default AdminSkillCard
