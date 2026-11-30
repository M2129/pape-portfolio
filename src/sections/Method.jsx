import { useRef } from 'react'
import { Globe, Lightbulb, Smartphone } from 'lucide-react'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import { aboutInterests } from '../data/about'
import { site } from '../data/site'
import { useScrollStackProgress } from '../hooks/useScrollStackProgress'
import '../styles/method.css'

const icons = { Globe, Smartphone, Lightbulb }

function Method() {
  const methodRef = useRef(null)
  useScrollStackProgress(methodRef)

  return (
    <section
      id="methode"
      ref={methodRef}
      className="section section--navy section-stack method"
      style={{ '--stack-z': 5 }}
      aria-labelledby="method-title"
    >
      <div className="container method__inner">
        <Reveal>
          <SectionHeading
            id="method-title"
            eyebrow="05 · Approche"
            title="Transformer un besoin réel en application utile"
            intro={site.tagline}
          />
        </Reveal>

        <ul className="method__grid">
          {aboutInterests.map(({ icon, title, text }, index) => {
            const Icon = icons[icon] || Lightbulb
            return (
              <Reveal as="li" key={title} variant="reveal-scale" delay={index * 90}>
                <article className="method-card">
                  <div className="method-card__top">
                    <span className="method-card__num" aria-hidden="true">
                      0{index + 1}
                    </span>
                    <span className="method-card__icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                  </div>
                  <h3 className="method-card__title">{title}</h3>
                  <p className="method-card__text">{text}</p>
                </article>
              </Reveal>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export default Method
