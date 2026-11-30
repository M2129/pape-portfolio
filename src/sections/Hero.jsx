import { useState } from 'react'
import { ArrowRight, Download, Mail, MapPin } from 'lucide-react'
import Button from '../components/Button'
import ParticleSphere from '../components/ParticleSphere'
import ProfilePortrait from '../components/ProfilePortrait'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import {
  createSignedCvDownloadUrl,
  fetchPublicCv,
  fetchPublicProfilePhoto,
} from '../services/publicPortfolio'
import '../styles/hero.css'

function Hero({ reducedMotion = false }) {
  const { items: cv } = usePublicSectionData(fetchPublicCv, null)
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')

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
      <ParticleSphere subtle reducedMotion={reducedMotion} className="hero__sphere" />
      <div className="hero__grid" aria-hidden="true" />
      <div className="hero__inner container">
        <div className="hero__content">
          <p className="eyebrow hero__eyebrow">Portfolio · {site.location}</p>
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
            <MapPin size={15} aria-hidden="true" />
            <span>{site.location}</span>
          </p>
        </div>

        <div className="hero__visual">
          <ProfilePortrait avatar={avatar} reducedMotion={reducedMotion} variant="hero" />
        </div>
      </div>
    </section>
  )
}

export default Hero
