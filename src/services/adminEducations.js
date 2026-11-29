import { supabase } from '../lib/supabase'
import { composePeriodLabel, parsePeriodLabel } from '../utils/periodLabel'

export function isMissingEducationsTableError(error) {
  if (!error) return false
  if (error.code === '42P01' || error.code === 'PGRST205') return true

  const message = String(error.message || '').toLowerCase()
  return (
    message.includes('could not find the table') ||
    message.includes('does not exist')
  )
}

export function composeEducationTitle(degree, fieldOfStudy) {
  const cleanDegree = String(degree || '').trim()
  const cleanField = String(fieldOfStudy || '').trim()

  if (cleanDegree && cleanField) {
    return `${cleanDegree} — ${cleanField}`
  }

  return cleanDegree || cleanField
}

export function parseEducationTitle(title) {
  const raw = String(title || '').trim()
  if (!raw) {
    return { degree: '', field_of_study: '' }
  }

  const separatorIndex = raw.indexOf(' — ')
  if (separatorIndex !== -1) {
    return {
      degree: raw.slice(0, separatorIndex).trim(),
      field_of_study: raw.slice(separatorIndex + 3).trim(),
    }
  }

  return { degree: raw, field_of_study: '' }
}

export { parsePeriodLabel }

function normalizeNullableText(value) {
  const trimmed = String(value || '').trim()
  return trimmed ? trimmed : null
}

function buildEducationPayload(input) {
  const parsedSort = Number.parseInt(input.sort_order, 10)
  const isCurrent = Boolean(input.is_current)

  return {
    title: composeEducationTitle(input.degree, input.field_of_study),
    institution: String(input.institution || '').trim(),
    location: normalizeNullableText(input.location),
    duration_label: normalizeNullableText(input.duration_label),
    period_label: composePeriodLabel(
      input.start_date,
      input.end_date,
      isCurrent,
      'En cours',
    ),
    description: normalizeNullableText(input.description),
    sort_order: Number.isNaN(parsedSort) ? 0 : parsedSort,
    is_visible: Boolean(input.is_visible),
  }
}

function formatSupabaseEducationError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)

  if (isMissingEducationsTableError(error)) {
    const missingError = new Error(
      "La table CMS `educations` n'existe pas encore dans Supabase.",
    )
    missingError.code = 'TABLE_NOT_FOUND'
    return missingError
  }

  if (error.code === '23514') {
    const checkError = new Error(
      'Certains champs ne respectent pas les contraintes attendues (longueur du diplôme, de l’établissement ou de la description).',
    )
    checkError.code = error.code
    return checkError
  }

  return error
}

// Récupère toutes les formations (visibles et masquées), triées par ordre d'affichage puis date.
export async function fetchAdminEducations() {
  const { data, error } = await supabase
    .from('educations')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    throw formatSupabaseEducationError(
      error,
      'Impossible de charger les formations.',
    )
  }

  return data ?? []
}

// Crée une nouvelle formation et retourne la ligne insérée.
export async function createEducation(input) {
  const payload = buildEducationPayload(input)

  const { data, error } = await supabase
    .from('educations')
    .insert(payload)
    .select()
    .single()

  if (error) {
    throw formatSupabaseEducationError(
      error,
      'Impossible de créer la formation.',
    )
  }

  return data
}

// Met à jour une formation existante et retourne la ligne mise à jour.
export async function updateEducation(id, input) {
  if (!id) {
    throw new Error('Identifiant de la formation manquant.')
  }

  const payload = buildEducationPayload(input)

  const { data, error } = await supabase
    .from('educations')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw formatSupabaseEducationError(
      error,
      'Impossible de mettre à jour la formation.',
    )
  }

  return data
}

// Affiche ou masque une formation sur le portfolio public via `is_visible`.
export async function toggleEducationVisibility(id, nextVisible) {
  if (!id) {
    throw new Error('Identifiant de la formation manquant.')
  }

  const { data, error } = await supabase
    .from('educations')
    .update({ is_visible: Boolean(nextVisible) })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw formatSupabaseEducationError(
      error,
      'Impossible de modifier la visibilité de la formation.',
    )
  }

  return data
}

// Supprime définitivement une formation et vérifie qu'une ligne a bien été supprimée.
export async function deleteEducation(id) {
  if (!id) {
    const missingIdError = new Error(
      "Identifiant de la formation manquant : impossible d'exécuter la suppression.",
    )
    missingIdError.code = 'MISSING_EDUCATION_ID'
    throw missingIdError
  }

  const { data, error } = await supabase
    .from('educations')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    throw formatSupabaseEducationError(
      error,
      'Impossible de supprimer cette formation.',
    )
  }

  if (!Array.isArray(data) || data.length === 0) {
    const noRowError = new Error(
      "Aucune ligne n'a été supprimée. Vérifiez vos permissions administrateur sur educations.",
    )
    noRowError.code = 'DELETE_NO_ROWS'
    throw noRowError
  }

  return data[0]
}
