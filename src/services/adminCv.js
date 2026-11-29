import { supabase } from '../lib/supabase'

export const CV_BUCKET_ID = 'portfolio-cv'
export const CV_MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 Mo (5 242 880 octets)

export function isMissingCvInfrastructureError(error) {
  if (!error) return false
  if (error.code === '42P01' || error.code === 'PGRST205') return true

  const message = String(error.message || '').toLowerCase()
  return (
    message.includes('could not find the table') ||
    message.includes('does not exist') ||
    message.includes('bucket not found')
  )
}

export function validateCvPdfFile(file) {
  if (!file) {
    return 'Veuillez sélectionner un fichier PDF.'
  }

  const fileName = String(file.name || '').toLowerCase()
  const isPdfMime = file.type === 'application/pdf'
  const hasPdfExtension = fileName.endsWith('.pdf')

  if (!isPdfMime && !hasPdfExtension) {
    return 'Format invalide : seul le format PDF (.pdf) est autorisé.'
  }

  if (file.type && !isPdfMime) {
    return 'Type MIME invalide : le fichier doit être un document PDF (application/pdf).'
  }

  if (file.size <= 0) {
    return 'Le fichier sélectionné est vide.'
  }

  if (file.size > CV_MAX_SIZE_BYTES) {
    return 'Le fichier dépasse la taille maximale autorisée de 5 Mo.'
  }

  return ''
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 Ko'
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`
}

function buildSafeCvStoragePath(fileName) {
  const baseName = String(fileName || 'cv.pdf')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

  const slug = baseName || 'cv'
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return `cv/${slug}-${uniqueSuffix}.pdf`
}

function formatCvError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)

  if (isMissingCvInfrastructureError(error)) {
    const missingError = new Error(
      "L'infrastructure Supabase du CV (`cv_settings`, `media_assets` ou bucket privé `portfolio-cv`) n'est pas encore prête.",
    )
    missingError.code = 'TABLE_NOT_FOUND'
    return missingError
  }

  return error
}

const MEDIA_PUBLIC_COLUMNS =
  'id, bucket_id, storage_path, alt_text, file_name, mime_type'

// Lecture seule : récupère le CV actuellement associé à `cv_settings` (id = 1).
// Utilise `admin_list_media_assets()` pour lire `size_bytes`, `status` et les dates
// sans contourner la restriction par colonne de `public.media_assets`.
export async function fetchCurrentCv() {
  const { data: settings, error: settingsError } = await supabase
    .from('cv_settings')
    .select('id, pdf_media_id, updated_at')
    .eq('id', 1)
    .maybeSingle()

  if (settingsError) {
    throw formatCvError(
      settingsError,
      'Impossible de vérifier la configuration du CV.',
    )
  }

  if (!settings?.pdf_media_id) {
    return null
  }

  const { data: mediaList, error: mediaError } = await supabase.rpc(
    'admin_list_media_assets',
  )

  if (mediaError) {
    throw formatCvError(mediaError, 'Impossible de récupérer le fichier CV.')
  }

  const media = (mediaList ?? []).find(
    (item) => item.id === settings.pdf_media_id,
  )

  return media ?? null
}

// Téléverse un nouveau CV PDF dans le bucket privé `portfolio-cv` et l'associe à `cv_settings`.
export async function uploadOrReplaceCv(file, previousCv = null) {
  const validationError = validateCvPdfFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const storagePath = buildSafeCvStoragePath(file.name)
  const cleanFileName = String(file.name || 'cv.pdf').trim().slice(0, 255)

  const { data: pendingAsset, error: insertError } = await supabase
    .from('media_assets')
    .insert({
      bucket_id: CV_BUCKET_ID,
      storage_path: storagePath,
      file_name: cleanFileName,
      alt_text: 'CV PDF',
      mime_type: 'application/pdf',
      size_bytes: file.size,
      status: 'pending_upload',
    })
    .select(MEDIA_PUBLIC_COLUMNS)
    .single()

  if (insertError) {
    throw formatCvError(
      insertError,
      "Impossible d'enregistrer les métadonnées du CV.",
    )
  }

  const { error: uploadError } = await supabase.storage
    .from(CV_BUCKET_ID)
    .upload(storagePath, file, {
      contentType: 'application/pdf',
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

    throw formatCvError(
      uploadError,
      'Impossible de téléverser le fichier PDF dans le bucket privé.',
    )
  }

  const { data: activeAsset, error: activateError } = await supabase
    .from('media_assets')
    .update({ status: 'active' })
    .eq('id', pendingAsset.id)
    .select(MEDIA_PUBLIC_COLUMNS)
    .single()

  if (activateError) {
    throw formatCvError(
      activateError,
      "Impossible d'activer le fichier CV après téléversement.",
    )
  }

  const { error: linkError } = await supabase
    .from('cv_settings')
    .upsert({ id: 1, pdf_media_id: activeAsset.id }, { onConflict: 'id' })

  if (linkError) {
    throw formatCvError(
      linkError,
      'Impossible de lier le nouveau CV à la configuration.',
    )
  }

  if (previousCv?.id && previousCv.id !== activeAsset.id) {
    await cleanupOldCvAsset(previousCv)
  }

  const refreshed = await fetchCurrentCv().catch(() => null)
  return (
    refreshed ?? {
      ...activeAsset,
      size_bytes: file.size,
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  )
}

async function cleanupOldCvAsset(mediaAsset) {
  if (!mediaAsset?.id) return

  await supabase
    .from('media_assets')
    .update({ status: 'pending_delete' })
    .eq('id', mediaAsset.id)

  if (mediaAsset.storage_path) {
    await supabase.storage
      .from(CV_BUCKET_ID)
      .remove([mediaAsset.storage_path])
  }

  await supabase.from('media_assets').delete().eq('id', mediaAsset.id)
}

// Détache et supprime définitivement le CV actuel du bucket privé `portfolio-cv`.
export async function deleteCv(cvAsset) {
  if (!cvAsset?.id) {
    throw new Error('Aucun CV sélectionné pour la suppression.')
  }

  const { error: detachError } = await supabase.rpc('detach_media_references', {
    p_media_id: cvAsset.id,
  })

  if (detachError) {
    throw formatCvError(
      detachError,
      'Impossible de détacher le CV de la configuration.',
    )
  }

  const { error: markError } = await supabase
    .from('media_assets')
    .update({ status: 'pending_delete' })
    .eq('id', cvAsset.id)

  if (markError) {
    throw formatCvError(
      markError,
      'Impossible de préparer la suppression du fichier CV.',
    )
  }

  if (cvAsset.storage_path) {
    const { error: removeStorageError } = await supabase.storage
      .from(CV_BUCKET_ID)
      .remove([cvAsset.storage_path])

    if (removeStorageError) {
      throw formatCvError(
        removeStorageError,
        'Impossible de supprimer le fichier PDF du stockage privé.',
      )
    }
  }

  const { error: deleteRowError } = await supabase
    .from('media_assets')
    .delete()
    .eq('id', cvAsset.id)

  if (deleteRowError) {
    throw formatCvError(
      deleteRowError,
      "Impossible de supprimer l'enregistrement du CV.",
    )
  }
}
