import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  CircleAlert,
  FileText,
  LoaderCircle,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react'
import AdminTopbar from '../components/AdminTopbar'
import Button from '../components/Button'
import ConfirmDeleteModal from '../components/ConfirmDeleteModal'
import {
  deleteCv,
  fetchCurrentCv,
  formatFileSize,
  uploadOrReplaceCv,
  validateCvPdfFile,
} from '../services/adminCv'
import '../styles/admin.css'

function formatCvDate(isoDate) {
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

function AdminCv() {
  const fileInputRef = useRef(null)
  const [currentCv, setCurrentCv] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tableMissing, setTableMissing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const loadCurrentCv = useCallback(async () => {
    setLoading(true)
    setError('')
    setTableMissing(false)
    try {
      const data = await fetchCurrentCv()
      setCurrentCv(data)
    } catch (err) {
      if (err?.code === 'TABLE_NOT_FOUND') {
        setTableMissing(true)
        setCurrentCv(null)
      } else {
        setError(
          'Impossible de charger le CV actuel. Veuillez vérifier votre connexion ou vos permissions.',
        )
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchCurrentCv()
      .then((data) => {
        if (active) setCurrentCv(data)
      })
      .catch((err) => {
        if (!active) return
        if (err?.code === 'TABLE_NOT_FOUND') {
          setTableMissing(true)
        } else {
          setError(
            'Impossible de charger le CV actuel. Veuillez vérifier votre connexion ou vos permissions.',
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

    const validationMessage = validateCvPdfFile(file)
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

    const validationMessage = validateCvPdfFile(selectedFile)
    if (validationMessage) {
      setFileError(validationMessage)
      return
    }

    setUploading(true)
    setError('')
    setSuccess('')
    setFileError('')

    try {
      const hadExistingCv = Boolean(currentCv?.id)
      const savedAsset = await uploadOrReplaceCv(selectedFile, currentCv)
      setCurrentCv(savedAsset)
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setSuccess(
        hadExistingCv
          ? `Le CV a été remplacé par « ${savedAsset.file_name} ».`
          : `Le CV « ${savedAsset.file_name} » a été téléversé avec succès.`,
      )
    } catch (err) {
      if (err?.code === 'TABLE_NOT_FOUND') {
        setTableMissing(true)
      } else {
        setError(
          err?.message ||
            'Impossible de téléverser le fichier CV. Veuillez réessayer.',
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
    if (!currentCv?.id || deleting) return

    setDeleting(true)
    setError('')
    setSuccess('')

    try {
      const deletedName = currentCv.file_name
      await deleteCv(currentCv)
      setCurrentCv(null)
      setDeleteModalOpen(false)
      setSuccess(`Le CV « ${deletedName} » a été supprimé.`)
    } catch (err) {
      setError(
        err?.message || 'Impossible de supprimer le CV. Veuillez réessayer.',
      )
      setDeleteModalOpen(false)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="admin-dashboard">
      <AdminTopbar activeSection="cv" onSignOutError={setError} />

      <main className="container admin-main">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Tableau de bord</p>
            <h1 className="admin-header__title">Gestion du CV</h1>
            <p className="admin-header__summary">
              Stockage privé (<code>portfolio-cv</code>) · Format PDF uniquement ·
              5 Mo maximum.
            </p>
          </div>

          <button
            type="button"
            className="admin-action-btn"
            onClick={loadCurrentCv}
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
            <Lock size={32} aria-hidden="true" />
            <h2>Stockage CV non encore configuré</h2>
            <p>
              Les tables <code>cv_settings</code>, <code>media_assets</code> ou
              le bucket privé <code>portfolio-cv</code> ne sont pas encore
              disponibles dans Supabase. Aucun envoi ne sera effectué tant que
              la migration CMS n&apos;aura pas été appliquée.
            </p>
          </div>
        )}

        {loading ? (
          <div className="admin-state-box" role="status" aria-live="polite">
            <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
            <p>Vérification du CV enregistré…</p>
          </div>
        ) : (
          <div className="admin-cv-grid">
            <section className="admin-card" aria-label="CV actuel">
              <div className="admin-card__head">
                <span className="admin-card__icon" aria-hidden="true">
                  <FileText size={20} />
                </span>
                <div>
                  <p className="eyebrow">Fichier enregistré</p>
                  <h2 className="admin-card__title">
                    {currentCv ? currentCv.file_name : 'Aucun CV enregistré'}
                  </h2>
                </div>
              </div>

              {currentCv ? (
                <>
                  <dl className="admin-cv__details">
                    <div>
                      <dt>Nom du fichier</dt>
                      <dd>{currentCv.file_name}</dd>
                    </div>
                    <div>
                      <dt>Date d&apos;enregistrement</dt>
                      <dd>
                        {formatCvDate(
                          currentCv.updated_at || currentCv.created_at,
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Taille</dt>
                      <dd>{formatFileSize(currentCv.size_bytes)}</dd>
                    </div>
                    <div>
                      <dt>Visibilité stockage</dt>
                      <dd>
                        <span className="admin-badge admin-badge--read">
                          Bucket privé ({currentCv.bucket_id})
                        </span>
                      </dd>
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
                      <span>Supprimer le CV</span>
                    </button>
                  </div>
                </>
              ) : (
                <p className="admin-card__subtitle">
                  Aucun fichier PDF n&apos;est actuellement associé à votre
                  profil. Utilisez le formulaire ci-contre pour en téléverser un.
                </p>
              )}
            </section>

            <section
              className="admin-card"
              aria-label={
                currentCv ? 'Remplacer le CV' : 'Téléverser un CV'
              }
            >
              <p className="eyebrow">
                {currentCv ? 'Remplacement' : 'Téléversement'}
              </p>
              <h2 className="admin-card__title">
                {currentCv
                  ? 'Remplacer le CV existant'
                  : 'Téléverser un CV (PDF)'}
              </h2>
              <p className="admin-card__subtitle">
                Le fichier reste stocké dans le bucket privé{' '}
                <code>portfolio-cv</code> et n&apos;est jamais rendu public.
              </p>

              <form
                className="admin-form"
                onSubmit={handleUploadSubmit}
                noValidate
              >
                <div className={`field ${fileError ? 'has-error' : ''}`}>
                  <label className="field__label" htmlFor="cv-pdf-input">
                    Fichier PDF (max. 5 Mo)
                  </label>
                  <input
                    ref={fileInputRef}
                    id="cv-pdf-input"
                    type="file"
                    accept="application/pdf,.pdf"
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
                          {currentCv ? 'Remplacer le CV' : 'Téléverser le CV'}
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
        title="Supprimer ce CV ?"
        description={
          currentCv ? (
            <>
              Voulez-vous vraiment supprimer le fichier{' '}
              <strong>« {currentCv.file_name} »</strong> du stockage privé ?
              Cette action est irréversible.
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

export default AdminCv
