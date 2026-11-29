import { useState } from 'react'
import { Globe, Lightbulb, Smartphone } from 'lucide-react'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import StatCard from '../components/StatCard'
import { aboutInterests, aboutParagraphs, aboutStats } from '../data/about'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProfilePhoto } from '../services/publicPortfolio'
import '../styles/about.css'

const icons = { Globe, Smartphone, Lightbulb }

function About() {
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)
  const [avatarLoadError, setAvatarLoadError] = useState(false)

  return (
    <section id="a-propos" className="section section--light about" aria-labelledby="about-title">
      <div className="container">
        <div className="about__layout">
          <Reveal className="about__text">
            <SectionHeading id="about-title" eyebrow="À propos" title="Un parcours tourné vers le développement" />
            <div className="about__identity">
              {avatar?.url && !avatarLoadError ? (
                <img
                  className="about__avatar"
                  src={avatar.url}
                  alt={avatar.altText || site.name}
                  loading="lazy"
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <span className="about__avatar-fallback" aria-hidden="true">PM</span>
              )}
              <p className="about__role">
                {site.name} <span aria-hidden="true">·</span> {site.role}
              </p>
            </div>
            {aboutParagraphs.map((text) => (
              <p key={text} className="about__paragraph">{text}</p>
            ))}
          </Reveal>

          <ul className="about__stats" aria-label="Repères sur mon parcours">
            {aboutStats.map((stat, index) => (
              <Reveal as="li" key={stat.label} delay={index * 80}>
                <StatCard {...stat} />
              </Reveal>
            ))}
          </ul>
        </div>

        <ul className="about__interests">
          {aboutInterests.map(({ icon, title, text }, index) => {
            const Icon = icons[icon]
            return (
              <Reveal as="li" key={title} className="interest" delay={index * 80}>
                <span className="interest__icon"><Icon size={22} aria-hidden="true" /></span>
                <h3 className="interest__title">{title}</h3>
                <p className="interest__text">{text}</p>
              </Reveal>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export default About
