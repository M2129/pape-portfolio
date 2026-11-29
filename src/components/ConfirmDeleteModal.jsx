import { useEffect, useRef } from 'react'
import { LoaderCircle, Trash2 } from 'lucide-react'

// Modale de confirmation de suppression accessible au clavier (Échap, piégeage du focus).
function ConfirmDeleteModal({
  isOpen,
  title,
  description,
  confirmLabel,
  message,
  isDeleting,
  onCancel,
  onConfirm,
}) {
  const open = Boolean(isOpen ?? message)
  const cancelBtnRef = useRef(null)
  const confirmBtnRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    cancelBtnRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (!isDeleting) {
          event.preventDefault()
          onCancel()
        }
        return
      }

      if (event.key === 'Tab') {
        const focusables = [cancelBtnRef.current, confirmBtnRef.current].filter(
          (el) => el && !el.disabled,
        )

        if (focusables.length === 0) return

        const first = focusables[0]
        const last = focusables[focusables.length - 1]

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus()
      }
    }
  }, [open, isDeleting, onCancel])

  if (!open) return null

  const resolvedTitle = title ?? 'Supprimer ce message ?'
  const resolvedConfirmLabel = confirmLabel ?? 'Confirmer la suppression'
  const resolvedDescription = description ?? (
    <>
      Voulez-vous vraiment supprimer le message de{' '}
      <strong>{message?.name}</strong> ayant pour sujet{' '}
      <strong>« {message?.subject} »</strong> ? Cette action est irréversible.
    </>
  )

  return (
    <div
      className="admin-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isDeleting) {
          onCancel()
        }
      }}
    >
      <div
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        aria-describedby="confirm-delete-description"
      >
        <div className="admin-modal__head">
          <span className="admin-modal__icon" aria-hidden="true">
            <Trash2 size={20} />
          </span>
          <h2 id="confirm-delete-title" className="admin-modal__title">
            {resolvedTitle}
          </h2>
        </div>

        <p id="confirm-delete-description" className="admin-modal__text">
          {resolvedDescription}
        </p>

        <div className="admin-modal__actions">
          <button
            ref={cancelBtnRef}
            type="button"
            className="admin-action-btn"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Annuler
          </button>

          <button
            ref={confirmBtnRef}
            type="button"
            className="admin-action-btn admin-action-btn--confirm-danger"
            onClick={onConfirm}
            disabled={isDeleting}
            aria-busy={isDeleting}
          >
            {isDeleting ? (
              <LoaderCircle className="admin-spin" size={16} aria-hidden="true" />
            ) : (
              <Trash2 size={16} aria-hidden="true" />
            )}
            <span>
              {isDeleting ? 'Suppression…' : resolvedConfirmLabel}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDeleteModal
