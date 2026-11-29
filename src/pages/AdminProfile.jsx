import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  CircleAlert,
  Image as ImageIcon,
  LoaderCircle,
  RefreshCw,
  Trash2,
  Upload,
  User,
} from 'lucide-react'
import AdminTopbar from '../components/AdminTopbar'
import Button from '../components/Button'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal'
import {
  deleteProfilePhoto,
  fetchCurrentProfilePhoto,
  formatFileSize,
  uploadOrReplaceProfilePhoto,
  validateProfilePhotoFile,
} from '../services/adminProfile'
import '../styles/admin.css'

function formatPhotoDate(isoDate) {
  if (!isoDate) return 'Date inconnue'
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(new Date(isoDate))
  } catch {
    return isoDate
  }
}

function AdminProfile() {
  const fileInputRef = useRef(null)
  const [currentPhoto, setCurrentPhoto] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tableMissing, setTableMissing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const loadPhoto = useCallback(async () => {
    setLoading(true)
    setError('')
    setTableMissing(false)
    try {
      const data = await fetchCurrentProfilePhoto()
      setCurrentPhoto(data)
    } catch (err) {
      if (err?.code === 'TABLE_NOT_FOUND') {
        setTableMissing(true)
        setCurrentPhoto(null)
      } else {
        setError(
          'Impossible de charger la photo de profil. Veuillez vérifier votre connexion ou vos permissions.',
        )
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchCurrentProfilePhoto()
      .then((data) => {
        if (active) setCurrentPhoto(data)
      })
      .catch((err) => {
        if (!active) return
        if (err?.code === 'TABLE_NOT_FOUND') {
          setTableMissing(true)
        } else {
          setError(
            'Impossible de charger la photo de profil. Veuillez vérifier votre connexion ou vos permissions.',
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

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] ?? null
    setSuccess('')
    setError('')

    if (!file) {
      setSelectedFile(null)
      setFileError('')
      return
    }

    const validationMessage = validateProfilePhotoFile(file)
    if (validationMessage) {
      setSelectedFile(null)
      setFileError(validationMessage)
      event.target.value = ''
      return
    }

    setFileError('')
    setSelectedFile(file)
  }

  const handleUploadSubmit = async (event) => {
    event.preventDefault()
    if (uploading || tableMissing) return

    const validationMessage = validateProfilePhotoFile(selectedFile)
    if (validationMessage) {
      setFileError(validationMessage)
      return
    }

    setUploading(true)
    setError('')
    setSuccess('')
    setFileError('')

    try {
      const hadExistingPhoto = Boolean(currentPhoto?.id)
      const savedAsset = await uploadOrReplaceProfilePhoto(
        selectedFile,
        currentPhoto,
      )
      setCurrentPhoto(savedAsset)
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setSuccess(
        hadExistingPhoto
          ? `La photo de profil a été remplacée par « ${savedAsset.file_name} ».`
          : `La photo « ${savedAsset.file_name} » a été téléversée avec succès.`,
      )
    } catch (err) {
      if (err?.code === 'TABLE_NOT_FOUND') {
        setTableMissing(true)
      } else {
        setError(
          err?.message ||
            'Impossible de téléverser la photo de profil. Veuillez réessayer.',
        )
      }
    } finally {
      setUploading(false)
    }
  }

  const handleCancelDelete = useCallback(() => {
    if (deleting) return
    setDeleteModalOpen(false)
  }, [deleting])

  const handleConfirmDelete = async () => {
    if (!currentPhoto?.id || deleting) return

    setDeleting(true)
    setError('')
    setSuccess('')

    try {
      const deletedName = currentPhoto.file_name
      await deleteProfilePhoto(currentPhoto)
      setCurrentPhoto(null)
      setDeleteModalOpen(false)
      setSuccess(`La photo « ${deletedName} » a été supprimée.`)
    } catch (err) {
      setError(
        err?.message ||
          'Impossible de supprimer la photo de profil. Veuillez réessayer.',
      )
      setDeleteModalOpen(false)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="admin-dashboard">
      <AdminTopbar activeSection="profile" onSignOutError={setError} />

      <main className="container admin-main">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Tableau de bord</p>
            <h1 className="admin-header__title">Photo de profil</h1>
            <p className="admin-header__summary">
              Bucket média (<code>portfolio-media</code>) · Formats JPEG, PNG ou
              WebP · 5 Mo maximum.
            </p>
          </div>

          <button
            type="button"
            className="admin-action-btn"
            onClick={loadPhoto}
            disabled={loading || uploading || deleting}
            aria-busy={loading}
          >
            <RefreshCw
              className={loading ? 'admin-spin' : ''}
              size={16}
              aria-hidden="true"
            />
            <span>Actualiser</span>
          </button>
        </div>

        {error && (
          <div className="feedback feedback--error admin-alert" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            className="feedback feedback--success admin-alert"
            role="status"
            aria-live="polite"
          >
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        {tableMissing && (
          <div className="admin-state-box admin-alert" role="status">
            <User size={32} aria-hidden="true" />
            <h2>Stockage profil non encore configuré</h2>
            <p>
              Les tables <code>site_profile</code>, <code>media_assets</code> ou
              le bucket <code>portfolio-media</code> ne sont pas encore
              disponibles dans Supabase.
            </p>
          </div>
        )}

        {loading ? (
          <div className="admin-state-box" role="status" aria-live="polite">
            <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
            <p>Chargement de la photo de profil…</p>
          </div>
        ) : (
          <div className="admin-cv-grid">
            <section className="admin-card" aria-label="Photo actuelle">
              <div className="admin-card__head">
                <span className="admin-card__icon" aria-hidden="true">
                  <ImageIcon size={20} />
                </span>
                <div>
                  <p className="eyebrow">Photo actuelle</p>
                  <h2 className="admin-card__title">
                    {currentPhoto
                      ? currentPhoto.file_name
                      : 'Aucune photo enregistrée'}
                  </h2>
                </div>
              </div>

              {currentPhoto ? (
                <>
                  {currentPhoto.publicUrl && (
                    <div className="admin-profile__preview">
                      <img
                        src={currentPhoto.publicUrl}
                        alt={currentPhoto.alt_text || 'Photo de profil'}
                      />
                    </div>
                  )}

                  <dl className="admin-cv__details">
                    <div>
                      <dt>Nom du fichier</dt>
                      <dd>{currentPhoto.file_name}</dd>
                    </div>
                    <div>
                      <dt>Date d&apos;enregistrement</dt>
                      <dd>
                        {formatPhotoDate(
                          currentPhoto.updated_at || currentPhoto.created_at,
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Taille</dt>
                      <dd>{formatFileSize(currentPhoto.size_bytes)}</dd>
                    </div>
                  </dl>

                  <div className="admin-message__actions">
                    <button
                      type="button"
                      className="admin-action-btn admin-action-btn--danger"
                      onClick={() => setDeleteModalOpen(true)}
                      disabled={uploading || deleting || tableMissing}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span>Supprimer la photo</span>
                    </button>
                  </div>
                </>
              ) : (
                <p className="admin-card__subtitle">
                  Aucune photo de profil n&apos;est enregistrée. Le site public
                  affiche actuellement le visuel de secours.
                </p>
              )}
            </section>

            <section
              className="admin-card"
              aria-label={
                currentPhoto ? 'Remplacer la photo' : 'Téléverser une photo'
              }
            >
              <p className="eyebrow">
                {currentPhoto ? 'Remplacement' : 'Téléversement'}
              </p>
              <h2 className="admin-card__title">
                {currentPhoto
                  ? 'Remplacer la photo existante'
                  : 'Téléverser une photo de profil'}
              </h2>
              <p className="admin-card__subtitle">
                Formats acceptés : JPEG, PNG ou WebP (5 Mo max). La photo
                apparaîtra automatiquement dans les sections Accueil et À propos.
              </p>

              <form
                className="admin-form"
                onSubmit={handleUploadSubmit}
                noValidate
              >
                <div className={`field ${fileError ? 'has-error' : ''}`}>
                  <label className="field__label" htmlFor="profile-photo-input">
                    Image (JPEG, PNG, WebP — max. 5 Mo)
                  </label>
                  <input
                    ref={fileInputRef}
                    id="profile-photo-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="field__control admin-cv__file-input"
                    onChange={handleFileChange}
                    disabled={uploading || deleting || tableMissing}
                    aria-invalid={fileError ? 'true' : undefined}
                  />
                  {selectedFile && !fileError && (
                    <p className="field__hint">
                      Fichier sélectionné : <strong>{selectedFile.name}</strong>{' '}
                      ({formatFileSize(selectedFile.size)})
                    </p>
                  )}
                  {fileError && <p className="field__error">{fileError}</p>}
                </div>

                <div className="admin-project-form__actions">
                  <Button
                    type="submit"
                    disabled={
                      !selectedFile || uploading || deleting || tableMissing
                    }
                    aria-busy={uploading}
                  >
                    {uploading ? (
                      <>
                        <LoaderCircle
                          className="admin-spin"
                          size={16}
                          aria-hidden="true"
                        />
                        <span>Téléversement…</span>
                      </>
                    ) : (
                      <>
                        <Upload size={16} aria-hidden="true" />
                        <span>
                          {currentPhoto
                            ? 'Remplacer la photo'
                            : 'Téléverser la photo'}
                        </span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>

      <ConfirmDeleteModal
        isOpen={deleteModalOpen}
        title="Supprimer cette photo ?"
        description={
          currentPhoto ? (
            <>
              Voulez-vous vraiment supprimer la photo{' '}
              <strong>« {currentPhoto.file_name} »</strong> ? Le portfolio
              public reviendra au visuel de secours.
            </>
          ) : null
        }
        isDeleting={deleting}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default AdminProfile
