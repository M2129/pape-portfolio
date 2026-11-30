import '../styles/marquee.css'

function Marquee({
  items = [],
  variant = 'salmon',
  direction = 'left',
  speed = 'slow',
  size = 'md',
  label,
}) {
  if (!items.length) return null

  const renderItems = (prefix) =>
    items.map((item, idx) => (
      <span key={`${prefix}-${idx}`} className="marquee__item">
        <span className="marquee__text">{item}</span>
        <span className="marquee__sep" aria-hidden="true">
          —
        </span>
      </span>
    ))

  return (
    <div
      className={`marquee marquee--${variant} marquee--${direction} marquee--${speed} marquee--size-${size}`}
      role={label ? 'region' : undefined}
      aria-label={label}
    >
      <div className="marquee__track">
        <div className="marquee__group">{renderItems('a')}</div>
        <div className="marquee__group" aria-hidden="true">
          {renderItems('b')}
        </div>
      </div>
    </div>
  )
}

export default Marquee
