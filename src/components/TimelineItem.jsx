import { useId, useState } from 'react'
import '../styles/journey.css'

function TimelineItem({ title, organization, location, duration, description, code }) {
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()
  const organizationLine = [organization, location].filter(Boolean).join(' · ')

  return (
    <li className="timeline-item">
      <span className="timeline-item__marker" aria-hidden="true" />
      <div className="timeline-item__head">
        {code && <span className="timeline-item__code">{code}</span>}
        {duration && <span className="timeline-item__duration">{duration}</span>}
      </div>
      <h4 className="timeline-item__title">{title}</h4>
      {(organizationLine || description) && (
        <button className="timeline-item__toggle" type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Masquer les détails' : 'Voir les détails'}<span className="visually-hidden"> : {title}</span>
          <span aria-hidden="true">{expanded ? '−' : '+'}</span>
        </button>
      )}
      <div id={panelId} className={`timeline-item__details ${expanded ? 'is-expanded' : ''}`}>
        {organizationLine && <p className="timeline-item__organization">{organizationLine}</p>}
        {description && <p className="timeline-item__description">{description}</p>}
      </div>
    </li>
  )
}

export default TimelineItem
