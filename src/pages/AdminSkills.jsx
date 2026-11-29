import { useCallback, useEffect, useState } from 'react'
import {
  CircleAlert,
  Layers,
  LoaderCircle,
  Plus,
  RefreshCw,
} from 'lucide-react'
import AdminSkillCard from '../components/AdminSkillCard'
import AdminSkillForm from '../components/AdminSkillForm'
import AdminTopbar from '../components/AdminTopbar'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal'
import {
  createSkill,
  deleteSkill,
  fetchAdminSkills,
  fetchSkillCategories,
  toggleSkillVisibility,
  updateSkill,
} from '../services/adminSkills'
import '../styles/admin.css'

function sortSkillsByOrder(list) {
  return [...list].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  )
}

function AdminSkills() {
  const [skills, setSkills] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tableMissing, setTableMissing] = useState(false)
  const [busyById, setBusyById] = useState({})
  const [formOpen, setFormOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState(null)
  const [savingForm, setSavingForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [skillToDelete, setSkillToDelete] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    setTableMissing(false)
    try {
      const [skillsData, categoriesData] = await Promise.all([
        fetchAdminSkills(),
        fetchSkillCategories(),
      ])
      setSkills(skillsData)
      setCategories(categoriesData)
    } catch (err) {
      if (err?.code === 'TABLE_NOT_FOUND') {
        setTableMissing(true)
        setSkills([])
        setCategories([])
      } else {
        setError(
          'Impossible de charger les compétences. Veuillez vérifier votre connexion ou vos permissions.',
        )
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    Promise.all([fetchAdminSkills(), fetchSkillCategories()])
      .then(([skillsData, categoriesData]) => {
        if (!active) return
        setSkills(skillsData)
        setCategories(categoriesData)
      })
      .catch((err) => {
        if (!active) return
        if (err?.code === 'TABLE_NOT_FOUND') {
          setTableMissing(true)
        } else {
          setError(
            'Impossible de charger les compétences. Veuillez vérifier votre connexion ou vos permissions.',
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
    setEditingSkill(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (skill) => {
    setError('')
    setFormError('')
    setEditingSkill(skill)
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCloseForm = () => {
    if (savingForm) return
    setFormOpen(false)
    setEditingSkill(null)
    setFormError('')
  }

  const handleSubmitForm = async (values) => {
    setSavingForm(true)
    setFormError('')
    setError('')

    try {
      if (editingSkill?.id) {
        const updated = await updateSkill(editingSkill.id, values)
        setSkills((curr) =>
          sortSkillsByOrder(
            curr.map((item) => (item.id === updated.id ? updated : item)),
          ),
        )
      } else {
        const created = await createSkill(values)
        setSkills((curr) => sortSkillsByOrder([created, ...curr]))
      }

      setFormOpen(false)
      setEditingSkill(null)
    } catch (err) {
      setFormError(
        err?.message ||
          "Impossible d'enregistrer la compétence. Veuillez réessayer.",
      )
    } finally {
      setSavingForm(false)
    }
  }

  const handleToggleVisibility = async (skill, nextVisible) => {
    if (!skill?.id || busyById[skill.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [skill.id]: 'toggle' }))

    try {
      const updated = await toggleSkillVisibility(skill.id, nextVisible)
      setSkills((curr) =>
        curr.map((item) => (item.id === skill.id ? updated : item)),
      )
    } catch {
      setError(
        'Impossible de modifier la visibilité de la compétence. Veuillez réessayer.',
      )
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[skill.id]
        return next
      })
    }
  }

  const handleRequestDelete = (skill) => {
    if (!skill?.id) {
      setError('Identifiant de la compétence introuvable : suppression annulée.')
      return
    }

    setError('')
    setSkillToDelete(skill)
  }

  const handleCancelDelete = useCallback(() => {
    setSkillToDelete((current) => {
      if (current && busyById[current.id] === 'delete') {
        return current
      }
      return null
    })
  }, [busyById])

  const handleConfirmDelete = async () => {
    const skill = skillToDelete
    if (!skill?.id || busyById[skill.id]) return

    setError('')
    setBusyById((curr) => ({ ...curr, [skill.id]: 'delete' }))

    try {
      const deleted = await deleteSkill(skill.id)
      if (deleted?.id) {
        setSkills((curr) => curr.filter((item) => item.id !== deleted.id))
        if (editingSkill?.id === deleted.id) {
          setFormOpen(false)
          setEditingSkill(null)
        }
      }
      setSkillToDelete(null)
    } catch (err) {
      const details = err?.message ? ` (${err.message})` : ''
      setError(`Impossible de supprimer cette compétence${details}`)
      setSkillToDelete(null)
    } finally {
      setBusyById((curr) => {
        const next = { ...curr }
        delete next[skill.id]
        return next
      })
    }
  }

  const totalCount = skills.length
  const visibleCount = skills.filter((s) => Boolean(s.is_visible)).length
  const hiddenCount = totalCount - visibleCount
  const canCreate = !tableMissing && categories.length > 0

  return (
    <div className="admin-dashboard">
      <AdminTopbar activeSection="skills" onSignOutError={setError} />

      <main className="container admin-main">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Tableau de bord</p>
            <h1 className="admin-header__title">Gestion des compétences</h1>
            <p className="admin-header__summary">
              {totalCount === 0
                ? 'Aucune compétence enregistrée pour le moment.'
                : `${totalCount} ${totalCount > 1 ? 'compétences' : 'compétence'} au total · ${visibleCount} ${visibleCount > 1 ? 'visibles' : 'visible'} · ${hiddenCount} ${hiddenCount > 1 ? 'masquées' : 'masquée'}`}
            </p>
          </div>

          <div className="admin-header__actions">
            <button
              type="button"
              className="admin-action-btn"
              onClick={loadData}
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
              disabled={!canCreate}
            >
              <Plus size={16} aria-hidden="true" />
              <span>Nouvelle compétence</span>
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
            <Layers size={32} aria-hidden="true" />
            <h2>Tables Supabase non encore créées</h2>
            <p>
              Les tables <code>skills</code> et <code>skill_categories</code> ne
              sont pas encore présentes dans votre base Supabase. L'interface
              sera prête dès que la migration CMS aura été exécutée.
            </p>
          </div>
        )}

        {formOpen && (
          <AdminSkillForm
            key={editingSkill?.id ?? 'new-skill'}
            initialSkill={editingSkill}
            categories={categories}
            isSaving={savingForm}
            submitError={formError}
            onCancel={handleCloseForm}
            onSubmit={handleSubmitForm}
          />
        )}

        {loading ? (
          <div className="admin-state-box" role="status" aria-live="polite">
            <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
            <p>Chargement des compétences…</p>
          </div>
        ) : !tableMissing && skills.length === 0 ? (
          <div className="admin-state-box">
            <Layers size={32} aria-hidden="true" />
            <h2>Aucune compétence</h2>
            <p>
              {categories.length === 0
                ? 'Aucune catégorie de compétences disponible dans Supabase.'
                : 'Cliquez sur « Nouvelle compétence » pour ajouter votre première compétence.'}
            </p>
          </div>
        ) : !tableMissing ? (
          <section
            className="admin-messages-list"
            aria-label="Liste des compétences"
          >
            {skills.map((skill) => (
              <AdminSkillCard
                key={skill.id}
                skill={skill}
                onEdit={handleOpenEdit}
                onToggleVisibility={handleToggleVisibility}
                onDelete={handleRequestDelete}
                busyAction={busyById[skill.id]}
              />
            ))}
          </section>
        ) : null}
      </main>

      <ConfirmDeleteModal
        isOpen={Boolean(skillToDelete)}
        title="Supprimer cette compétence ?"
        description={
          skillToDelete ? (
            <>
              Voulez-vous vraiment supprimer la compétence{' '}
              <strong>« {skillToDelete.name} »</strong> ? Cette action est
              irréversible.
            </>
          ) : null
        }
        isDeleting={Boolean(
          skillToDelete && busyById[skillToDelete.id] === 'delete',
        )}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default AdminSkills
