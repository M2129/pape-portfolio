import { ArrowRight, Compass, Globe, Sparkles } from 'lucide-react'
import { site } from '../data/site'
import ParticleSphere from './ParticleSphere'
import '../styles/experience.css'

function EntryExperience({
  onSelectSite,
  onSelectStory,
  reducedMotion,
  onToggleReducedMotion,
}) {
  return (
    <div className="entry-screen">
      <ParticleSphere subtle={false} reducedMotion={reducedMotion} />
      <div className="entry-screen__vignette" aria-hidden="true" />

      <header className="entry-topbar">
        <div className="container entry-topbar__inner">
          <div className="entry-brand">
            <span className="header__mark" aria-hidden="true">PM</span>
            <span className="entry-brand__name">{site.name}</span>
          </div>

          <button
            type="button"
            className="entry-motion-btn"
            onClick={onToggleReducedMotion}
            aria-pressed={reducedMotion}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>{reducedMotion ? 'Animations réduites' : 'Animations actives'}</span>
          </button>
        </div>
      </header>

      <main className="entry-main container">
        <div className="entry-content">
          <p className="eyebrow entry-eyebrow">
            {site.location} · Portfolio interactif
          </p>
          <h1 className="entry-title">
            {site.name}
          </h1>
          <p className="entry-role">{site.role}</p>
          <p className="entry-tagline">{site.tagline}</p>

          <p className="entry-prompt">
            Choisissez votre mode de découverte
          </p>

          <div className="entry-choices" role="group" aria-label="Modes de découverte du portfolio">
            <button
              type="button"
              className="entry-choice entry-choice--primary"
              onClick={onSelectSite}
            >
              <span className="entry-choice__top">
                <span className="entry-choice__badge">
                  <Globe size={16} aria-hidden="true" />
                  Expérience 01
                </span>
                <ArrowRight className="entry-choice__arrow" size={18} aria-hidden="true" />
              </span>
              <span className="entry-choice__title">The Site</span>
              <span className="entry-choice__desc">
                Accès direct au portfolio : projets, compétences, parcours et contact.
              </span>
            </button>

            <button
              type="button"
              className="entry-choice"
              onClick={onSelectStory}
            >
              <span className="entry-choice__top">
                <span className="entry-choice__badge">
                  <Compass size={16} aria-hidden="true" />
                  Expérience 02
                </span>
                <ArrowRight className="entry-choice__arrow" size={18} aria-hidden="true" />
              </span>
              <span className="entry-choice__title">The Story</span>
              <span className="entry-choice__desc">
                Découverte narrative et progressive autour de la sphère 3D de particules.
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

export default EntryExperience
