import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, Download } from 'lucide-react'
import heroPortrait from '../assets/images/pape-portrait-cutout.png'
import Button from '../components/Button'
import HeroRole from '../components/HeroRole'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { useScrollStackProgress } from '../hooks/useScrollStackProgress'
import {
  createSignedCvDownloadUrl,
  fetchPublicCv,
} from '../services/publicPortfolio'
import '../styles/hero.css'

function Hero() {
  const heroRef = useRef(null)
  useScrollStackProgress(heroRef)
  const { items: cv } = usePublicSectionData(fetchPublicCv, null)
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')
  const [roleMode, setRoleMode] = useState(0)
  const [ready, setReady] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      const stage = heroRef.current?.querySelector('.hero__stage')
      if (media.matches || document.hidden || !stage) return
      const bounds = stage.getBoundingClientRect()
      if (bounds.bottom > 0 && bounds.top < window.innerHeight) {
        setRoleMode(current => (current + 1) % 2)
      }
    }, 3500)
    return () => window.clearInterval(timer)
  }, [roleMode])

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

  const handlePortraitPointerMove = (event) => {
    if (event.pointerType === 'touch' || !heroRef.current) return

    const rect = heroRef.current.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100
    const y = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100

    heroRef.current.style.setProperty('--portrait-pointer-x', `${x.toFixed(2)}%`)
    heroRef.current.style.setProperty('--portrait-pointer-y', `${y.toFixed(2)}%`)
  }

  const resetPortraitPointer = () => {
    heroRef.current?.style.removeProperty('--portrait-pointer-x')
    heroRef.current?.style.removeProperty('--portrait-pointer-y')
  }

  return (
    <section
      id="accueil"
      ref={heroRef}
      className={`hero hero--portrait hero--layered section--dark ${ready ? 'is-ready' : ''}`}
      aria-labelledby="hero-title"
    >
      <div className="hero__stage">
        <div
          className="hero__portrait-zone"
          aria-hidden="true"
          onPointerMove={handlePortraitPointerMove}
          onPointerLeave={resetPortraitPointer}
        />

        <div className="hero__visual" aria-hidden="true">
          <div className="hero__backdrop" />
        </div>

        <HeroRole active={roleMode} />
        <img className="hero__person" src={heroPortrait} alt="" aria-hidden="true" fetchPriority="high" />
        <HeroRole active={roleMode} outlined />

        <div className="hero__identity container">
          <div className="hero__badges hero__stagger" style={{ '--hero-delay': '30ms' }}>
            <span className="hero__badge">Full-stack Developer</span>
            <span className="hero__badge">Web &amp; Mobile</span>
            <span className="hero__badge">{site.location}</span>
          </div>

          <h1 id="hero-title" className="hero__title">
            <span className="hero__title-mask">
              <span className="hero__title-line" style={{ '--line-delay': '90ms' }}>
                {site.name}
              </span>
            </span>
          </h1>

          <p className="hero__tagline hero__stagger" style={{ '--hero-delay': '190ms' }}>
            Code. Build. <span className="editorial-serif">Deploy.</span>
          </p>

          <div className="hero__actions hero__stagger" style={{ '--hero-delay': '270ms' }}>
            <Button animated href="#projets" icon={ArrowRight}>
              Découvrir mes projets
            </Button>
            {cv && (
              <Button
                animated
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

        <div className="hero__chapter container" aria-label="Manifeste">
          <div className="hero__chapter-copy">
            <p className="hero__chapter-kicker">01 · Du besoin au produit</p>
            <h2 className="hero__chapter-title">
              Des expériences <span className="editorial-serif">utiles</span>, pensées pour durer.
            </h2>
            <p className="hero__chapter-text">
              J&apos;associe architecture, interface et déploiement pour transformer une idée en produit clair et concret.
            </p>
          </div>

          <ul className="hero__chapter-list" aria-label="Domaines de création">
            <li><span>01</span> Interfaces web</li>
            <li><span>02</span> Applications mobiles</li>
            <li><span>03</span> Backends robustes</li>
          </ul>
        </div>

        <div className="hero__bottom container hero__stagger" style={{ '--hero-delay': '360ms' }}>
          <div className="hero__role-controls" role="group" aria-label="Choisir le texte du hero">
            <button type="button" aria-pressed={roleMode === 0} onClick={() => setRoleMode(0)}>Full-stack</button>
            <button type="button" aria-pressed={roleMode === 1} onClick={() => setRoleMode(1)}>Web &amp; Mobile</button>
          </div>
          <a className="hero__scroll" href="#intro">
            <span>Explorer</span>
            <ArrowDown size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}

export default Hero
