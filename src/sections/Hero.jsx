import { ArrowRight, Mail, MapPin } from 'lucide-react'
import Button from '../components/Button'
import { site } from '../data/site'
import '../styles/hero.css'

function Hero() {
  return (
    <section id="accueil" className="hero section--dark" aria-labelledby="hero-title">
      <div className="hero__grid" aria-hidden="true" />
      <div className="hero__inner container">
        <div className="hero__content">
          <p className="eyebrow hero__eyebrow">Bonjour, je suis</p>
          <p className="hero__name">{site.name}</p>
          <h1 id="hero-title" className="hero__title">
            Développeur Web <span className="hero__amp">&amp;</span> Mobile
          </h1>
          <p className="hero__lead">{site.tagline}</p>

          <div className="hero__actions">
            <Button href="#projets" icon={ArrowRight}>
              Découvrir mes projets
            </Button>
            <Button href="#contact" variant="outline" icon={Mail}>
              Me contacter
            </Button>
          </div>

          <p className="hero__location">
            <MapPin size={16} aria-hidden="true" />
            {site.location}
          </p>
        </div>

        <div className="hero__visual" aria-hidden="true">
          {/* Emplacement de la photo professionnelle : remplacer ce bloc par une <img>. */}
          <div className="hero__photo">
            <span className="hero__initials">PM</span>
          </div>
          <div className="hero__code">
            <div className="hero__code-bar">
              <span /><span /><span />
            </div>
            <pre>
              <code>
                <span className="tok-k">const</span> profil = {'{'}
                {'\n'}  role: <span className="tok-s">&quot;Web &amp; Mobile&quot;</span>,
                {'\n'}  ville: <span className="tok-s">&quot;Dakar&quot;</span>,
                {'\n'}  focus: <span className="tok-s">&quot;Solutions numériques&quot;</span>
                {'\n'}{'}'}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
