import { supabase } from '../lib/supabase'
import { composePeriodLabel, parsePeriodLabel } from '../utils/periodLabel'

export { composePeriodLabel, parsePeriodLabel }

export function isMissingExperiencesTableError(error) {
  if (!error) return false
  if (error.code === '42P01' || error.code === 'PGRST205') return true

  const message = String(error.message || '').toLowerCase()
  return (
    message.includes('could not find the table') ||
    message.includes('does not exist')
  )
}

function normalizeNullableText(value) {
  const trimmed = String(value || '').trim()
  return trimmed ? trimmed : null
}

function buildExperiencePayload(input) {
  const parsedSort = Number.parseInt(input.sort_order, 10)
  const isCurrent = Boolean(input.is_current)

  return {
    role_title: String(input.role_title || '').trim(),
    organization: String(input.organization || '').trim(),
    location: normalizeNullableText(input.location),
    duration_label: normalizeNullableText(input.duration_label),
    period_label: composePeriodLabel(
      input.start_date,
      input.end_date,
      isCurrent,
    ),
    is_current: isCurrent,
    description: normalizeNullableText(input.description),
    sort_order: Number.isNaN(parsedSort) ? 0 : parsedSort,
    is_visible: Boolean(input.is_visible),
  }
}

function formatSupabaseExperienceError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)

  if (isMissingExperiencesTableError(error)) {
    const missingError = new Error(
      "La table CMS `experiences` n'existe pas encore dans Supabase.",
    )
    missingError.code = 'TABLE_NOT_FOUND'
    return missingError
  }

  if (error.code === '23514') {
    const checkError = new Error(
      'Certains champs ne respectent pas les contraintes attendues (longueur du poste, de l’entreprise ou de la description).',
    )
    checkError.code = error.code
    return checkError
  }

  return error
}

// Récupère toutes les expériences (visibles et masquées), triées par ordre d'affichage puis date.
export async function fetchAdminExperiences() {
  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    throw formatSupabaseExperienceError(
      error,
      'Impossible de charger les expériences.',
    )
  }

  return data ?? []
}

// Crée une nouvelle expérience et retourne la ligne insérée.
export async function createExperience(input) {
  const payload = buildExperiencePayload(input)

  const { data, error } = await supabase
    .from('experiences')
    .insert(payload)
    .select()
    .single()

  if (error) {
    throw formatSupabaseExperienceError(
      error,
      "Impossible de créer l'expérience.",
    )
  }

  return data
}

// Met à jour une expérience existante et retourne la ligne mise à jour.
export async function updateExperience(id, input) {
  if (!id) {
    throw new Error("Identifiant de l'expérience manquant.")
  }

  const payload = buildExperiencePayload(input)

  const { data, error } = await supabase
    .from('experiences')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw formatSupabaseExperienceError(
      error,
      "Impossible de mettre à jour l'expérience.",
    )
  }

  return data
}

// Affiche ou masque une expérience sur le portfolio public via `is_visible`.
export async function toggleExperienceVisibility(id, nextVisible) {
  if (!id) {
    throw new Error("Identifiant de l'expérience manquant.")
  }

  const { data, error } = await supabase
    .from('experiences')
    .update({ is_visible: Boolean(nextVisible) })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw formatSupabaseExperienceError(
      error,
      "Impossible de modifier la visibilité de l'expérience.",
    )
  }

  return data
}

// Supprime définitivement une expérience et vérifie qu'une ligne a bien été supprimée.
export async function deleteExperience(id) {
  if (!id) {
    const missingIdError = new Error(
      "Identifiant de l'expérience manquant : impossible d'exécuter la suppression.",
    )
    missingIdError.code = 'MISSING_EXPERIENCE_ID'
    throw missingIdError
  }

  const { data, error } = await supabase
    .from('experiences')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    throw formatSupabaseExperienceError(
      error,
      'Impossible de supprimer cette expérience.',
    )
  }

  if (!Array.isArray(data) || data.length === 0) {
    const noRowError = new Error(
      "Aucune ligne n'a été supprimée. Vérifiez vos permissions administrateur sur experiences.",
    )
    noRowError.code = 'DELETE_NO_ROWS'
    throw noRowError
  }

  return data[0]
}
