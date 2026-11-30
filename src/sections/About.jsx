import { Globe, Lightbulb, Smartphone } from 'lucide-react'
import ProfilePortrait from '../components/ProfilePortrait'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import StatCard from '../components/StatCard'
import { aboutInterests, aboutParagraphs, aboutStats } from '../data/about'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProfilePhoto } from '../services/publicPortfolio'
import '../styles/about.css'

const icons = { Globe, Smartphone, Lightbulb }

const milestones = [
  {
    index: '01',
    label: 'Académique',
    title: 'Licence 2 BCGS — UCAD',
    detail: 'Université Cheikh Anta Diop de Dakar',
  },
  {
    index: '02',
    label: 'Formation · 10 mois',
    title: 'Orange Digital Center / Sonatel Academy',
    detail: 'Développement Web et Mobile',
  },
  {
    index: '03',
    label: 'Terrain · 3 mois',
    title: 'ISEP de Diamniadio',
    detail: 'Maintenance informatique',
  },
]

function About() {
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)

  return (
    <section id="a-propos" className="section section--light about" aria-labelledby="about-title">
      <div className="container">
        <div className="about__layout">
          <Reveal className="about__text">
            <SectionHeading
              id="about-title"
              eyebrow="À propos"
              title="Un parcours ancré dans la rigueur et le concret"
            />
            <div className="about__identity">
              <ProfilePortrait avatar={avatar} variant="compact" />
              <div>
                <p className="about__role">{site.name}</p>
                <p className="about__subrole">{site.role} · {site.location}</p>
              </div>
            </div>
            {aboutParagraphs.map((text) => (
              <p key={text} className="about__paragraph">{text}</p>
            ))}
          </Reveal>

          <Reveal className="about__aside" delay={90}>
            <ul className="about__stats" aria-label="Repères sur mon parcours">
              {aboutStats.map((stat) => (
                <li key={stat.label}>
                  <StatCard {...stat} />
                </li>
              ))}
            </ul>

            <div className="about__ledger" aria-label="Repères clés confirmés">
              <p className="about__ledger-title">Repères confirmés</p>
              <ul className="about__milestones">
                {milestones.map((item) => (
                  <li key={item.index} className="about__milestone">
                    <span className="about__milestone-num">{item.index}</span>
                    <div>
                      <p className="about__milestone-meta">{item.label}</p>
                      <p className="about__milestone-title">{item.title}</p>
                      <p className="about__milestone-detail">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <ul className="about__interests">
          {aboutInterests.map(({ icon, title, text }, index) => {
            const Icon = icons[icon]
            return (
              <Reveal as="li" key={title} className="interest" delay={index * 80}>
                <div className="interest__head">
                  <span className="interest__num">{String(index + 1).padStart(2, '0')}</span>
                  <span className="interest__icon"><Icon size={18} aria-hidden="true" /></span>
                </div>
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
