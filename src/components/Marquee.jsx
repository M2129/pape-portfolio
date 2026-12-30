import { useState } from 'react'
import '../styles/marquee.css'

function Marquee({
  items = [],
  variant = 'paper',
  direction = 'left',
  speed = 'slow',
  size = 'md',
  label,
  showPause = true,
}) {
  const [paused, setPaused] = useState(false)
  if (!items.length) return null

  const renderItems = (prefix) =>
    items.map((item, idx) => (
      <span key={`${prefix}-${idx}`} className="marquee__item">
        <span className="marquee__text">{item}</span>
        <span className="marquee__sep" aria-hidden="true">
          ●
        </span>
      </span>
    ))

  return (
    <div
      className={`marquee marquee--${variant} marquee--${direction} marquee--${speed} marquee--size-${size}`}
      role={label ? 'region' : undefined}
      aria-label={label}
    >
      {showPause && <button className="marquee__pause" type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
        {paused ? 'Reprendre' : 'Pause'}<span className="visually-hidden"> le défilement : {label}</span>
      </button>}
      <div className="marquee__track" style={{ animationPlayState: paused ? 'paused' : undefined }}>
        <div className="marquee__group">{renderItems('a')}</div>
        <div className="marquee__group" aria-hidden="true">
          {renderItems('b')}
        </div>
      </div>
    </div>
  )
}

export default Marquee
