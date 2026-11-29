import { useCallback, useEffect, useState } from 'react'
import {
  CircleAlert,
  Inbox,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react'
import AdminMessageCard from '../components/AdminMessageCard'
import AdminTopbar from '../components/AdminTopbar'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal'
import {
  deleteContactMessage,
  fetchContactMessages,
  isMessageRead,
  updateContactMessageReadStatus,
} from '../services/adminMessages'
import '../styles/admin.css'

function AdminMessages() {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyById, setBusyById] = useState({})
  const [messageToDelete, setMessageToDelete] = useState(null)

  const loadMessages = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchContactMessages()
      setMessages(data)
    } catch {
      setError(
        'Impossible de charger les messages. Veuillez vérifier votre connexion ou vos permissions.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchContactMessages()
      .then((data) => {
        if (active) setMessages(data)
      })
      .catch(() => {
        if (active) {
          setError(
            'Impossible de charger les messages. Veuillez vérifier votre connexion ou vos permissions.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleToggleRead = async (message, nextReadState) => {
    setError('')
    setBusyById((curr) => ({ ...curr, [message.id]: 'toggle' }))

    try {
      const updated = await updateContactMessageReadStatus(message, nextReadState)
      setMessages((curr) =>
        curr.map((item) => (item.id === message.id ? updated : item)),
      )
    } catch {
      setError(
        "Impossible de mettre à jour l'état du message. Veuillez réessayer.",
      )
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[message.id]
        return next
      })
    }
  }

  const handleRequestDelete = (message) => {
    if (!message?.id) {
      setError('Identifiant du message introuvable : suppression annulée.')
      return
    }

    setError('')
    setMessageToDelete(message)
  }

  const handleCancelDelete = useCallback(() => {
    setMessageToDelete((current) => {
      if (current && busyById[current.id] === 'delete') {
        return current
      }
      return null
    })
  }, [busyById])

  const handleConfirmDelete = async () => {
    const message = messageToDelete
    if (!message?.id) return
    if (busyById[message.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [message.id]: 'delete' }))

    try {
      const deleted = await deleteContactMessage(message.id)
      if (deleted?.id) {
        setMessages((curr) => curr.filter((item) => item.id !== deleted.id))
      }
      setMessageToDelete(null)
    } catch (error) {
      console.error('Erreur lors de la suppression du message :', error)
      const details = error?.message ? ` (${error.message})` : ''
      setError(`Impossible de supprimer ce message${details}`)
      setMessageToDelete(null)
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[message.id]
        return next
      })
    }
  }

  const totalCount = messages.length
  const unreadCount = messages.filter((msg) => !isMessageRead(msg)).length

  return (
    <div className="admin-dashboard">
      <AdminTopbar activeSection="messages" onSignOutError={setError} />

      <main className="container admin-main">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Tableau de bord</p>
            <h1 className="admin-header__title">Messages reçus</h1>
            <p className="admin-header__summary">
              {totalCount === 0
                ? 'Aucun message enregistré pour le moment.'
                : `${totalCount} ${totalCount > 1 ? 'messages' : 'message'} au total · ${unreadCount} non ${unreadCount > 1 ? 'lus' : 'lu'}`}
            </p>
          </div>

          <button
            type="button"
            className="admin-action-btn"
            onClick={loadMessages}
            disabled={loading}
            aria-busy={loading}
          >
            <RefreshCw
              className={loading ? 'admin-spin' : ''}
              size={16}
              aria-hidden="true"
            />
            <span>Actualiser</span>
          </button>
        </div>

        {error && (
          <div className="feedback feedback--error admin-alert" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="admin-state-box" role="status" aria-live="polite">
            <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
            <p>Chargement des messages…</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="admin-state-box">
            <Inbox size={32} aria-hidden="true" />
            <h2>Aucun message</h2>
            <p>
              Les messages envoyés depuis le formulaire de contact apparaîtront ici.
            </p>
          </div>
        ) : (
          <section className="admin-messages-list" aria-label="Liste des messages">
            {messages.map((message) => (
              <AdminMessageCard
                key={message.id}
                message={message}
                onToggleRead={handleToggleRead}
                onDelete={handleRequestDelete}
                busyAction={busyById[message.id]}
              />
            ))}
          </section>
        )}
      </main>

      <ConfirmDeleteModal
        message={messageToDelete}
        isDeleting={Boolean(
          messageToDelete && busyById[messageToDelete.id] === 'delete',
        )}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default AdminMessages
