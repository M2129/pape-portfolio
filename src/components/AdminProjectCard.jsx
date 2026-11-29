import { useState } from 'react'
import {
  Code,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LoaderCircle,
  Pencil,
  Trash2,
} from 'lucide-react'

function AdminProjectCard({
  project,
  onEdit,
  onToggleVisibility,
  onDelete,
  busyAction,
}) {
  const [thumbError, setThumbError] = useState(false)
  const isBusy = Boolean(busyAction)
  const isToggling = busyAction === 'toggle'
  const isDeleting = busyAction === 'delete'
  const isPublished = Boolean(project.is_visible)
  const technologies = Array.isArray(project.technologies)
    ? project.technologies
    : []
  const showThumb = Boolean(project.coverUrl) && !thumbError

  return (
    <article
      className={`admin-message admin-project ${isPublished ? 'admin-project--published' : 'admin-project--draft'}`}
    >
      <div className="admin-message__header">
        <div className="admin-project__head-info">
          <div className="admin-project__thumb" aria-hidden="true">
            {showThumb ? (
              <img
                src={project.coverUrl}
                alt=""
                loading="lazy"
                onError={() => setThumbError(true)}
              />
            ) : (
              <ImageIcon size={20} />
            )}
          </div>

          <div>
            <div className="admin-message__sender">
              <h2 className="admin-message__subject">{project.name}</h2>

              <span
                className={`admin-badge ${isPublished ? 'admin-badge--published' : 'admin-badge--read'}`}
              >
                {isPublished ? 'Publié' : 'Brouillon'}
              </span>

              {project.status && (
                <span className="admin-badge admin-badge--status">
                  {project.status}
                </span>
              )}
            </div>

            <p className="admin-project__meta">
              Slug : <code>{project.slug}</code> · Ordre :{' '}
              <strong>{project.sort_order ?? 0}</strong>
            </p>
          </div>
        </div>
      </div>

      <p className="admin-message__body">{project.description}</p>

      {technologies.length > 0 && (
        <ul
          className="admin-project__tags"
          aria-label={`Technologies de ${project.name}`}
        >
          {technologies.map((tech) => (
            <li key={tech} className="admin-project__tag">
              {tech}
            </li>
          ))}
        </ul>
      )}

      {(project.demo_url || project.repo_url) && (
        <div className="admin-project__links">
          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noreferrer"
              className="admin-project__link"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>Démo</span>
            </a>
          )}

          {project.repo_url && (
            <a
              href={project.repo_url}
              target="_blank"
              rel="noreferrer"
              className="admin-project__link"
            >
              <Code size={14} aria-hidden="true" />
              <span>Code source</span>
            </a>
          )}
        </div>
      )}

      <div className="admin-message__actions">
        <button
          type="button"
          className="admin-action-btn"
          onClick={() => onToggleVisibility(project, !isPublished)}
          disabled={isBusy}
          aria-busy={isToggling}
        >
          {isToggling ? (
            <LoaderCircle className="admin-spin" size={16} aria-hidden="true" />
          ) : isPublished ? (
            <EyeOff size={16} aria-hidden="true" />
          ) : (
            <Eye size={16} aria-hidden="true" />
          )}
          <span>{isPublished ? 'Dépublier' : 'Publier'}</span>
        </button>

        <button
          type="button"
          className="admin-action-btn"
          onClick={() => onEdit(project)}
          disabled={isBusy}
        >
          <Pencil size={16} aria-hidden="true" />
          <span>Modifier</span>
        </button>

        <button
          type="button"
          className="admin-action-btn admin-action-btn--danger"
          onClick={() => onDelete(project)}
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

export default AdminProjectCard
