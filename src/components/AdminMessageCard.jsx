import { Mail, MailOpen, Trash2, LoaderCircle } from 'lucide-react'
import { isMessageRead } from '../services/adminMessages'

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeStyle: 'short',
})

function formatMessageDate(rawDate) {
  if (!rawDate) return 'Date inconnue'
  const parsed = new Date(rawDate)
  if (Number.isNaN(parsed.getTime())) return 'Date inconnue'
  return dateFormatter.format(parsed)
}

function AdminMessageCard({
  message,
  onToggleRead,
  onDelete,
  busyAction,
}) {
  const read = isMessageRead(message)
  const isToggling = busyAction === 'toggle'
  const isDeleting = busyAction === 'delete'
  const isBusy = Boolean(busyAction)

  return (
    <article
      className={`admin-message ${read ? 'admin-message--read' : 'admin-message--unread'}`}
      aria-label={`Message de ${message.name}`}
    >
      <header className="admin-message__header">
        <div className="admin-message__meta">
          <div className="admin-message__sender">
            <span
              className={`admin-badge ${read ? 'admin-badge--read' : 'admin-badge--unread'}`}
            >
              {read ? 'Lu' : 'Non lu'}
            </span>
            <h2 className="admin-message__subject">{message.subject}</h2>
          </div>

          <p className="admin-message__author">
            <strong>{message.name}</strong>
            <span aria-hidden="true"> · </span>
            <a href={`mailto:${message.email}`} className="admin-message__email">
              {message.email}
            </a>
          </p>
        </div>

        <time
          className="admin-message__date"
          dateTime={message.created_at || undefined}
        >
          {formatMessageDate(message.created_at)}
        </time>
      </header>

      <p className="admin-message__body">{message.message}</p>

      <footer className="admin-message__actions">
        <button
          type="button"
          className="admin-action-btn"
          onClick={() => onToggleRead(message, !read)}
          disabled={isBusy}
          aria-busy={isToggling}
        >
          {isToggling ? (
            <LoaderCircle className="admin-spin" size={16} aria-hidden="true" />
          ) : read ? (
            <Mail size={16} aria-hidden="true" />
          ) : (
            <MailOpen size={16} aria-hidden="true" />
          )}
          <span>{read ? 'Marquer comme non lu' : 'Marquer comme lu'}</span>
        </button>

        <button
          type="button"
          className="admin-action-btn admin-action-btn--danger"
          onClick={() => onDelete(message)}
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
      </footer>
    </article>
  )
}

export default AdminMessageCard
