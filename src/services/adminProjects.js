import { supabase } from '../lib/supabase'
import {
  getProfilePhotoPublicUrl,
  MEDIA_BUCKET_ID,
  validateProfilePhotoFile,
} from './adminProfile'

export const PROJECT_STATUS_OPTIONS = [
  'En cours',
  'Terminé',
  'Prototype',
  'En pause',
]

export const validateProjectImageFile = validateProfilePhotoFile

const MEDIA_PUBLIC_COLUMNS =
  'id, bucket_id, storage_path, alt_text, file_name, mime_type'

const PROJECT_WITH_COVER_SELECT =
  '*, cover_media:media_assets(id, bucket_id, storage_path, alt_text, file_name, mime_type)'

export function slugifyProjectName(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
}

function normalizeNullableUrl(value) {
  const trimmed = String(value || '').trim()
  return trimmed ? trimmed : null
}

function normalizeTechnologies(technologies) {
  if (Array.isArray(technologies)) {
    return Array.from(
      new Set(
        technologies
          .map((item) => String(item).trim())
          .filter(Boolean),
      ),
    )
  }

  return Array.from(
    new Set(
      String(technologies || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  )
}

function enrichProjectWithCoverUrl(project) {
  if (!project) return project
  const storagePath = project.cover_media?.storage_path
  return {
    ...project,
    coverUrl: storagePath ? getProfilePhotoPublicUrl(storagePath) : null,
  }
}

function buildSafeProjectImagePath(slug, file) {
  const extFromMime = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }[file.type]

  const extFromName = String(file.name || '')
    .split('.')
    .pop()
    ?.toLowerCase()

  const ext = extFromMime || (extFromName === 'jpeg' ? 'jpg' : extFromName) || 'jpg'
  const cleanSlug = slugifyProjectName(slug) || 'project'
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return `projects/${cleanSlug}-${uniqueSuffix}.${ext}`
}

async function uploadProjectCoverAsset(file, projectName, projectSlug) {
  const validationError = validateProjectImageFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const storagePath = buildSafeProjectImagePath(projectSlug || projectName, file)
  const cleanFileName = String(file.name || 'project-cover.jpg')
    .trim()
    .slice(0, 255)
  const contentType = file.type || 'image/jpeg'

  const { data: pendingAsset, error: insertError } = await supabase
    .from('media_assets')
    .insert({
      bucket_id: MEDIA_BUCKET_ID,
      storage_path: storagePath,
      file_name: cleanFileName,
      alt_text: `Capture du projet ${String(projectName || '').trim()}`.slice(0, 300),
      mime_type: contentType,
      size_bytes: file.size,
      status: 'pending_upload',
    })
    .select(MEDIA_PUBLIC_COLUMNS)
    .single()

  if (insertError) {
    throw insertError
  }

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET_ID)
    .upload(storagePath, file, {
      contentType,
      upsert: false,
    })

  if (uploadError) {
    await supabase
      .from('media_assets')
      .update({
        status: 'failed',
        last_error: String(uploadError.message || 'Erreur upload Storage').slice(0, 300),
      })
      .eq('id', pendingAsset.id)

    throw uploadError
  }

  const { data: activeAsset, error: activateError } = await supabase
    .from('media_assets')
    .update({ status: 'active' })
    .eq('id', pendingAsset.id)
    .select(MEDIA_PUBLIC_COLUMNS)
    .single()

  if (activateError) {
    throw activateError
  }

  return activeAsset
}

async function cleanupMediaAsset(mediaAsset) {
  if (!mediaAsset?.id) return

  await supabase
    .from('media_assets')
    .update({ status: 'pending_delete' })
    .eq('id', mediaAsset.id)

  if (mediaAsset.storage_path) {
    await supabase.storage
      .from(MEDIA_BUCKET_ID)
      .remove([mediaAsset.storage_path])
  }

  await supabase.from('media_assets').delete().eq('id', mediaAsset.id)
}

function buildProjectPayload(input, coverMediaId) {
  const parsedSort = Number.parseInt(input.sort_order, 10)

  const payload = {
    name: String(input.name || '').trim(),
    slug: String(input.slug || '').trim().toLowerCase(),
    description: String(input.description || '').trim(),
    technologies: normalizeTechnologies(input.technologies),
    status: input.status ? String(input.status).trim() : null,
    demo_url: normalizeNullableUrl(input.demo_url),
    repo_url: normalizeNullableUrl(input.repo_url),
    sort_order: Number.isNaN(parsedSort) ? 0 : parsedSort,
    is_visible: Boolean(input.is_visible),
  }

  if (coverMediaId !== undefined) {
    payload.cover_media_id = coverMediaId
  }

  return payload
}

