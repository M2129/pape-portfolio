import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, Download } from 'lucide-react'
import Button from '../components/Button'
import LiquidGlassOrbs from '../components/LiquidGlassOrbs'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import {
  createSignedCvDownloadUrl,
  fetchPublicCv,
} from '../services/publicPortfolio'
import '../styles/hero.css'

function Hero() {
  const heroRef = useRef(null)
  const { items: cv } = usePublicSectionData(fetchPublicCv, null)
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')
  const [ready, setReady] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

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
      className={`hero section--white ${ready ? 'is-ready' : ''}`}
      aria-labelledby="hero-title"
    >
      <LiquidGlassOrbs containerRef={heroRef} />

      <div className="hero__inner container">
        <div className="hero__meta hero__stagger" style={{ '--hero-delay': '30ms' }}>
          <p className="eyebrow hero__role">
            <span className="hero__pulse" aria-hidden="true" />
            Full-stack Developer · {site.location}
          </p>
        </div>

        <div className="hero__headline">
          <p className="hero__name hero__stagger" style={{ '--hero-delay': '80ms' }}>
            {site.name}
          </p>

          <h1 id="hero-title" className="hero__title">
            <span className="hero__title-mask">
              <span className="hero__title-line" style={{ '--line-delay': '110ms' }}>
                Code<span className="hero__accent">.</span> Build<span className="hero__accent">.</span>
              </span>
            </span>
            <span className="hero__title-mask">
              <span className="hero__title-line" style={{ '--line-delay': '210ms' }}>
                <span className="editorial-serif hero__serif">Deploy</span>
                <span className="hero__accent">.</span>
              </span>
            </span>
          </h1>
        </div>

        <div className="hero__actions hero__stagger" style={{ '--hero-delay': '380ms' }}>
          <Button href="#projets" icon={ArrowRight}>
            Découvrir mes projets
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
      </div>

      <a
        className="hero__scroll hero__stagger"
        style={{ '--hero-delay': '460ms' }}
        href="#a-propos"
        aria-label="Découvrir la suite"
      >
        <ArrowDown size={18} aria-hidden="true" />
      </a>
    </section>
  )
}

export default Hero
