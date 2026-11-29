import { useState } from 'react'
import { CircleAlert, LoaderCircle, Save, X } from 'lucide-react'
import Button from './Button'
import FormField from './FormField'
import {
  getSkillIconSrc,
  SKILL_ICON_OPTIONS,
  SKILL_STATUS_OPTIONS,
} from '../services/adminSkills'

function buildInitialState(skill, categories) {
  if (!skill) {
    return {
      name: '',
      category_id: categories[0]?.id ?? '',
      icon_key: '',
      status: 'active',
      sort_order: '0',
      is_visible: true,
    }
  }

  return {
    name: skill.name ?? '',
    category_id: skill.category_id ?? categories[0]?.id ?? '',
    icon_key: skill.icon_key ?? '',
    status: skill.status === 'learning' ? 'learning' : 'active',
    sort_order: String(skill.sort_order ?? 0),
    is_visible: skill.is_visible ?? true,
  }
}

function validateSkillForm(values) {
  const errors = {}
  const name = values.name.trim()
  const sortOrder = Number(values.sort_order)

  if (name.length < 1 || name.length > 80) {
    errors.name = 'Le nom doit contenir entre 1 et 80 caractères.'
  }

  if (!values.category_id) {
    errors.category_id = 'Veuillez sélectionner une catégorie.'
  }

  if (!['active', 'learning'].includes(values.status)) {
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

  return errors
}

function AdminSkillForm({
  initialSkill,
  categories,
  isSaving,
  submitError,
  onCancel,
  onSubmit,
}) {
  const isEditing = Boolean(initialSkill?.id)
  const [values, setValues] = useState(() =>
    buildInitialState(initialSkill, categories),
  )
  const [fieldErrors, setFieldErrors] = useState({})

  const handleFieldChange = (field) => (event) => {
    const nextValue =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value

    setValues((curr) => ({ ...curr, [field]: nextValue }))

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

    const errors = validateSkillForm(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    await onSubmit(values)
  }

  const selectedIconSrc = getSkillIconSrc(values.icon_key)

  return (
    <section
      className="admin-card admin-project-form-card"
      aria-label={
        isEditing ? 'Modifier une compétence' : 'Ajouter une compétence'
      }
    >
      <div className="admin-project-form__head">
        <div>
          <p className="eyebrow">
            {isEditing ? 'Modification' : 'Nouvelle compétence'}
          </p>
          <h2 className="admin-card__title">
            {isEditing
              ? `Modifier « ${initialSkill.name} »`
              : 'Ajouter une compétence'}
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
            id="skill-name"
            label="Nom de la compétence"
            type="text"
            value={values.name}
            onChange={handleFieldChange('name')}
            error={fieldErrors.name}
            placeholder="Ex. React"
            required
          />

          <div
            className={`field ${fieldErrors.category_id ? 'has-error' : ''}`}
          >
            <label className="field__label" htmlFor="skill-category">
              Catégorie
            </label>
            <select
              id="skill-category"
              className="field__control"
              value={values.category_id}
              onChange={handleFieldChange('category_id')}
              aria-invalid={fieldErrors.category_id ? 'true' : undefined}
              required
            >
              <option value="">Choisir une catégorie</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.title}
                </option>
              ))}
            </select>
            {fieldErrors.category_id && (
              <p className="field__error">{fieldErrors.category_id}</p>
            )}
          </div>
        </div>

        <div className="admin-form__grid admin-form__grid--three">
          <div className="field">
            <label className="field__label" htmlFor="skill-icon-key">
              Icône (optionnel)
            </label>
            <div className="admin-skill__icon-select-wrap">
              {selectedIconSrc && (
                <span className="admin-skill__icon-box" aria-hidden="true">
                  <img src={selectedIconSrc} alt="" />
                </span>
              )}
              <select
                id="skill-icon-key"
                className="field__control"
                value={values.icon_key}
                onChange={handleFieldChange('icon_key')}
              >
                <option value="">Aucune icône</option>
                {SKILL_ICON_OPTIONS.map((icon) => (
                  <option key={icon.key} value={icon.key}>
                    {icon.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={`field ${fieldErrors.status ? 'has-error' : ''}`}>
            <label className="field__label" htmlFor="skill-status">
              Statut
            </label>
            <select
              id="skill-status"
              className="field__control"
              value={values.status}
              onChange={handleFieldChange('status')}
              aria-invalid={fieldErrors.status ? 'true' : undefined}
            >
              {SKILL_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <p className="field__error">{fieldErrors.status}</p>
            )}
          </div>

          <FormField
            id="skill-sort-order"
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
          <span>Afficher cette compétence sur le portfolio public</span>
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
                    : 'Créer la compétence'}
                </span>
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default AdminSkillForm
