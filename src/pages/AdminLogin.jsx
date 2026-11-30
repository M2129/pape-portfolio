import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CircleAlert, LoaderCircle, Lock } from 'lucide-react'
import Button from '../components/Button'
import FormField from '../components/FormField'
import ThemeToggle from '../components/ThemeToggle'
import { site } from '../data/site'
import { getVerifiedAdminSession, signInAdmin } from '../services/adminAuth'
import '../styles/admin.css'

function formatAuthError(error) {
  if (!error) return 'Une erreur est survenue lors de la connexion.'

  if (error.code === 'NOT_ADMIN') {
    return error.message
  }

  const msg = (error.message || '').toLowerCase()

  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'Identifiants incorrects. Veuillez vérifier votre adresse e-mail et votre mot de passe.'
  }

  if (msg.includes('too many requests') || msg.includes('rate limit')) {
    return 'Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.'
  }

  return 'Impossible de vous connecter. Veuillez vérifier vos identifiants et réessayer.'
}

function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [authError, setAuthError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)

  // Si l'administrateur est déjà connecté, on le redirige directement vers `/admin/messages`.
  useEffect(() => {
    let active = true

    async function checkExistingSession() {
      try {
        const { session, isAdmin } = await getVerifiedAdminSession()
        if (!active) return
        if (session && isAdmin) {
          navigate('/admin/messages', { replace: true })
          return
        }
      } catch {
        // En cas d'erreur réseau au chargement, on affiche simplement le formulaire.
      }
      if (active) {
        setCheckingSession(false)
      }
    }

    checkExistingSession()

    return () => {
      active = false
    }
  }, [navigate])

  const validate = () => {
    const nextErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      nextErrors.email = 'Veuillez saisir votre adresse e-mail.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      nextErrors.email = 'Veuillez saisir une adresse e-mail valide.'
    }

    if (!password) {
      nextErrors.password = 'Veuillez saisir votre mot de passe.'
    }

    setFieldErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    setAuthError('')

    if (!validate()) {
      return
    }

    setSubmitting(true)
    try {
      await signInAdmin({ email, password })
      navigate('/admin/messages', { replace: true })
    } catch (error) {
      setAuthError(formatAuthError(error))
      setPassword('')
    } finally {
      setSubmitting(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="admin-screen" role="status" aria-live="polite">
        <div className="admin-loader">
          <LoaderCircle className="admin-spin" size={24} aria-hidden="true" />
          <span>Vérification de la session…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-screen">
      <div className="container admin-login__container">
        <div className="admin-login__bar">
          <Link to="/" className="admin-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Retour au portfolio</span>
          </Link>
          <ThemeToggle className="admin-action-btn admin-action-btn--icon" />
        </div>

        <section className="admin-card" aria-labelledby="admin-login-title">
          <div className="admin-card__head">
            <span className="admin-card__icon" aria-hidden="true">
              <Lock size={20} />
            </span>
            <div>
              <p className="eyebrow">Espace privé</p>
              <h1 id="admin-login-title" className="admin-card__title">
                Connexion administrateur
              </h1>
            </div>
          </div>

          <p className="admin-card__subtitle">
            Accès réservé à {site.name} pour la gestion des messages reçus via le formulaire de contact.
          </p>

          <form className="admin-form" onSubmit={handleSubmit} noValidate>
            <FormField
              id="admin-email"
              name="email"
              type="email"
              label="Adresse e-mail"
              autoComplete="email"
              inputMode="email"
              value={email}
              error={fieldErrors.email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (fieldErrors.email) {
                  setFieldErrors((curr) => ({ ...curr, email: '' }))
                }
                if (authError) setAuthError('')
              }}
            />

            <FormField
              id="admin-password"
              name="password"
              type="password"
              label="Mot de passe"
              autoComplete="current-password"
              value={password}
              error={fieldErrors.password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((curr) => ({ ...curr, password: '' }))
                }
                if (authError) setAuthError('')
              }}
            />

            {authError && (
              <div className="feedback feedback--error" role="alert">
                <CircleAlert size={18} aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <Button
              type="submit"
              icon={submitting ? LoaderCircle : Lock}
              disabled={submitting}
              aria-busy={submitting}
              className="admin-form__submit"
            >
              {submitting ? 'Connexion en cours…' : 'Se connecter'}
            </Button>
          </form>
        </section>
      </div>
    </div>
  )
}

export default AdminLogin