function formatSupabaseProjectError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)

  if (error.code === '23505') {
    const duplicateError = new Error(
      'Un projet utilise déjà ce slug. Choisissez un identifiant unique.',
    )
    duplicateError.code = error.code
    return duplicateError
  }

  if (error.code === '23514') {
    const checkError = new Error(
      'Certains champs ne respectent pas les contraintes attendues (slug, longueur ou URL).',
    )
    checkError.code = error.code
    return checkError
  }

  return error
}

// Récupère tous les projets (publiés et brouillons), triés par ordre d'affichage puis date.
export async function fetchAdminProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_WITH_COVER_SELECT)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return (data ?? []).map(enrichProjectWithCoverUrl)
}

// Crée un nouveau projet (avec image optionnelle) et retourne la ligne insérée.
export async function createProject(input, imageFile = null) {
  let uploadedAsset = null
  if (imageFile) {
    uploadedAsset = await uploadProjectCoverAsset(
      imageFile,
      input.name,
      input.slug,
    )
  }

  const payload = buildProjectPayload(
    input,
    uploadedAsset ? uploadedAsset.id : null,
  )

  const { data, error } = await supabase
    .from('projects')
    .insert(payload)
    .select(PROJECT_WITH_COVER_SELECT)
    .single()

  if (error) {
    if (uploadedAsset) {
      await cleanupMediaAsset(uploadedAsset).catch(() => {})
    }
    throw formatSupabaseProjectError(error, 'Impossible de créer le projet.')
  }

  return enrichProjectWithCoverUrl(data)
}

// Met à jour un projet existant (avec remplacement d'image optionnel) et retourne la ligne mise à jour.
export async function updateProject(
  id,
  input,
  imageFile = null,
  previousCoverMedia = null,
) {
  if (!id) {
    throw new Error('Identifiant du projet manquant.')
  }

  let uploadedAsset = null
  if (imageFile) {
    uploadedAsset = await uploadProjectCoverAsset(
      imageFile,
      input.name,
      input.slug,
    )
  }

  const payload = buildProjectPayload(
    input,
    uploadedAsset ? uploadedAsset.id : undefined,
  )

  const { data, error } = await supabase
    .from('projects')
    .update(payload)
    .eq('id', id)
    .select(PROJECT_WITH_COVER_SELECT)
    .single()

  if (error) {
    if (uploadedAsset) {
      await cleanupMediaAsset(uploadedAsset).catch(() => {})
    }
    throw formatSupabaseProjectError(
      error,
      'Impossible de mettre à jour le projet.',
    )
  }

  if (
    uploadedAsset &&
    previousCoverMedia?.id &&
    previousCoverMedia.id !== uploadedAsset.id
  ) {
    await cleanupMediaAsset(previousCoverMedia).catch(() => {})
  }

  return enrichProjectWithCoverUrl(data)
}

// Détache et supprime l'image de couverture d'un projet existant.
export async function removeProjectCoverImage(project) {
  if (!project?.id || !project?.cover_media_id) {
    throw new Error('Aucune image associée à ce projet.')
  }

  const mediaId = project.cover_media_id
  const mediaAsset = project.cover_media ?? { id: mediaId }

  const { error: detachError } = await supabase.rpc('detach_media_references', {
    p_media_id: mediaId,
  })

  if (detachError) {
    throw detachError
  }

  await cleanupMediaAsset(mediaAsset)

  const { data, error: fetchError } = await supabase
    .from('projects')
    .select(PROJECT_WITH_COVER_SELECT)
    .eq('id', project.id)
    .single()

  if (fetchError) {
    throw fetchError
  }

  return enrichProjectWithCoverUrl(data)
}

// Publie ou dépublie un projet via la colonne `is_visible`.
export async function toggleProjectVisibility(id, nextVisible) {
  if (!id) {
    throw new Error('Identifiant du projet manquant.')
  }

  const { data, error } = await supabase
    .from('projects')
    .update({ is_visible: Boolean(nextVisible) })
    .eq('id', id)
    .select(PROJECT_WITH_COVER_SELECT)
    .single()

  if (error) {
    throw error
  }

  return enrichProjectWithCoverUrl(data)
}

// Supprime définitivement un projet (et nettoie son éventuelle image associée).
export async function deleteProject(id, coverMedia = null) {
  if (!id) {
    const missingIdError = new Error(
      "Identifiant du projet manquant : impossible d'exécuter la suppression.",
    )
    missingIdError.code = 'MISSING_PROJECT_ID'
    throw missingIdError
  }

  const { data, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    throw error
  }

  if (!Array.isArray(data) || data.length === 0) {
    const noRowError = new Error(
      "Aucune ligne n'a été supprimée. Vérifiez vos permissions administrateur sur projects.",
    )
    noRowError.code = 'DELETE_NO_ROWS'
    throw noRowError
  }

  if (coverMedia?.id) {
    await cleanupMediaAsset(coverMedia).catch(() => {})
  }

  return data[0]
}
