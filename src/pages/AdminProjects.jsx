import { useCallback, useEffect, useState } from 'react'
import {
  CircleAlert,
  FolderKanban,
  LoaderCircle,
  Plus,
  RefreshCw,
} from 'lucide-react'
import AdminProjectCard from '../components/AdminProjectCard'
import AdminProjectForm from '../components/AdminProjectForm'
import AdminTopbar from '../components/AdminTopbar'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal'
import {
  createProject,
  deleteProject,
  fetchAdminProjects,
  removeProjectCoverImage,
  toggleProjectVisibility,
  updateProject,
} from '../services/adminProjects'
import '../styles/admin.css'

function AdminProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyById, setBusyById] = useState({})
  const [formOpen, setFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [savingForm, setSavingForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [projectToDelete, setProjectToDelete] = useState(null)
  const [projectImageToRemove, setProjectImageToRemove] = useState(null)
  const [removingImage, setRemovingImage] = useState(false)

  const loadProjects = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminProjects()
      setProjects(data)
    } catch {
      setError(
        'Impossible de charger les projets. Veuillez vérifier votre connexion ou vos permissions.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchAdminProjects()
      .then((data) => {
        if (active) setProjects(data)
      })
      .catch(() => {
        if (active) {
          setError(
            'Impossible de charger les projets. Veuillez vérifier votre connexion ou vos permissions.',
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
    setEditingProject(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (project) => {
    setError('')
    setFormError('')
    setEditingProject(project)
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCloseForm = () => {
    if (savingForm) return
    setFormOpen(false)
    setEditingProject(null)
    setFormError('')
  }

  const handleSubmitForm = async (values, imageFile) => {
    setSavingForm(true)
    setFormError('')
    setError('')

    try {
      if (editingProject?.id) {
        const updated = await updateProject(
          editingProject.id,
          values,
          imageFile,
          editingProject.cover_media,
        )
        setProjects((curr) =>
          curr
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
        )
      } else {
        const created = await createProject(values, imageFile)
        setProjects((curr) =>
          [created, ...curr].sort(
            (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
          ),
        )
      }

      setFormOpen(false)
      setEditingProject(null)
    } catch (err) {
      setFormError(
        err?.message || "Impossible d'enregistrer le projet. Veuillez réessayer.",
      )
    } finally {
      setSavingForm(false)
    }
  }

  const handleRequestRemoveImage = (project) => {
    if (!project?.cover_media_id) return
    setFormError('')
    setProjectImageToRemove(project)
  }

  const handleCancelRemoveImage = useCallback(() => {
    if (removingImage) return
    setProjectImageToRemove(null)
  }, [removingImage])

  const handleConfirmRemoveImage = async () => {
    if (!projectImageToRemove?.id || removingImage) return
    setRemovingImage(true)
    setFormError('')

    try {
      const updated = await removeProjectCoverImage(projectImageToRemove)
      setProjects((curr) =>
        curr.map((item) => (item.id === updated.id ? updated : item)),
      )
      setEditingProject((curr) => (curr?.id === updated.id ? updated : curr))
      setProjectImageToRemove(null)
    } catch (err) {
      setFormError(
        err?.message || "Impossible de retirer l'image du projet.",
      )
      setProjectImageToRemove(null)
    } finally {
      setRemovingImage(false)
    }
  }

  const handleToggleVisibility = async (project, nextVisible) => {
    if (!project?.id || busyById[project.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [project.id]: 'toggle' }))

    try {
      const updated = await toggleProjectVisibility(project.id, nextVisible)
      setProjects((curr) =>
        curr.map((item) => (item.id === project.id ? updated : item)),
      )
    } catch {
      setError(
        'Impossible de modifier la publication du projet. Veuillez réessayer.',
      )
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[project.id]
        return next
      })
    }
  }

  const handleRequestDelete = (project) => {
    if (!project?.id) {
      setError('Identifiant du projet introuvable : suppression annulée.')
      return
    }

    setError('')
    setProjectToDelete(project)
  }

  const handleCancelDelete = useCallback(() => {
    setProjectToDelete((current) => {
      if (current && busyById[current.id] === 'delete') {
        return current
      }
      return null
    })
  }, [busyById])

  const handleConfirmDelete = async () => {
    const project = projectToDelete
    if (!project?.id || busyById[project.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [project.id]: 'delete' }))

    try {
      const deleted = await deleteProject(project.id, project.cover_media)
      if (deleted?.id) {
        setProjects((curr) => curr.filter((item) => item.id !== deleted.id))
        if (editingProject?.id === deleted.id) {
          setFormOpen(false)
          setEditingProject(null)
        }
      }
      setProjectToDelete(null)
    } catch (err) {
      const details = err?.message ? ` (${err.message})` : ''
      setError(`Impossible de supprimer ce projet${details}`)
      setProjectToDelete(null)
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[project.id]
        return next
      })
    }
  }

  const totalCount = projects.length
  const publishedCount = projects.filter((p) => Boolean(p.is_visible)).length
  const draftCount = totalCount - publishedCount

  return (
    <div className="admin-dashboard">
      <AdminTopbar activeSection="projects" onSignOutError={setError} />

      <main className="container admin-main">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Tableau de bord</p>
            <h1 className="admin-header__title">Gestion des projets</h1>
            <p className="admin-header__summary">
              {totalCount === 0
                ? 'Aucun projet enregistré pour le moment.'
                : `${totalCount} ${totalCount > 1 ? 'projets' : 'projet'} au total · ${publishedCount} ${publishedCount > 1 ? 'publiés' : 'publié'} · ${draftCount} ${draftCount > 1 ? 'brouillons' : 'brouillon'}`}
            </p>
          </div>

          <div className="admin-header__actions">
            <button
              type="button"
              className="admin-action-btn"
              onClick={loadProjects}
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
            >
              <Plus size={16} aria-hidden="true" />
              <span>Nouveau projet</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="feedback feedback--error admin-alert" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {formOpen && (
          <AdminProjectForm
            key={editingProject?.id ?? 'new-project'}
            initialProject={editingProject}
            isSaving={savingForm}
            submitError={formError}
            onCancel={handleCloseForm}
            onSubmit={handleSubmitForm}
            onRequestRemoveImage={handleRequestRemoveImage}
          />
        )}

        {loading ? (
          <div className="admin-state-box" role="status" aria-live="polite">
            <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
            <p>Chargement des projets…</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="admin-state-box">
            <FolderKanban size={32} aria-hidden="true" />
            <h2>Aucun projet</h2>
            <p>
              Cliquez sur « Nouveau projet » pour ajouter votre premier projet au portfolio.
            </p>
          </div>
        ) : (
          <section className="admin-messages-list" aria-label="Liste des projets">
            {projects.map((project) => (
              <AdminProjectCard
                key={project.id}
                project={project}
                onEdit={handleOpenEdit}
                onToggleVisibility={handleToggleVisibility}
                onDelete={handleRequestDelete}
                busyAction={busyById[project.id]}
              />
            ))}
          </section>
        )}
      </main>

      <ConfirmDeleteModal
        isOpen={Boolean(projectToDelete)}
        title="Supprimer ce projet ?"
        description={
          projectToDelete ? (
            <>
              Voulez-vous vraiment supprimer le projet{' '}
              <strong>« {projectToDelete.name} »</strong> ? Cette action est
              irréversible.
            </>
          ) : null
        }
        isDeleting={Boolean(
          projectToDelete && busyById[projectToDelete.id] === 'delete',
        )}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(projectImageToRemove)}
        title="Retirer l'image du projet ?"
        description={
          projectImageToRemove ? (
            <>
              Voulez-vous vraiment supprimer l&apos;image du projet{' '}
              <strong>« {projectImageToRemove.name} »</strong> ? Cette action
              est irréversible.
            </>
          ) : null
        }
        confirmLabel="Retirer l'image"
        isDeleting={removingImage}
        onCancel={handleCancelRemoveImage}
        onConfirm={handleConfirmRemoveImage}
      />
    </div>
  )
}

export default AdminProjects
