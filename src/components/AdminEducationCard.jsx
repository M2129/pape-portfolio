import {
  Calendar,
  Eye,
  EyeOff,
  GraduationCap,
  LoaderCircle,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react'
import { parsePeriodLabel } from '../services/adminEducations'

function AdminEducationCard({
  education,
  onEdit,
  onToggleVisibility,
  onDelete,
  busyAction,
}) {
  const isBusy = Boolean(busyAction)
  const isToggling = busyAction === 'toggle'
  const isDeleting = busyAction === 'delete'
  const isVisible = Boolean(education.is_visible)
  const isOngoing = parsePeriodLabel(education.period_label).inferred_current

  return (
    <article
      className={`admin-message admin-project ${isVisible ? 'admin-project--published' : 'admin-project--draft'}`}
    >
      <div className="admin-message__header">
        <div>
          <div className="admin-message__sender">
            <h2 className="admin-message__subject">{education.title}</h2>

            <span
              className={`admin-badge ${isVisible ? 'admin-badge--published' : 'admin-badge--read'}`}
            >
              {isVisible ? 'Visible' : 'Masquée'}
            </span>

            {isOngoing && (
              <span className="admin-badge admin-badge--status">
                En cours
              </span>
            )}
          </div>

          <p className="admin-project__meta admin-experience__meta">
            <span>
              <GraduationCap size={14} aria-hidden="true" />
              <strong>{education.institution}</strong>
            </span>

            {education.location && (
              <span>
                <MapPin size={14} aria-hidden="true" />
                {education.location}
              </span>
            )}

            {(education.period_label || education.duration_label) && (
              <span>
                <Calendar size={14} aria-hidden="true" />
                {[education.period_label, education.duration_label]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}

            <span>
              Ordre : <strong>{education.sort_order ?? 0}</strong>
            </span>
          </p>
        </div>
      </div>

      {education.description && (
        <p className="admin-message__body">{education.description}</p>
      )}

      <div className="admin-message__actions">
        <button
          type="button"
          className="admin-action-btn"
          onClick={() => onToggleVisibility(education, !isVisible)}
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
          onClick={() => onEdit(education)}
          disabled={isBusy}
        >
          <Pencil size={16} aria-hidden="true" />
          <span>Modifier</span>
        </button>

        <button
          type="button"
          className="admin-action-btn admin-action-btn--danger"
          onClick={() => onDelete(education)}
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

export default AdminEducationCard
