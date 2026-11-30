import { MapPin } from 'lucide-react'
import ProfilePortrait from '../components/ProfilePortrait'
import Reveal from '../components/Reveal'
import { aboutParagraphs } from '../data/about'
import { site } from '../data/site'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import { fetchPublicProfilePhoto } from '../services/publicPortfolio'
import '../styles/about.css'

function About() {
  const { items: avatar } = usePublicSectionData(fetchPublicProfilePhoto, null)

  return (
    <section
      id="a-propos"
      className="section section--white about"
      aria-labelledby="about-title"
    >
      <div className="container">
        <div className="about__grid">
          <Reveal className="about__editorial" variant="reveal-left">
            <p className="eyebrow">01 · À propos</p>
            <h2 id="about-title" className="about__title">
              Du concept au concret,{' '}
              <span className="editorial-serif about__serif">des solutions pensées pour durer.</span>
            </h2>

            <div className="about__prose">
              {aboutParagraphs.map((text) => (
                <p key={text} className="about__paragraph">
                  {text}
                </p>
              ))}
            </div>

            <div className="about__meta">
              <div>
                <p className="about__meta-label">Identité</p>
                <p className="about__meta-value">{site.name}</p>
              </div>
              <div>
                <p className="about__meta-label">Localisation</p>
                <p className="about__meta-value about__meta-loc">
                  <MapPin size={14} aria-hidden="true" />
                  <span>{site.location}</span>
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal className="about__visual" variant="reveal-right" delay={100}>
            <ProfilePortrait avatar={avatar} variant="editorial" />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export default About
