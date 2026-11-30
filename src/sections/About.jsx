import { Globe, Lightbulb, MapPin, Smartphone } from 'lucide-react'
import ProfilePortrait from '../components/ProfilePortrait'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import { aboutInterests, aboutParagraphs } from '../data/about'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProfilePhoto } from '../services/publicPortfolio'
import '../styles/about.css'

const icons = { Globe, Smartphone, Lightbulb }

function About() {
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)

  return (
    <section
      id="a-propos"
      className="section section--light section-stack about"
      style={{ '--stack-z': 2 }}
      aria-labelledby="about-title"
    >
      <div className="container">
        <Reveal>
          <SectionHeading
            id="about-title"
            eyebrow="02 · À propos"
            title={
              <>
                Du concept au concret, <span className="about__title-accent">des solutions pensées pour durer.</span>
              </>
            }
          />
        </Reveal>

        <div className="about__layout">
          <Reveal className="about__lead-col" variant="reveal-left" delay={60}>
            <div className="about__identity">
              <ProfilePortrait avatar={avatar} variant="compact" />
              <div>
                <p className="about__role">{site.name}</p>
                <p className="about__subrole">
                  {site.role} · <MapPin size={13} aria-hidden="true" /> {site.location}
                </p>
              </div>
            </div>

            <div className="about__prose">
              {aboutParagraphs.map((text) => (
                <p key={text} className="about__paragraph">{text}</p>
              ))}
            </div>
          </Reveal>

          <Reveal className="about__pillars-col" variant="reveal-right" delay={140}>
            <ul className="about__pillars" aria-label="Domaines d'intervention">
              {aboutInterests.map(({ icon, title, text }, index) => {
                const Icon = icons[icon]
                return (
                  <li key={title} className="about__pillar">
                    <span className="about__pillar-index" aria-hidden="true">
                      0{index + 1}
                    </span>
                    <div className="about__pillar-body">
                      <div className="about__pillar-head">
                        <span className="about__pillar-icon" aria-hidden="true">
                          <Icon size={18} />
                        </span>
                        <h3 className="about__pillar-title">{title}</h3>
                      </div>
                      <p className="about__pillar-text">{text}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export default About
