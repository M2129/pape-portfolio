import { useCallback, useEffect, useState } from 'react'
import {
  CircleAlert,
  GraduationCap,
  LoaderCircle,
  Plus,
  RefreshCw,
} from 'lucide-react'
import AdminEducationCard from '../components/AdminEducationCard'
import AdminEducationForm from '../components/AdminEducationForm'
import AdminTopbar from '../components/AdminTopbar'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal'
import {
  createEducation,
  deleteEducation,
  fetchAdminEducations,
  toggleEducationVisibility,
  updateEducation,
} from '../services/adminEducations'
import '../styles/admin.css'

function sortEducationsByOrder(list) {
  return [...list].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  )
}

function AdminEducations() {
  const [educations, setEducations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tableMissing, setTableMissing] = useState(false)
  const [busyById, setBusyById] = useState({})
  const [formOpen, setFormOpen] = useState(false)
  const [editingEducation, setEditingEducation] = useState(null)
  const [savingForm, setSavingForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [educationToDelete, setEducationToDelete] = useState(null)

  const loadEducations = useCallback(async () => {
    setLoading(true)
    setError('')
    setTableMissing(false)
    try {
      const data = await fetchAdminEducations()
      setEducations(data)
    } catch (err) {
      if (err?.code === 'TABLE_NOT_FOUND') {
        setTableMissing(true)
        setEducations([])
      } else {
        setError(
          'Impossible de charger les formations. Veuillez vérifier votre connexion ou vos permissions.',
        )
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchAdminEducations()
      .then((data) => {
        if (active) setEducations(data)
      })
      .catch((err) => {
        if (!active) return
        if (err?.code === 'TABLE_NOT_FOUND') {
          setTableMissing(true)
        } else {
          setError(
            'Impossible de charger les formations. Veuillez vérifier votre connexion ou vos permissions.',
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

  const handleOpenCreate = () => {
    setError('')
    setFormError('')
    setEditingEducation(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (education) => {
    setError('')
    setFormError('')
    setEditingEducation(education)
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCloseForm = () => {
    if (savingForm) return
    setFormOpen(false)
    setEditingEducation(null)
    setFormError('')
  }

  const handleSubmitForm = async (values) => {
    setSavingForm(true)
    setFormError('')
    setError('')

    try {
      if (editingEducation?.id) {
        const updated = await updateEducation(editingEducation.id, values)
        setEducations((curr) =>
          sortEducationsByOrder(
            curr.map((item) => (item.id === updated.id ? updated : item)),
          ),
        )
      } else {
        const created = await createEducation(values)
        setEducations((curr) => sortEducationsByOrder([created, ...curr]))
      }

      setFormOpen(false)
      setEditingEducation(null)
    } catch (err) {
      setFormError(
        err?.message ||
          "Impossible d'enregistrer la formation. Veuillez réessayer.",
      )
    } finally {
      setSavingForm(false)
    }
  }

  const handleToggleVisibility = async (education, nextVisible) => {
    if (!education?.id || busyById[education.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [education.id]: 'toggle' }))

    try {
      const updated = await toggleEducationVisibility(
        education.id,
        nextVisible,
      )
      setEducations((curr) =>
        curr.map((item) => (item.id === education.id ? updated : item)),
      )
    } catch {
      setError(
        'Impossible de modifier la visibilité de la formation. Veuillez réessayer.',
      )
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[education.id]
        return next
      })
    }
  }

  const handleRequestDelete = (education) => {
    if (!education?.id) {
      setError('Identifiant de la formation introuvable : suppression annulée.')
      return
    }

    setError('')
    setEducationToDelete(education)
  }

  const handleCancelDelete = useCallback(() => {
    setEducationToDelete((current) => {
      if (current && busyById[current.id] === 'delete') {
        return current
      }
      return null
    })
  }, [busyById])

  const handleConfirmDelete = async () => {
    const education = educationToDelete
    if (!education?.id || busyById[education.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [education.id]: 'delete' }))

    try {
      const deleted = await deleteEducation(education.id)
      if (deleted?.id) {
        setEducations((curr) => curr.filter((item) => item.id !== deleted.id))
        if (editingEducation?.id === deleted.id) {
          setFormOpen(false)
          setEditingEducation(null)
        }
      }
      setEducationToDelete(null)
    } catch (err) {
      const details = err?.message ? ` (${err.message})` : ''
      setError(`Impossible de supprimer cette formation${details}`)
      setEducationToDelete(null)
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[education.id]
        return next
      })
    }
  }

  const totalCount = educations.length
  const visibleCount = educations.filter((e) => Boolean(e.is_visible)).length
  const hiddenCount = totalCount - visibleCount

  return (
    <div className="admin-dashboard">
      <AdminTopbar activeSection="education" onSignOutError={setError} />

      <main className="container admin-main">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Tableau de bord</p>
            <h1 className="admin-header__title">Gestion des formations</h1>
            <p className="admin-header__summary">
              {totalCount === 0
                ? 'Aucune formation enregistrée pour le moment.'
                : `${totalCount} ${totalCount > 1 ? 'formations' : 'formation'} au total · ${visibleCount} ${visibleCount > 1 ? 'visibles' : 'visible'} · ${hiddenCount} ${hiddenCount > 1 ? 'masquées' : 'masquée'}`}
            </p>
          </div>

          <div className="admin-header__actions">
            <button
              type="button"
              className="admin-action-btn"
              onClick={loadEducations}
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

            <button
              type="button"
              className="admin-action-btn admin-action-btn--primary"
              onClick={handleOpenCreate}
              disabled={tableMissing}
            >
              <Plus size={16} aria-hidden="true" />
              <span>Nouvelle formation</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="feedback feedback--error admin-alert" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {tableMissing && (
          <div className="admin-state-box admin-alert" role="status">
            <GraduationCap size={32} aria-hidden="true" />
            <h2>Table Supabase non encore créée</h2>
            <p>
              La table <code>educations</code> n'est pas encore présente dans
              votre base Supabase. L'interface sera prête dès que la migration
              CMS aura été exécutée.
            </p>
          </div>
        )}

        {formOpen && (
          <AdminEducationForm
            key={editingEducation?.id ?? 'new-education'}
            initialEducation={editingEducation}
            isSaving={savingForm}
            submitError={formError}
            onCancel={handleCloseForm}
            onSubmit={handleSubmitForm}
          />
        )}

        {loading ? (
          <div className="admin-state-box" role="status" aria-live="polite">
            <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
            <p>Chargement des formations…</p>
          </div>
        ) : !tableMissing && educations.length === 0 ? (
          <div className="admin-state-box">
            <GraduationCap size={32} aria-hidden="true" />
            <h2>Aucune formation</h2>
            <p>
              Cliquez sur « Nouvelle formation » pour ajouter votre première
              formation ou diplôme.
            </p>
          </div>
        ) : !tableMissing ? (
          <section
            className="admin-messages-list"
            aria-label="Liste des formations"
          >
            {educations.map((education) => (
              <AdminEducationCard
                key={education.id}
                education={education}
                onEdit={handleOpenEdit}
                onToggleVisibility={handleToggleVisibility}
                onDelete={handleRequestDelete}
                busyAction={busyById[education.id]}
              />
            ))}
          </section>
        ) : null}
      </main>

      <ConfirmDeleteModal
        isOpen={Boolean(educationToDelete)}
        title="Supprimer cette formation ?"
        description={
          educationToDelete ? (
            <>
              Voulez-vous vraiment supprimer la formation{' '}
              <strong>« {educationToDelete.title} »</strong> à{' '}
              <strong>{educationToDelete.institution}</strong> ? Cette action
              est irréversible.
            </>
          ) : null
        }
        isDeleting={Boolean(
          educationToDelete && busyById[educationToDelete.id] === 'delete',
        )}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default AdminEducations
