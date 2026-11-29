import { useEffect, useRef, useState } from 'react'
import { CircleAlert, Image as ImageIcon, LoaderCircle, Save, Trash2, X } from 'lucide-react'
import Button from './Button'
import FormField from './FormField'
import { formatFileSize } from '../services/adminProfile'
import {
  PROJECT_STATUS_OPTIONS,
  slugifyProjectName,
  validateProjectImageFile,
} from '../services/adminProjects'

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const HTTP_URL_REGEX = /^https?:\/\/[^\s]+$/

function buildInitialState(project) {
  if (!project) {
    return {
      name: '',
      slug: '',
      description: '',
      technologies: '',
      status: '',
      sort_order: '0',
      demo_url: '',
      repo_url: '',
      is_visible: true,
    }
  }

  return {
    name: project.name ?? '',
    slug: project.slug ?? '',
    description: project.description ?? '',
    technologies: Array.isArray(project.technologies)
      ? project.technologies.join(', ')
      : '',
    status: project.status ?? '',
    sort_order: String(project.sort_order ?? 0),
    demo_url: project.demo_url ?? '',
    repo_url: project.repo_url ?? '',
    is_visible: project.is_visible ?? true,
  }
}

function validateProjectForm(values) {
  const errors = {}
  const name = values.name.trim()
  const slug = values.slug.trim().toLowerCase()
  const description = values.description.trim()
  const demoUrl = values.demo_url.trim()
  const repoUrl = values.repo_url.trim()
  const sortOrder = Number(values.sort_order)

  if (name.length < 2 || name.length > 120) {
    errors.name = 'Le nom doit contenir entre 2 et 120 caractères.'
  }

  if (slug.length < 2 || slug.length > 100 || !SLUG_REGEX.test(slug)) {
    errors.slug =
      'Le slug doit contenir 2 à 100 caractères (lettres minuscules, chiffres et tirets).'
  }

  if (description.length < 10 || description.length > 1200) {
    errors.description =
      'La description doit contenir entre 10 et 1200 caractères.'
  }

  if (
    values.status &&
    !PROJECT_STATUS_OPTIONS.includes(values.status)
  ) {
    errors.status = 'Statut invalide.'
  }

  if (
    values.sort_order.trim() === '' ||
    !Number.isInteger(sortOrder) ||
    sortOrder < -9999 ||
    sortOrder > 9999
  ) {
    errors.sort_order = "L'ordre d'affichage doit être un entier."
  }

  if (demoUrl && !HTTP_URL_REGEX.test(demoUrl)) {
    errors.demo_url = "L'URL de démo doit commencer par http:// ou https://."
  }

  if (repoUrl && !HTTP_URL_REGEX.test(repoUrl)) {
    errors.repo_url =
      'Le lien du code source doit commencer par http:// ou https://.'
  }

  return errors
}

