import { useState } from 'react'
import { CircleAlert, LoaderCircle, Save, X } from 'lucide-react'
import Button from './Button'
import FormField from './FormField'
import { parsePeriodLabel } from '../services/adminExperiences'

function buildInitialState(experience) {
  if (!experience) {
    return {
      role_title: '',
      organization: '',
      location: '',
      start_date: '',
      end_date: '',
      duration_label: '',
      is_current: false,
      description: '',
      sort_order: '0',
      is_visible: true,
    }
  }

  const parsedPeriod = parsePeriodLabel(
    experience.period_label,
    experience.is_current,
  )

  return {
    role_title: experience.role_title ?? '',
    organization: experience.organization ?? '',
    location: experience.location ?? '',
    start_date: parsedPeriod.start_date,
    end_date: parsedPeriod.end_date,
    duration_label: experience.duration_label ?? '',
    is_current: Boolean(experience.is_current),
    description: experience.description ?? '',
    sort_order: String(experience.sort_order ?? 0),
    is_visible: experience.is_visible ?? true,
  }
}

function validateExperienceForm(values) {
  const errors = {}
  const roleTitle = values.role_title.trim()
  const organization = values.organization.trim()
  const description = values.description.trim()
  const sortOrder = Number(values.sort_order)

  if (roleTitle.length < 2 || roleTitle.length > 140) {
    errors.role_title = 'Le poste doit contenir entre 2 et 140 caractères.'
  }

  if (organization.length < 2 || organization.length > 160) {
    errors.organization =
      "L'entreprise doit contenir entre 2 et 160 caractères."
  }

  if (description.length > 1000) {
    errors.description =
      'La description ne doit pas dépasser 1000 caractères.'
  }

  if (
    values.sort_order.trim() === '' ||
    !Number.isInteger(sortOrder) ||
    sortOrder < -9999 ||
    sortOrder > 9999
  ) {
    errors.sort_order = "L'ordre d'affichage doit être un entier."
  }

  return errors
}

function AdminExperienceForm({
  initialExperience,
  isSaving,
  submitError,
  onCancel,
  onSubmit,
}) {
  const isEditing = Boolean(initialExperience?.id)
  const [values, setValues] = useState(() =>
    buildInitialState(initialExperience),
  )
  const [fieldErrors, setFieldErrors] = useState({})

  const handleFieldChange = (field) => (event) => {
    const nextValue =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value

    setValues((curr) => {
      const updated = { ...curr, [field]: nextValue }
      if (field === 'is_current' && nextValue) {
        updated.end_date = ''
      }
      return updated
    })

    if (fieldErrors[field]) {
      setFieldErrors((curr) => {
        const next = { ...curr }
        delete next[field]
        return next
      })
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSaving) return

    const errors = validateExperienceForm(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    await onSubmit(values)
  }

  return (
    <section
      className="admin-card admin-project-form-card"
      aria-label={
        isEditing ? 'Modifier une expérience' : 'Ajouter une expérience'
      }
    >
      <div className="admin-project-form__head">
        <div>
          <p className="eyebrow">
            {isEditing ? 'Modification' : 'Nouvelle expérience'}
          </p>
          <h2 className="admin-card__title">
            {isEditing
              ? `Modifier « ${initialExperience.role_title} »`
              : 'Ajouter une expérience'}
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
        <div
          className="feedback feedback--error admin-project-form__alert"
          role="alert"
        >
          <CircleAlert size={18} aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-form__grid">
          <FormField
            id="exp-role-title"
            label="Poste"
            type="text"
            value={values.role_title}
            onChange={handleFieldChange('role_title')}
            error={fieldErrors.role_title}
            placeholder="Ex. Développeur Full-Stack"
            required
          />

          <FormField
            id="exp-organization"
            label="Entreprise / Organisation"
            type="text"
            value={values.organization}
            onChange={handleFieldChange('organization')}
            error={fieldErrors.organization}
            placeholder="Ex. ISEP de Diamniadio"
            required
          />
        </div>

        <div className="admin-form__grid">
          <FormField
            id="exp-location"
            label="Lieu (optionnel)"
            type="text"
            value={values.location}
            onChange={handleFieldChange('location')}
            placeholder="Ex. Dakar, Sénégal"
          />

          <FormField
            id="exp-duration"
            label="Durée affichée (optionnel)"
            type="text"
            value={values.duration_label}
            onChange={handleFieldChange('duration_label')}
            placeholder="Ex. 3 mois"
          />
        </div>

        <div className="admin-form__grid admin-form__grid--three">
          <FormField
            id="exp-start-date"
            label="Date de début (optionnel)"
            type="text"
            value={values.start_date}
            onChange={handleFieldChange('start_date')}
            placeholder="Ex. Janv. 2025"
          />

          <FormField
            id="exp-end-date"
            label="Date de fin"
            type="text"
            value={values.is_current ? 'Présent' : values.end_date}
            onChange={handleFieldChange('end_date')}
            disabled={values.is_current}
            placeholder="Ex. Mars 2025"
          />

          <FormField
            id="exp-sort-order"
            label="Ordre d'affichage"
            type="number"
            value={values.sort_order}
            onChange={handleFieldChange('sort_order')}
            error={fieldErrors.sort_order}
          />
        </div>

        <FormField
          id="exp-description"
          label="Description (optionnel)"
          as="textarea"
          value={values.description}
          onChange={handleFieldChange('description')}
          error={fieldErrors.description}
          hint="1000 caractères maximum."
          placeholder="Décrivez vos missions principales, réalisations et technologies utilisées…"
        />

        <div className="admin-experience__checkboxes">
          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={values.is_current}
              onChange={handleFieldChange('is_current')}
            />
            <span>Poste actuel</span>
          </label>

          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={values.is_visible}
              onChange={handleFieldChange('is_visible')}
            />
            <span>Afficher cette expérience sur le portfolio public</span>
          </label>
        </div>

        <div className="admin-project-form__actions">
          <button
            type="button"
            className="admin-action-btn"
            onClick={onCancel}
            disabled={isSaving}
          >
            Annuler
          </button>

          <Button type="submit" disabled={isSaving} aria-busy={isSaving}>
            {isSaving ? (
              <>
                <LoaderCircle
                  className="admin-spin"
                  size={16}
                  aria-hidden="true"
                />
                <span>Enregistrement…</span>
              </>
            ) : (
              <>
                <Save size={16} aria-hidden="true" />
                <span>
                  {isEditing
                    ? 'Enregistrer les modifications'
                    : "Créer l'expérience"}
                </span>
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default AdminExperienceForm
