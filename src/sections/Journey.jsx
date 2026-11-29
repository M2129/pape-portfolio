import { GraduationCap, Wrench } from 'lucide-react'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import TimelineItem from '../components/TimelineItem'
import { journeyGroups } from '../data/journey'
import '../styles/journey.css'

const icons = { GraduationCap, Wrench }

function Journey() {
  return (
    <section id="parcours" className="section section--dark journey" aria-labelledby="journey-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="journey-title"
            eyebrow="Parcours"
            title="Formation et expérience"
            intro="Les étapes qui ont construit mon profil de développeur."
          />
        </Reveal>

        <div className="journey__groups">
          {journeyGroups.map((group, index) => {
            const Icon = icons[group.icon]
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
                  {group.items.map((item) => (
                    <TimelineItem key={item.title} {...item} />
                  ))}
                </ol>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default Journey
