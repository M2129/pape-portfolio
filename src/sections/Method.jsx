import Reveal from '../components/Reveal'
import { aboutInterests } from '../data/about'
import '../styles/method.css'

function Method() {
  return (
    <section
      id="methode"
      className="section section--light method"
      aria-labelledby="method-title"
    >
      <div className="container">
        <Reveal className="method__header">
          <p className="eyebrow">04 · Approche</p>
          <h2 id="method-title" className="method__title">
            Approche<span className="editorial-serif method__serif">.</span>
          </h2>
          <p className="method__intro">Analyze · Design · Develop · Deploy</p>
        </Reveal>

        <ol className="method__steps">
          {aboutInterests.map(({ title, text }, index) => (
            <Reveal
              as="li"
              key={title}
              variant="fade-up"
              delay={index * 70}
              className="method-step"
            >
              <span className="method-step__num" aria-hidden="true">
                0{index + 1}
              </span>
              <h3 className="method-step__title">{title}</h3>
              <p className="method-step__text">{text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default Method
