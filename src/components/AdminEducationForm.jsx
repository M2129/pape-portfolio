import { useState } from 'react'
import { CircleAlert, LoaderCircle, Save, X } from 'lucide-react'
import Button from './Button'
import FormField from './FormField'
import {
  composeEducationTitle,
  parseEducationTitle,
  parsePeriodLabel,
} from '../services/adminEducations'

function buildInitialState(education) {
  if (!education) {
    return {
      degree: '',
      field_of_study: '',
      institution: '',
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

  const parsedTitle = parseEducationTitle(education.title)
  const parsedPeriod = parsePeriodLabel(education.period_label)

  return {
    degree: parsedTitle.degree,
    field_of_study: parsedTitle.field_of_study,
    institution: education.institution ?? '',
    location: education.location ?? '',
    start_date: parsedPeriod.start_date,
    end_date: parsedPeriod.end_date,
    duration_label: education.duration_label ?? '',
    is_current: parsedPeriod.inferred_current,
    description: education.description ?? '',
    sort_order: String(education.sort_order ?? 0),
    is_visible: education.is_visible ?? true,
  }
}

function validateEducationForm(values) {
  const errors = {}
  const degree = values.degree.trim()
  const fullTitle = composeEducationTitle(values.degree, values.field_of_study)
  const institution = values.institution.trim()
  const description = values.description.trim()
  const sortOrder = Number(values.sort_order)

  if (degree.length < 2) {
    errors.degree = 'Le diplôme ou titre doit contenir au moins 2 caractères.'
  } else if (fullTitle.length > 140) {
    errors.field_of_study =
      'Le diplôme et le domaine combinés ne doivent pas dépasser 140 caractères.'
  }

  if (institution.length < 2 || institution.length > 160) {
    errors.institution =
      "L'établissement doit contenir entre 2 et 160 caractères."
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

function AdminEducationForm({
  initialEducation,
  isSaving,
  submitError,
  onCancel,
  onSubmit,
}) {
  const isEditing = Boolean(initialEducation?.id)
  const [values, setValues] = useState(() =>
    buildInitialState(initialEducation),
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

    const errors = validateEducationForm(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    await onSubmit(values)
  }

  return (
    <section
      className="admin-card admin-project-form-card"
      aria-label={
        isEditing ? 'Modifier une formation' : 'Ajouter une formation'
      }
    >
      <div className="admin-project-form__head">
        <div>
          <p className="eyebrow">
            {isEditing ? 'Modification' : 'Nouvelle formation'}
          </p>
          <h2 className="admin-card__title">
            {isEditing
              ? `Modifier « ${initialEducation.title} »`
              : 'Ajouter une formation'}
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
            id="edu-degree"
            label="Diplôme / Titre"
            type="text"
            value={values.degree}
            onChange={handleFieldChange('degree')}
            error={fieldErrors.degree}
            placeholder="Ex. Licence 2 BCGS"
            required
          />

          <FormField
            id="edu-field"
            label="Domaine d'études (optionnel)"
            type="text"
            value={values.field_of_study}
            onChange={handleFieldChange('field_of_study')}
            error={fieldErrors.field_of_study}
            placeholder="Ex. Développement Web"
          />
        </div>

        <div className="admin-form__grid">
          <FormField
            id="edu-institution"
            label="Établissement"
            type="text"
            value={values.institution}
            onChange={handleFieldChange('institution')}
            error={fieldErrors.institution}
            placeholder="Ex. Université Cheikh Anta Diop de Dakar"
            required
          />

          <FormField
            id="edu-location"
            label="Lieu (optionnel)"
            type="text"
            value={values.location}
            onChange={handleFieldChange('location')}
            placeholder="Ex. Dakar, Sénégal"
          />
        </div>

        <div className="admin-form__grid admin-form__grid--three">
          <FormField
            id="edu-start-date"
            label="Date de début (optionnel)"
            type="text"
            value={values.start_date}
            onChange={handleFieldChange('start_date')}
            placeholder="Ex. Oct. 2024"
          />

          <FormField
            id="edu-end-date"
            label="Date de fin"
            type="text"
            value={values.is_current ? 'En cours' : values.end_date}
            onChange={handleFieldChange('end_date')}
            disabled={values.is_current}
            placeholder="Ex. Juil. 2025"
          />

          <FormField
            id="edu-sort-order"
            label="Ordre d'affichage"
            type="number"
            value={values.sort_order}
            onChange={handleFieldChange('sort_order')}
            error={fieldErrors.sort_order}
          />
        </div>

        <FormField
          id="edu-duration"
          label="Durée affichée (optionnel)"
          type="text"
          value={values.duration_label}
          onChange={handleFieldChange('duration_label')}
          placeholder="Ex. 10 mois"
        />

        <FormField
          id="edu-description"
          label="Description (optionnel)"
          as="textarea"
          value={values.description}
          onChange={handleFieldChange('description')}
          error={fieldErrors.description}
          hint="1000 caractères maximum."
          placeholder="Décrivez le programme, les acquis principaux ou les projets réalisés…"
        />

        <div className="admin-experience__checkboxes">
          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={values.is_current}
              onChange={handleFieldChange('is_current')}
            />
            <span>Formation en cours</span>
          </label>

          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={values.is_visible}
              onChange={handleFieldChange('is_visible')}
            />
            <span>Afficher cette formation sur le portfolio public</span>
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
                    : 'Créer la formation'}
                </span>
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default AdminEducationForm
