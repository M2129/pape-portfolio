import {
  Building2,
  Calendar,
  Eye,
  EyeOff,
  LoaderCircle,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react'

function AdminExperienceCard({
  experience,
  onEdit,
  onToggleVisibility,
  onDelete,
  busyAction,
}) {
  const isBusy = Boolean(busyAction)
  const isToggling = busyAction === 'toggle'
  const isDeleting = busyAction === 'delete'
  const isVisible = Boolean(experience.is_visible)

  return (
    <article
      className={`admin-message admin-project ${isVisible ? 'admin-project--published' : 'admin-project--draft'}`}
    >
      <div className="admin-message__header">
        <div>
          <div className="admin-message__sender">
            <h2 className="admin-message__subject">{experience.role_title}</h2>

            <span
              className={`admin-badge ${isVisible ? 'admin-badge--published' : 'admin-badge--read'}`}
            >
              {isVisible ? 'Visible' : 'Masquée'}
            </span>

            {experience.is_current && (
              <span className="admin-badge admin-badge--status">
                Poste actuel
              </span>
            )}
          </div>

          <p className="admin-project__meta admin-experience__meta">
            <span>
              <Building2 size={14} aria-hidden="true" />
              <strong>{experience.organization}</strong>
            </span>

            {experience.location && (
              <span>
                <MapPin size={14} aria-hidden="true" />
                {experience.location}
              </span>
            )}

            {(experience.period_label || experience.duration_label) && (
              <span>
                <Calendar size={14} aria-hidden="true" />
                {[experience.period_label, experience.duration_label]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}

            <span>
              Ordre : <strong>{experience.sort_order ?? 0}</strong>
            </span>
          </p>
        </div>
      </div>

      {experience.description && (
        <p className="admin-message__body">{experience.description}</p>
      )}

      <div className="admin-message__actions">
        <button
          type="button"
          className="admin-action-btn"
          onClick={() => onToggleVisibility(experience, !isVisible)}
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
          onClick={() => onEdit(experience)}
          disabled={isBusy}
        >
          <Pencil size={16} aria-hidden="true" />
          <span>Modifier</span>
        </button>

        <button
          type="button"
          className="admin-action-btn admin-action-btn--danger"
          onClick={() => onDelete(experience)}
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

export default AdminExperienceCard
