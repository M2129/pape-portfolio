import { aboutInterests, aboutParagraphs, aboutStats } from '../data/about'
import { site } from '../data/site'
import { supabase } from '../lib/supabase'
import { formatFileSize } from './adminCv'

export const MEDIA_BUCKET_ID = 'portfolio-media'
export const PROFILE_PHOTO_MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 Mo (5 242 880 octets)
export const PROFILE_PHOTO_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const MEDIA_PUBLIC_COLUMNS =
  'id, bucket_id, storage_path, alt_text, file_name, mime_type'

export { formatFileSize }

export function isMissingProfileInfrastructureError(error) {
  if (!error) return false
  if (error.code === '42P01' || error.code === 'PGRST205') return true

  const message = String(error.message || '').toLowerCase()
  return (
    message.includes('could not find the table') ||
    message.includes('does not exist') ||
    message.includes('bucket not found')
  )
}

export function validateProfilePhotoFile(file) {
  if (!file) {
    return 'Veuillez sélectionner une image (JPEG, PNG ou WebP).'
  }

  const fileName = String(file.name || '').toLowerCase()
  const hasValidExt = /\.(jpe?g|png|webp)$/i.test(fileName)
  const hasValidMime = PROFILE_PHOTO_ALLOWED_MIME_TYPES.includes(file.type)

  if (!hasValidMime && !hasValidExt) {
    return 'Format invalide : seuls les formats JPEG, PNG et WebP sont autorisés.'
  }

  if (file.type && !hasValidMime) {
    return 'Type MIME invalide : veuillez choisir une image JPEG, PNG ou WebP.'
  }

  if (file.size <= 0) {
    return 'Le fichier sélectionné est vide.'
  }

  if (file.size > PROFILE_PHOTO_MAX_SIZE_BYTES) {
    return 'La photo dépasse la taille maximale autorisée de 5 Mo.'
  }

  return ''
}

export function getProfilePhotoPublicUrl(storagePath) {
  if (!storagePath) return null
  const { data } = supabase.storage
    .from(MEDIA_BUCKET_ID)
    .getPublicUrl(storagePath)
  return data?.publicUrl ?? null
}

function buildSafeAvatarStoragePath(file) {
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
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return `avatars/profile-${uniqueSuffix}.${ext}`
}

function formatProfileError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)

  if (isMissingProfileInfrastructureError(error)) {
    const missingError = new Error(
      "L'infrastructure Supabase du profil (`site_profile`, `media_assets` ou bucket `portfolio-media`) n'est pas encore prête.",
    )
    missingError.code = 'TABLE_NOT_FOUND'
    return missingError
  }

  return error
}

// Lecture seule : récupère la photo de profil actuelle associée à `site_profile` (id = 1).
export async function fetchCurrentProfilePhoto() {
  const { data: profile, error: profileError } = await supabase
    .from('site_profile')
    .select('id, avatar_media_id, updated_at')
    .eq('id', 1)
    .maybeSingle()

  if (profileError) {
    throw formatProfileError(
      profileError,
      'Impossible de vérifier le profil.',
    )
  }

  if (!profile?.avatar_media_id) {
    return null
  }

  const { data: mediaList, error: mediaError } = await supabase.rpc(
    'admin_list_media_assets',
  )

  if (mediaError) {
    throw formatProfileError(
      mediaError,
      'Impossible de récupérer la photo de profil.',
    )
  }

  const media = (mediaList ?? []).find(
    (item) => item.id === profile.avatar_media_id,
  )

  if (!media) return null

  return {
    ...media,
    publicUrl: getProfilePhotoPublicUrl(media.storage_path),
  }
}

