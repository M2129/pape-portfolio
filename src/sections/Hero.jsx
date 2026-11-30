import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Download, Mail, MapPin } from 'lucide-react'
import Button from '../components/Button'
import ParticleSphere from '../components/ParticleSphere'
import ProfilePortrait from '../components/ProfilePortrait'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { useScrollStackProgress } from '../hooks/useScrollStackProgress'
import {
  createSignedCvDownloadUrl,
  fetchPublicCv,
  fetchPublicProfilePhoto,
} from '../services/publicPortfolio'
import '../styles/hero.css'

function Hero({ reducedMotion = false }) {
  const heroRef = useRef(null)
  const { items: cv } = usePublicSectionData(fetchPublicCv, null)
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')
  const [ready, setReady] = useState(reducedMotion)

  useScrollStackProgress(heroRef, { enabled: !reducedMotion })

  useEffect(() => {
    if (reducedMotion) return undefined
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [reducedMotion])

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
    <section
      id="accueil"
      ref={heroRef}
      className={`hero section--white ${ready ? 'is-ready' : ''} ${reducedMotion ? 'is-reduced' : ''}`}
      aria-labelledby="hero-title"
    >
      <ParticleSphere subtle reducedMotion={reducedMotion} className="hero__sphere" />
      <div className="hero__grid" aria-hidden="true" />
      <div className="hero__inner container">
        <div className="hero__content">
          <p className="eyebrow hero__eyebrow hero__stagger" style={{ '--hero-delay': '40ms' }}>
            01 · Portfolio · {site.location}
          </p>
          <p className="hero__name hero__stagger" style={{ '--hero-delay': '90ms' }}>
            {site.name}
          </p>
          <h1 id="hero-title" className="hero__title">
            <span className="hero__title-mask">
              <span className="hero__title-line" style={{ '--line-delay': '100ms' }}>
                Développeur
              </span>
            </span>
            <span className="hero__title-mask">
              <span className="hero__title-line" style={{ '--line-delay': '210ms' }}>
                Web <span className="hero__amp">&amp;</span> Mobile
              </span>
            </span>
          </h1>
          <p className="hero__lead hero__stagger" style={{ '--hero-delay': '320ms' }}>
            {site.tagline}
          </p>

          <div className="hero__actions hero__stagger" style={{ '--hero-delay': '420ms' }}>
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
            <p className="hero__error" role="alert">
              {cvError}
            </p>
          )}

          <p className="hero__location hero__stagger" style={{ '--hero-delay': '500ms' }}>
            <MapPin size={15} aria-hidden="true" />
            <span>{site.location}</span>
          </p>
        </div>

        <div className="hero__visual">
          <ProfilePortrait avatar={avatar} reducedMotion={reducedMotion} variant="hero" />
        </div>
      </div>

      <a className="hero__scroll" href="#a-propos">
        <span>Défiler pour explorer</span>
        <svg
          className="hero__scroll-svg"
          width="14"
          height="16"
          viewBox="0 0 14 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            className="hero__scroll-path"
            d="M7 1.5V14M7 14L2 9M7 14L12 9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>
    </section>
  )
}

export default Hero
