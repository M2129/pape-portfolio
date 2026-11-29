import { useCallback, useEffect, useState } from 'react'
import {
  Briefcase,
  CircleAlert,
  LoaderCircle,
  Plus,
  RefreshCw,
} from 'lucide-react'
import AdminExperienceCard from '../components/AdminExperienceCard'
import AdminExperienceForm from '../components/AdminExperienceForm'
import AdminTopbar from '../components/AdminTopbar'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal'
import {
  createExperience,
  deleteExperience,
  fetchAdminExperiences,
  toggleExperienceVisibility,
  updateExperience,
} from '../services/adminExperiences'
import '../styles/admin.css'

function sortExperiencesByOrder(list) {
  return [...list].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  )
}

function AdminExperiences() {
  const [experiences, setExperiences] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tableMissing, setTableMissing] = useState(false)
  const [busyById, setBusyById] = useState({})
  const [formOpen, setFormOpen] = useState(false)
  const [editingExperience, setEditingExperience] = useState(null)
  const [savingForm, setSavingForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [experienceToDelete, setExperienceToDelete] = useState(null)

  const loadExperiences = useCallback(async () => {
    setLoading(true)
    setError('')
    setTableMissing(false)
    try {
      const data = await fetchAdminExperiences()
      setExperiences(data)
    } catch (err) {
      if (err?.code === 'TABLE_NOT_FOUND') {
        setTableMissing(true)
        setExperiences([])
      } else {
        setError(
          'Impossible de charger les expériences. Veuillez vérifier votre connexion ou vos permissions.',
        )
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchAdminExperiences()
      .then((data) => {
        if (active) setExperiences(data)
      })
      .catch((err) => {
        if (!active) return
        if (err?.code === 'TABLE_NOT_FOUND') {
          setTableMissing(true)
        } else {
          setError(
            'Impossible de charger les expériences. Veuillez vérifier votre connexion ou vos permissions.',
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
    setEditingExperience(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (experience) => {
    setError('')
    setFormError('')
    setEditingExperience(experience)
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCloseForm = () => {
    if (savingForm) return
    setFormOpen(false)
    setEditingExperience(null)
    setFormError('')
  }

  const handleSubmitForm = async (values) => {
    setSavingForm(true)
    setFormError('')
    setError('')

    try {
      if (editingExperience?.id) {
        const updated = await updateExperience(editingExperience.id, values)
        setExperiences((curr) =>
          sortExperiencesByOrder(
            curr.map((item) => (item.id === updated.id ? updated : item)),
          ),
        )
      } else {
        const created = await createExperience(values)
        setExperiences((curr) => sortExperiencesByOrder([created, ...curr]))
      }

      setFormOpen(false)
      setEditingExperience(null)
    } catch (err) {
      setFormError(
        err?.message ||
          "Impossible d'enregistrer l'expérience. Veuillez réessayer.",
      )
    } finally {
      setSavingForm(false)
    }
  }

  const handleToggleVisibility = async (experience, nextVisible) => {
    if (!experience?.id || busyById[experience.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [experience.id]: 'toggle' }))

    try {
      const updated = await toggleExperienceVisibility(
        experience.id,
        nextVisible,
      )
      setExperiences((curr) =>
        curr.map((item) => (item.id === experience.id ? updated : item)),
      )
    } catch {
      setError(
        "Impossible de modifier la visibilité de l'expérience. Veuillez réessayer.",
      )
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[experience.id]
        return next
      })
    }
  }

  const handleRequestDelete = (experience) => {
    if (!experience?.id) {
      setError("Identifiant de l'expérience introuvable : suppression annulée.")
      return
    }

    setError('')
    setExperienceToDelete(experience)
  }

  const handleCancelDelete = useCallback(() => {
    setExperienceToDelete((current) => {
      if (current && busyById[current.id] === 'delete') {
        return current
      }
      return null
    })
  }, [busyById])

  const handleConfirmDelete = async () => {
    const experience = experienceToDelete
    if (!experience?.id || busyById[experience.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [experience.id]: 'delete' }))

    try {
      const deleted = await deleteExperience(experience.id)
      if (deleted?.id) {
        setExperiences((curr) => curr.filter((item) => item.id !== deleted.id))
        if (editingExperience?.id === deleted.id) {
          setFormOpen(false)
          setEditingExperience(null)
        }
      }
      setExperienceToDelete(null)
    } catch (err) {
      const details = err?.message ? ` (${err.message})` : ''
      setError(`Impossible de supprimer cette expérience${details}`)
      setExperienceToDelete(null)
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[experience.id]
        return next
      })
    }
  }

  const totalCount = experiences.length
  const visibleCount = experiences.filter((e) => Boolean(e.is_visible)).length
  const hiddenCount = totalCount - visibleCount

  return (
    <div className="admin-dashboard">
      <AdminTopbar activeSection="experience" onSignOutError={setError} />

      <main className="container admin-main">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Tableau de bord</p>
            <h1 className="admin-header__title">Expériences professionnelles</h1>
            <p className="admin-header__summary">
              {totalCount === 0
                ? 'Aucune expérience enregistrée pour le moment.'
                : `${totalCount} ${totalCount > 1 ? 'expériences' : 'expérience'} au total · ${visibleCount} ${visibleCount > 1 ? 'visibles' : 'visible'} · ${hiddenCount} ${hiddenCount > 1 ? 'masquées' : 'masquée'}`}
            </p>
          </div>

          <div className="admin-header__actions">
            <button
              type="button"
              className="admin-action-btn"
              onClick={loadExperiences}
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
              <span>Nouvelle expérience</span>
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
            <Briefcase size={32} aria-hidden="true" />
            <h2>Table Supabase non encore créée</h2>
            <p>
              La table <code>experiences</code> n'est pas encore présente dans
              votre base Supabase. L'interface sera prête dès que la migration
              CMS aura été exécutée.
            </p>
          </div>
        )}

        {formOpen && (
          <AdminExperienceForm
            key={editingExperience?.id ?? 'new-experience'}
            initialExperience={editingExperience}
            isSaving={savingForm}
            submitError={formError}
            onCancel={handleCloseForm}
            onSubmit={handleSubmitForm}
          />
        )}

        {loading ? (
          <div className="admin-state-box" role="status" aria-live="polite">
            <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
            <p>Chargement des expériences…</p>
          </div>
        ) : !tableMissing && experiences.length === 0 ? (
          <div className="admin-state-box">
            <Briefcase size={32} aria-hidden="true" />
            <h2>Aucune expérience</h2>
            <p>
              Cliquez sur « Nouvelle expérience » pour ajouter votre première
              expérience professionnelle.
            </p>
          </div>
        ) : !tableMissing ? (
          <section
            className="admin-messages-list"
            aria-label="Liste des expériences professionnelles"
          >
            {experiences.map((experience) => (
              <AdminExperienceCard
                key={experience.id}
                experience={experience}
                onEdit={handleOpenEdit}
                onToggleVisibility={handleToggleVisibility}
                onDelete={handleRequestDelete}
                busyAction={busyById[experience.id]}
              />
            ))}
          </section>
        ) : null}
      </main>

      <ConfirmDeleteModal
        isOpen={Boolean(experienceToDelete)}
        title="Supprimer cette expérience ?"
        description={
          experienceToDelete ? (
            <>
              Voulez-vous vraiment supprimer l'expérience{' '}
              <strong>« {experienceToDelete.role_title} »</strong> chez{' '}
              <strong>{experienceToDelete.organization}</strong> ? Cette action
              est irréversible.
            </>
          ) : null
        }
        isDeleting={Boolean(
          experienceToDelete && busyById[experienceToDelete.id] === 'delete',
        )}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default AdminExperiences
