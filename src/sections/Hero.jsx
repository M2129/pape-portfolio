import { useState } from 'react'
import { ArrowRight, Download, Mail, MapPin } from 'lucide-react'
import Button from '../components/Button'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import {
  createSignedCvDownloadUrl,
  fetchPublicCv,
  fetchPublicProfilePhoto,
} from '../services/publicPortfolio'
import '../styles/hero.css'

function Hero() {
  const { items: cv } = usePublicSectionData(fetchPublicCv, null)
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')
  const [avatarLoadError, setAvatarLoadError] = useState(false)

  const handleDownloadCv = async () => {
    if (!cv?.storagePath || downloadingCv) return
    setDownloadingCv(true)
    setCvError('')

    try {
      const signedUrl = await createSignedCvDownloadUrl(
        cv.storagePath,
        cv.fileName,
      )
      window.open(signedUrl, '_blank', 'noopener,noreferrer')
    } catch {
      setCvError('Impossible de télécharger le CV pour le moment.')
    } finally {
      setDownloadingCv(false)
    }
  }
  return (
    <section id="accueil" className="hero section--dark" aria-labelledby="hero-title">
      <div className="hero__grid" aria-hidden="true" />
      <div className="hero__inner container">
        <div className="hero__content">
          <p className="eyebrow hero__eyebrow">Bonjour, je suis</p>
          <p className="hero__name">{site.name}</p>
          <h1 id="hero-title" className="hero__title">
            Développeur Web <span className="hero__amp">&amp;</span> Mobile
          </h1>
          <p className="hero__lead">{site.tagline}</p>

          <div className="hero__actions">
            <Button href="#projets" icon={ArrowRight}>
              Découvrir mes projets
            </Button>
            <Button href="#contact" variant="outline" icon={Mail}>
              Me contacter
            </Button>
            {cv && (
              <Button
                variant="outline"
                icon={Download}
                onClick={handleDownloadCv}
                disabled={downloadingCv}
                aria-busy={downloadingCv}
              >
                {downloadingCv ? 'Préparation du CV…' : 'Télécharger mon CV'}
              </Button>
            )}
          </div>

          {cvError && (
            <p className="hero__location" role="alert">
              {cvError}
            </p>
          )}

          <p className="hero__location">
            <MapPin size={16} aria-hidden="true" />
            {site.location}
          </p>
        </div>

        <div className="hero__visual" aria-hidden={!avatar?.url || avatarLoadError}>
          <div className={`hero__photo ${avatar?.url && !avatarLoadError ? 'hero__photo--has-image' : ''}`}>
            {avatar?.url && !avatarLoadError ? (
              <img
                className="hero__photo-img"
                src={avatar.url}
                alt={avatar.altText || site.name}
                onError={() => setAvatarLoadError(true)}
              />
            ) : (
              <span className="hero__initials">PM</span>
            )}
          </div>
          <div className="hero__code">
            <div className="hero__code-bar">
              <span /><span /><span />
            </div>
            <pre>
              <code>
                <span className="tok-k">const</span> profil = {'{'}
                {'\n'}  role: <span className="tok-s">&quot;Web &amp; Mobile&quot;</span>,
                {'\n'}  ville: <span className="tok-s">&quot;Dakar&quot;</span>,
                {'\n'}  focus: <span className="tok-s">&quot;Solutions numériques&quot;</span>
                {'\n'}{'}'}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
