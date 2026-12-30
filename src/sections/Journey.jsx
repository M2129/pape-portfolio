import { CircleAlert, GraduationCap, LoaderCircle, Wrench } from 'lucide-react'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import TimelineItem from '../components/TimelineItem'
import JourneyScene from '../components/JourneyScene'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicJourney } from '../services/publicPortfolio'
import '../styles/journey.css'

const icons = { GraduationCap, Wrench }

function Journey() {
  const { items: journeyGroups, loading, error, retry } = usePublicSectionData(
    fetchPublicJourney,
    [],
  )

  const visibleGroups = journeyGroups.filter(
    (group) => Array.isArray(group.items) && group.items.length > 0,
  )

  return (
    <section id="parcours" className="section section--dark journey" aria-labelledby="journey-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="journey-title"
            eyebrow="04 · Parcours"
            title="Formation et expérience"
            intro="Les étapes qui ont construit mon profil de développeur."
          />
        </Reveal>

        {loading ? (
          <div className="section-status" role="status" aria-live="polite">
            <LoaderCircle className="section-status__spin" size={18} aria-hidden="true" />
            <span>Chargement du parcours…</span>
          </div>
        ) : error ? (
          <div className="section-status section-status--error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
            <button type="button" className="section-status__retry" onClick={retry}>
              Réessayer
            </button>
          </div>
        ) : visibleGroups.length === 0 ? (
          <div className="section-status">
            <span>Aucune étape de parcours publiée pour le moment.</span>
          </div>
        ) : (
          <>
          <JourneyScene groups={visibleGroups} />
          <div className="journey__groups journey__groups--mobile">
            {visibleGroups.map((group, index) => {
              const Icon = icons[group.icon] ?? Wrench
              return (
                <Reveal
                  as="section"
                  key={group.id}
                  className={`journey-group journey-group--${group.id}`}
                  delay={index * 100}
                  aria-labelledby={`journey-${group.id}`}
                >
                  <h3 id={`journey-${group.id}`} className="journey-group__title">
                    <span className="journey-group__icon"><Icon size={20} aria-hidden="true" /></span>
                    {group.title}
                  </h3>
                  <ol className="timeline">
                    {group.items.map((item, itemIndex) => (
                      <TimelineItem
                        key={item.id ?? item.title}
                        code={`${group.id === 'formation' ? 'F' : 'E'}·${String(itemIndex + 1).padStart(2, '0')}`}
                        {...item}
                      />
                    ))}
                  </ol>
                </Reveal>
              )
            })}
          </div>
          </>
        )}
      </div>
    </section>
  )
}

export default Journey