async function linkAvatarToSiteProfile(mediaId) {
  const { data: existing, error: fetchError } = await supabase
    .from('site_profile')
    .select('id')
    .eq('id', 1)
    .maybeSingle()

  if (fetchError) {
    throw formatProfileError(
      fetchError,
      'Impossible de vérifier la ligne site_profile.',
    )
  }

  if (existing?.id) {
    const { error: updateError } = await supabase
      .from('site_profile')
      .update({ avatar_media_id: mediaId })
      .eq('id', 1)

    if (updateError) {
      throw formatProfileError(
        updateError,
        'Impossible de lier la photo au profil.',
      )
    }
    return
  }

  const { error: insertError } = await supabase.from('site_profile').insert({
    id: 1,
    full_name: site.name,
    role_title: site.role,
    hero_eyebrow: 'Bonjour, je suis',
    tagline: site.tagline,
    location: site.location,
    hero_code_role: 'Web & Mobile',
    hero_code_city: 'Dakar',
    hero_code_focus: 'Solutions numériques',
    about_eyebrow: 'À propos',
    about_title: 'Un parcours tourné vers le développement',
    about_paragraphs: aboutParagraphs,
    about_stats: aboutStats,
    about_interests: aboutInterests,
    avatar_media_id: mediaId,
  })

  if (insertError) {
    throw formatProfileError(
      insertError,
      'Impossible de créer le profil avec la photo.',
    )
  }
}

async function cleanupOldAvatarAsset(mediaAsset) {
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

// Téléverse une nouvelle photo dans `portfolio-media` et l'associe à `site_profile.avatar_media_id`.
export async function uploadOrReplaceProfilePhoto(file, previousPhoto = null) {
  const validationError = validateProfilePhotoFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const storagePath = buildSafeAvatarStoragePath(file)
  const cleanFileName = String(file.name || 'avatar.jpg').trim().slice(0, 255)
  const contentType = file.type || 'image/jpeg'

  const { data: pendingAsset, error: insertError } = await supabase
    .from('media_assets')
    .insert({
      bucket_id: MEDIA_BUCKET_ID,
      storage_path: storagePath,
      file_name: cleanFileName,
      alt_text: `Photo de profil de ${site.name}`,
      mime_type: contentType,
      size_bytes: file.size,
      status: 'pending_upload',
    })
    .select(MEDIA_PUBLIC_COLUMNS)
    .single()

  if (insertError) {
    throw formatProfileError(
      insertError,
      "Impossible d'enregistrer les métadonnées de la photo.",
    )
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

    throw formatProfileError(
      uploadError,
      'Impossible de téléverser la photo dans Supabase Storage.',
    )
  }

  const { data: activeAsset, error: activateError } = await supabase
    .from('media_assets')
    .update({ status: 'active' })
    .eq('id', pendingAsset.id)
    .select(MEDIA_PUBLIC_COLUMNS)
    .single()

  if (activateError) {
    throw formatProfileError(
      activateError,
      "Impossible d'activer la photo après téléversement.",
    )
  }

  await linkAvatarToSiteProfile(activeAsset.id)

  if (previousPhoto?.id && previousPhoto.id !== activeAsset.id) {
    await cleanupOldAvatarAsset(previousPhoto)
  }

  const refreshed = await fetchCurrentProfilePhoto().catch(() => null)
  return (
    refreshed ?? {
      ...activeAsset,
      size_bytes: file.size,
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      publicUrl: getProfilePhotoPublicUrl(activeAsset.storage_path),
    }
  )
}

// Détache et supprime définitivement la photo de profil actuelle.
export async function deleteProfilePhoto(photoAsset) {
  if (!photoAsset?.id) {
    throw new Error('Aucune photo sélectionnée pour la suppression.')
  }

  const { error: detachError } = await supabase.rpc('detach_media_references', {
    p_media_id: photoAsset.id,
  })

  if (detachError) {
    throw formatProfileError(
      detachError,
      'Impossible de détacher la photo du profil.',
    )
  }

  const { error: markError } = await supabase
    .from('media_assets')
    .update({ status: 'pending_delete' })
    .eq('id', photoAsset.id)

  if (markError) {
    throw formatProfileError(
      markError,
      'Impossible de préparer la suppression de la photo.',
    )
  }

  if (photoAsset.storage_path) {
    const { error: removeStorageError } = await supabase.storage
      .from(MEDIA_BUCKET_ID)
      .remove([photoAsset.storage_path])

    if (removeStorageError) {
      throw formatProfileError(
        removeStorageError,
        'Impossible de supprimer le fichier image du stockage.',
      )
    }
  }

  const { error: deleteRowError } = await supabase
    .from('media_assets')
    .delete()
    .eq('id', photoAsset.id)

  if (deleteRowError) {
    throw formatProfileError(
      deleteRowError,
      "Impossible de supprimer l'enregistrement de la photo.",
    )
  }
}
