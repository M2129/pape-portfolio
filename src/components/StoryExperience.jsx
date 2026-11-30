import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Code,
  Download,
  ExternalLink,
  Globe,
  Home,
  MapPin,
  Sparkles,
} from 'lucide-react'
import ChannelIcon from './ChannelIcon'
import ParticleSphere from './ParticleSphere'
import ProfilePortrait from './ProfilePortrait'
import { getContactChannels } from '../data/contact'
import { journeyGroups as staticJourney } from '../data/journey'
import { projects as staticProjects } from '../data/projects'
import { site } from '../data/site'
import { skillCategories as staticSkillCategories } from '../data/skills'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import {
  createSignedCvDownloadUrl,
  fetchPublicCv,
  fetchPublicJourney,
  fetchPublicProfilePhoto,
  fetchPublicProjects,
  fetchPublicSkillCategories,
} from '../services/publicPortfolio'
import '../styles/experience.css'

const contactChannels = getContactChannels(site)

function StoryExperience({
  onSwitchToSite,
  onSwitchToContact,
  onReturnEntry,
  reducedMotion,
  onToggleReducedMotion,
}) {
  const [chapterIndex, setChapterIndex] = useState(0)
  const [activeProjectIdx, setActiveProjectIdx] = useState(0)
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')

  const { items: projects } = usePublicSectionData(
    fetchPublicProjects,
    staticProjects,
  )
  const { items: skillCategories } = usePublicSectionData(
    fetchPublicSkillCategories,
    staticSkillCategories,
  )
  const { items: journeyGroups } = usePublicSectionData(
    fetchPublicJourney,
    staticJourney,
  )
  const { items: cv } = usePublicSectionData(fetchPublicCv, null)
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)

  const formationItems = useMemo(
    () => journeyGroups.find((g) => g.id === 'formation')?.items ?? [],
    [journeyGroups],
  )
  const experienceItems = useMemo(
    () => journeyGroups.find((g) => g.id === 'experience')?.items ?? [],
    [journeyGroups],
  )

  const safeProjectIdx =
    projects.length > 0 ? Math.min(activeProjectIdx, projects.length - 1) : 0
  const spotlightProject = projects[safeProjectIdx] ?? null

  const totalChapters = 9

  const goPrev = useCallback(() => {
    setChapterIndex((curr) => Math.max(0, curr - 1))
  }, [])

  const goNext = useCallback(() => {
    setChapterIndex((curr) => Math.min(totalChapters - 1, curr + 1))
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault()
        goNext()
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault()
        goPrev()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goNext, goPrev])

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

  const chapters = [
    {
      num: '01',
      eyebrow: 'Opening',
      layout: 'opening',
      title: site.name,
      lead: `${site.role} · ${site.location}`,
      body: site.tagline,
      meta: (
        <div className="story-opening-identity">
          <ProfilePortrait avatar={avatar} reducedMotion={reducedMotion} variant="compact" />
          <p className="story-location">
            <MapPin size={15} aria-hidden="true" />
            <span>{site.location}</span>
          </p>
        </div>
      ),
    },
    {
      num: '02',
      eyebrow: 'Beginnings',
      layout: 'quote',
      title: 'Transformer des idées en solutions utiles',
      lead: 'Une démarche guidée par la clarté et la résolution de problèmes concrets.',
      body: "Mon intérêt pour le développement web et mobile vient de l'envie de concevoir des outils simples d'accès, fiables et directement utiles au quotidien.",
    },
    {
      num: '03',
      eyebrow: 'Education',
      layout: 'milestone',
      title: 'Université Cheikh Anta Diop de Dakar',
      lead: 'Licence 2 BCGS — rigueur scientifique et analytique.',
      body: 'Mon parcours universitaire à l’UCAD m’a donné des bases méthodologiques solides pour aborder les systèmes complexes avec méthode.',
      meta: formationItems.length > 0 && (
        <ul className="story-pills" aria-label="Formations enregistrées">
          {formationItems.map((item) => (
            <li key={item.id ?? item.title} className="story-pill">
              <strong>{item.title}</strong> · {item.organization}
              {item.duration ? ` (${item.duration})` : ''}
            </li>
          ))}
        </ul>
      ),
    },
    {
      num: '04',
      eyebrow: 'Formation',
      layout: 'milestone',
      title: 'Orange Digital Center / Sonatel Academy',
      lead: '10 mois de formation intensive en développement.',
      body: 'Dix mois de pratique concrète autour du développement web et mobile, de la structuration des bases de données jusqu’au déploiement d’applications complètes.',
      meta: (
        <div className="story-highlight-stat">
          <span className="story-highlight-stat__val">10 mois</span>
          <span className="story-highlight-stat__lbl">Formation pratique · Web &amp; Mobile</span>
        </div>
      ),
    },
    {
      num: '05',
      eyebrow: 'Experience',
      layout: 'milestone',
      title: 'ISEP de Diamniadio',
      lead: '3 mois d’expérience en maintenance informatique.',
      body: 'Une expérience de terrain au contact des équipements, du diagnostic matériel et des utilisateurs, renforçant mon sens du détail et de la fiabilité.',
      meta: experienceItems.length > 0 && (
        <ul className="story-pills" aria-label="Expériences enregistrées">
          {experienceItems.map((item) => (
            <li key={item.id ?? item.title} className="story-pill">
              <strong>{item.title}</strong> · {item.organization}
              {item.duration ? ` (${item.duration})` : ''}
            </li>
          ))}
        </ul>
      ),
    },
    {
      num: '06',
      eyebrow: 'Building',
      layout: 'skills',
      title: 'Évolution technique & outils',
      lead: 'Du frontend réactif aux API backend et bases relationnelles.',
      meta: (
        <div className="story-skills-grid">
          {skillCategories.map((cat) => (
            <div key={cat.id} className="story-skill-group">
              <h3>{cat.title}</h3>
              <ul className="story-skill-list">
                {cat.items.map((item) => (
                  <li key={item.id ?? item.name}>
                    <span>{item.name}</span>
                    {item.status === 'learning' && (
                      <span className="story-skill-tag">En apprentissage</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ),
    },
    {
      num: '07',
      eyebrow: 'Projects',
      layout: 'spotlight',
      title: 'Réalisations concrètes',
      lead: 'Sélectionnez un projet pour explorer son rôle, sa stack et son statut actuel.',
      meta: spotlightProject && (
        <div className="story-spotlight">
          <div className="story-spotlight__tabs" role="tablist" aria-label="Projets">
            {projects.map((project, idx) => (
              <button
                key={project.id}
                type="button"
                role="tab"
                aria-selected={idx === safeProjectIdx}
                className={`story-spotlight__tab ${idx === safeProjectIdx ? 'is-active' : ''}`}
                onClick={() => setActiveProjectIdx(idx)}
              >
                <span>{String(idx + 1).padStart(2, '0')}</span>
                <span>{project.name}</span>
              </button>
            ))}
          </div>

          <article className="story-spotlight__panel" role="tabpanel">
            <div className="story-project-card__head">
              <span className="story-project-card__num">
                PROJET {String(safeProjectIdx + 1).padStart(2, '0')}
              </span>
              {spotlightProject.status && (
                <span className="story-project-card__status">
                  {spotlightProject.status}
                </span>
              )}
            </div>
            <h3>{spotlightProject.name}</h3>
            <p>{spotlightProject.description}</p>

            {spotlightProject.technologies?.length > 0 && (
              <p className="story-spotlight__techs">
                {spotlightProject.technologies.join(' · ')}
              </p>
            )}

            {(spotlightProject.demoUrl || spotlightProject.repoUrl) && (
              <div className="story-project-card__links">
                {spotlightProject.demoUrl && (
                  <a href={spotlightProject.demoUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={14} aria-hidden="true" />
                    <span>Voir le projet</span>
                  </a>
                )}
                {spotlightProject.repoUrl && (
                  <a href={spotlightProject.repoUrl} target="_blank" rel="noopener noreferrer">
                    <Code size={14} aria-hidden="true" />
                    <span>Code source</span>
                  </a>
                )}
              </div>
            )}
          </article>
        </div>
      ),
    },
    {
      num: '08',
      eyebrow: 'Perspective',
      layout: 'quote',
      title: 'Vers des solutions numériques durables',
      lead: 'Continuer à concevoir des applications web et mobiles claires, accessibles et utiles.',
      body: 'Chaque projet est une occasion d’affiner la qualité du code, l’ergonomie et la fiabilité technique au service des utilisateurs.',
    },
    {
      num: '09',
      eyebrow: 'Contact',
      layout: 'finale',
      title: 'Travaillons ensemble',
      lead: 'Disponible pour échanger autour d’un projet ou d’une opportunité.',
      body: 'Accédez à mon CV, à mes coordonnées directes ou basculez vers le formulaire de contact de The Site.',
      meta: (
        <div className="story-contact-wrap">
          <div className="story-contact-actions">
            <button
              type="button"
              className="story-cta-btn story-cta-btn--primary"
              onClick={onSwitchToContact}
            >
              <span>Écrire un message</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            {cv && (
              <button
                type="button"
                className="story-cta-btn"
                onClick={handleDownloadCv}
                disabled={downloadingCv}
              >
                <Download size={16} aria-hidden="true" />
                <span>
                  {downloadingCv ? 'Préparation…' : 'Télécharger mon CV'}
                </span>
              </button>
            )}
          </div>

          {cvError && (
            <p className="story-error" role="alert">
              {cvError}
            </p>
          )}

          {contactChannels.length > 0 && (
            <ul className="story-channels" aria-label="Coordonnées">
              {contactChannels.map(({ id, label, value, href }) => (
                <li key={id}>
                  {href ? (
                    <a
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    >
                      <ChannelIcon id={id} />
                      <span>
                        {label} : {value}
                      </span>
                    </a>
                  ) : (
                    <span>
                      <ChannelIcon id={id} />
                      <span>
                        {label} : {value}
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    },
  ]

  const currentChapter = chapters[chapterIndex]

  return (
    <div className={`story-screen ${reducedMotion ? 'is-reduced-motion' : ''}`}>
      <ParticleSphere
        chapterIndex={chapterIndex}
        reducedMotion={reducedMotion}
        subtle={false}
      />
      <div className="entry-screen__vignette" aria-hidden="true" />

      <header className="story-topbar">
        <div className="container story-topbar__inner">
          <div className="story-topbar__left">
            <button
              type="button"
              className="story-nav-pill"
              onClick={onReturnEntry || onSwitchToSite}
              aria-label="Retour au portfolio"
            >
              <Home size={15} aria-hidden="true" />
              <span>Accueil</span>
            </button>

            <span className="story-topbar__tag">
              The Story · {currentChapter.num}/{String(totalChapters).padStart(2, '0')}
            </span>
          </div>

          <div className="story-topbar__right">
            <button
              type="button"
              className="story-nav-pill"
              onClick={onToggleReducedMotion}
              aria-pressed={reducedMotion}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>{reducedMotion ? 'Animations réduites' : 'Animations actives'}</span>
            </button>

            <button
              type="button"
              className="story-nav-pill story-nav-pill--accent"
              onClick={onSwitchToSite}
            >
              <Globe size={15} aria-hidden="true" />
              <span>Passer à The Site</span>
            </button>
          </div>
        </div>
      </header>

      <main className="story-main container" id="contenu">
        <article
          key={currentChapter.num}
          className={`story-chapter story-chapter--${currentChapter.layout}`}
          aria-live="polite"
        >
          <p className="eyebrow story-chapter__eyebrow">
            {currentChapter.num} — {currentChapter.eyebrow}
          </p>
          <h1 className="story-chapter__title">{currentChapter.title}</h1>
          <p className="story-chapter__lead">{currentChapter.lead}</p>
          {currentChapter.body && (
            <p className="story-chapter__body">{currentChapter.body}</p>
          )}
          {currentChapter.meta}
        </article>
      </main>

      <footer className="story-footer">
        <div className="container story-footer__inner">
          <button
            type="button"
            className="story-step-btn"
            onClick={goPrev}
            disabled={chapterIndex === 0}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Précédent</span>
          </button>

          <nav className="story-progress" aria-label="Chapitres de l'histoire">
            {chapters.map((chapter, idx) => (
              <button
                key={chapter.num}
                type="button"
                className={`story-dot ${idx === chapterIndex ? 'is-active' : ''}`}
                onClick={() => setChapterIndex(idx)}
                aria-label={`Chapitre ${chapter.num} : ${chapter.eyebrow}`}
                aria-current={idx === chapterIndex ? 'step' : undefined}
              />
            ))}
          </nav>

          <button
            type="button"
            className="story-step-btn story-step-btn--next"
            onClick={goNext}
            disabled={chapterIndex === totalChapters - 1}
          >
            <span>Suivant</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  )
}

export default StoryExperience
