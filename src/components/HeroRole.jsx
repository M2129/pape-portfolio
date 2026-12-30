const words = ['FULL-STACK', 'WEB & MOBILE']

function HeroRole({ active, outlined = false }) {
  return (
    <div className={`hero-role ${outlined ? 'hero-role--outline' : ''}`} aria-hidden="true">
      {words.map((word, wordIndex) => (
        <span key={word} className={`hero-role__line ${wordIndex === active ? 'is-active' : wordIndex < active ? 'is-past' : ''}`}>
          {Array.from(word).map((letter, index) => (
            <span className="hero-role__mask" key={index}><span className="hero-role__letter" style={{ '--role-delay': `${index * 25}ms` }}>{letter === ' ' ? '\u00a0' : letter}</span></span>
          ))}
        </span>
      ))}
    </div>
  )
}

export default HeroRole