function AdminProjectForm({
  initialProject,
  isSaving,
  submitError,
  onCancel,
  onSubmit,
  onRequestRemoveImage,
}) {
  const isEditing = Boolean(initialProject?.id)
  const fileInputRef = useRef(null)
  const [values, setValues] = useState(() => buildInitialState(initialProject))
  const [slugTouched, setSlugTouched] = useState(isEditing)
  const [fieldErrors, setFieldErrors] = useState({})
  const [selectedFile, setSelectedFile] = useState(null)
  const [localPreviewUrl, setLocalPreviewUrl] = useState('')
  const [imageError, setImageError] = useState('')

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl)
      }
    }
  }, [localPreviewUrl])

  const handleFieldChange = (field) => (event) => {
    const nextValue =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value

    setValues((curr) => {
      const updated = { ...curr, [field]: nextValue }
      if (field === 'name' && !slugTouched) {
        updated.slug = slugifyProjectName(nextValue)
      }
      return updated
    })

    if (field === 'slug') {
      setSlugTouched(true)
    }

    if (fieldErrors[field]) {
      setFieldErrors((curr) => {
        const next = { ...curr }
        delete next[field]
        return next
      })
    }
  }

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null
    if (!file) {
      setSelectedFile(null)
      setLocalPreviewUrl('')
      setImageError('')
      return
    }

    const validationMessage = validateProjectImageFile(file)
    if (validationMessage) {
      setSelectedFile(null)
      setLocalPreviewUrl('')
      setImageError(validationMessage)
      event.target.value = ''
      return
    }

    setImageError('')
    setSelectedFile(file)
    setLocalPreviewUrl(URL.createObjectURL(file))
  }

  const handleClearSelectedFile = () => {
    setSelectedFile(null)
    setLocalPreviewUrl('')
    setImageError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSaving) return

    const errors = validateProjectForm(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0 || imageError) return

    await onSubmit(values, selectedFile)
  }

  const previewUrl = localPreviewUrl || initialProject?.coverUrl || ''

  return (
    <section
      className="admin-card admin-project-form-card"
      aria-label={isEditing ? 'Modifier un projet' : 'Ajouter un projet'}
    >
      <div className="admin-project-form__head">
        <div>
          <p className="eyebrow">
            {isEditing ? 'Modification' : 'Nouveau projet'}
          </p>
          <h2 className="admin-card__title">
            {isEditing ? `Modifier « ${initialProject.name} »` : 'Ajouter un projet'}
          </h2>
        </div>

        <button
          type="button"
          className="admin-action-btn"
          onClick={onCancel}
          disabled={isSaving}
        >
          <X size={16} aria-hidden="true" />
          <span>Fermer</span>
        </button>
      </div>

      {submitError && (
        <div className="feedback feedback--error admin-project-form__alert" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-form__grid">
          <FormField
            id="project-name"
            label="Nom du projet"
            type="text"
            value={values.name}
            onChange={handleFieldChange('name')}
            error={fieldErrors.name}
            placeholder="Ex. Rose Pay"
            required
          />

          <FormField
            id="project-slug"
            label="Slug"
            type="text"
            value={values.slug}
            onChange={handleFieldChange('slug')}
            error={fieldErrors.slug}
            hint="Identifiant URL unique (ex. rose-pay)."
            placeholder="ex-rose-pay"
            required
          />
        </div>

        <FormField
          id="project-description"
          label="Description"
          as="textarea"
          value={values.description}
          onChange={handleFieldChange('description')}
          error={fieldErrors.description}
          hint="Entre 10 et 1200 caractères."
          placeholder="Décrivez brièvement le projet, son objectif et son fonctionnement…"
          required
        />

        <div className={`field ${imageError ? 'has-error' : ''}`}>
          <label className="field__label" htmlFor="project-cover-input">
            Image du projet (optionnel)
          </label>
          <input
            ref={fileInputRef}
            id="project-cover-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            className="field__control admin-cv__file-input"
            onChange={handleImageChange}
            disabled={isSaving}
            aria-invalid={imageError ? 'true' : undefined}
          />
          <p className="field__hint">
            Formats JPEG, PNG ou WebP · 5 Mo maximum.
            {selectedFile && !imageError && (
              <>
                {' '}
                Sélection : <strong>{selectedFile.name}</strong> (
                {formatFileSize(selectedFile.size)})
              </>
            )}
          </p>
          {imageError && <p className="field__error">{imageError}</p>}

          {previewUrl && (
            <div className="admin-project-form__preview-wrap">
              <div className="admin-project-form__preview">
                <img
                  src={previewUrl}
                  alt={`Aperçu de ${values.name || 'projet'}`}
                />
              </div>

              <div className="admin-project-form__preview-actions">
                {selectedFile ? (
                  <button
                    type="button"
                    className="admin-action-btn"
                    onClick={handleClearSelectedFile}
                    disabled={isSaving}
                  >
                    <X size={16} aria-hidden="true" />
                    <span>Annuler la sélection</span>
                  </button>
                ) : (
                  isEditing &&
                  initialProject?.cover_media_id && (
                    <button
                      type="button"
                      className="admin-action-btn admin-action-btn--danger"
                      onClick={() => onRequestRemoveImage?.(initialProject)}
                      disabled={isSaving}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span>Retirer l&apos;image</span>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {!previewUrl && (
            <p className="field__hint admin-project-form__no-image">
              <ImageIcon size={14} aria-hidden="true" />
              <span>Aucune image sélectionnée (aperçu par défaut sur le site).</span>
            </p>
          )}
        </div>

        <div className="admin-form__grid">
          <FormField
            id="project-technologies"
            label="Technologies"
            type="text"
            value={values.technologies}
            onChange={handleFieldChange('technologies')}
            error={fieldErrors.technologies}
            hint="Séparées par des virgules (ex. React, Node.js, PostgreSQL)."
            placeholder="Laravel, Vue.js, Docker"
          />

          <div className={`field ${fieldErrors.status ? 'has-error' : ''}`}>
            <label className="field__label" htmlFor="project-status">
              Statut
            </label>
            <select
              id="project-status"
              className="field__control"
              value={values.status}
              onChange={handleFieldChange('status')}
              aria-invalid={fieldErrors.status ? 'true' : undefined}
            >
              <option value="">Aucun statut</option>
              {PROJECT_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <p className="field__error">{fieldErrors.status}</p>
            )}
          </div>
        </div>

        <div className="admin-form__grid admin-form__grid--three">
          <FormField
            id="project-demo-url"
            label="Lien démo (optionnel)"
            type="url"
            value={values.demo_url}
            onChange={handleFieldChange('demo_url')}
            error={fieldErrors.demo_url}
            placeholder="https://exemple.com"
          />

          <FormField
            id="project-repo-url"
            label="Lien code source (optionnel)"
            type="url"
            value={values.repo_url}
            onChange={handleFieldChange('repo_url')}
            error={fieldErrors.repo_url}
            placeholder="https://github.com/..."
          />

          <FormField
            id="project-sort-order"
            label="Ordre d'affichage"
            type="number"
            value={values.sort_order}
            onChange={handleFieldChange('sort_order')}
            error={fieldErrors.sort_order}
          />
        </div>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={values.is_visible}
            onChange={handleFieldChange('is_visible')}
          />
          <span>Publier ce projet sur le portfolio public</span>
        </label>

        <div className="admin-project-form__actions">
          <button
            type="button"
            className="admin-action-btn"
            onClick={onCancel}
            disabled={isSaving}
          >
            Annuler
          </button>

          <Button
            type="submit"
            disabled={isSaving}
            aria-busy={isSaving}
          >
            {isSaving ? (
              <>
                <LoaderCircle className="admin-spin" size={16} aria-hidden="true" />
                <span>Enregistrement…</span>
              </>
            ) : (
              <>
                <Save size={16} aria-hidden="true" />
                <span>
                  {isEditing ? 'Enregistrer les modifications' : 'Créer le projet'}
                </span>
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default AdminProjectForm
