import { useRef, useState } from 'react'
import { site } from '../data/site'
import '../styles/portrait.css'

function ProfilePortrait({
  avatar,
  reducedMotion = false,
  variant = 'hero',
}) {
  const stageRef = useRef(null)
  const [imageError, setImageError] = useState(false)

  const showImage = Boolean(avatar?.url) && !imageError

  const handlePointerMove = (event) => {
    if (reducedMotion || !stageRef.current) return
    const rect = stageRef.current.getBoundingClientRect()
    const nx = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1
    const ny = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1
    stageRef.current.style.setProperty('--px', nx.toFixed(3))
    stageRef.current.style.setProperty('--py', ny.toFixed(3))
  }

  const handlePointerLeave = () => {
    if (!stageRef.current) return
    stageRef.current.style.setProperty('--px', '0')
    stageRef.current.style.setProperty('--py', '0')
  }

  if (variant === 'compact') {
    return (
      <div className={`portrait-compact ${reducedMotion ? 'is-reduced' : ''}`}>
        {showImage ? (
          <img
            className="portrait-compact__img"
            src={avatar.url}
            alt={avatar.altText || site.name}
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <span className="portrait-compact__fallback" aria-hidden="true">
            PM
          </span>
        )}
      </div>
    )
  }

  return (
    <figure
      ref={stageRef}
      className={`portrait-stage ${reducedMotion ? 'is-reduced' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={showImage ? `Portrait de ${site.name}` : undefined}
    >
      <div className="portrait-stage__offset-frame" aria-hidden="true" />

      <div className="portrait-stage__frame">
        {showImage ? (
          <img
            className="portrait-stage__img"
            src={avatar.url}
            alt={avatar.altText || site.name}
            loading="eager"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="portrait-stage__fallback" aria-hidden="true">
            <span className="portrait-stage__initials">PM</span>
            <span className="portrait-stage__fallback-note">Portrait</span>
          </div>
        )}

        <figcaption className="portrait-stage__caption">
          <span className="portrait-stage__caption-identity">
            <span className="portrait-stage__caption-dot" aria-hidden="true" />
            <span className="portrait-stage__caption-name">{site.name}</span>
          </span>
          <span className="portrait-stage__caption-coords">{site.location}</span>
        </figcaption>
      </div>
    </figure>
  )
}

export default ProfilePortrait
