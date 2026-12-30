function RollingText({ text }) {
  return (
    <span className="rolling-text">
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {Array.from(text).map((character, index) => (
          <span className="rolling-text__mask" key={index}>
            <span className="rolling-text__letter" style={{ '--letter-delay': `${index * 14}ms` }}>
              <span>{character === ' ' ? '\u00a0' : character}</span>
              <span>{character === ' ' ? '\u00a0' : character}</span>
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}

export default RollingText
