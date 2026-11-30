import '../styles/journey.css'

function TimelineItem({ title, organization, location, duration, description, code }) {
  const organizationLine = [organization, location].filter(Boolean).join(' · ')

  return (
    <li className="timeline-item">
      <span className="timeline-item__marker" aria-hidden="true" />
      <div className="timeline-item__head">
        {code && <span className="timeline-item__code">{code}</span>}
        {duration && <span className="timeline-item__duration">{duration}</span>}
      </div>
      <h4 className="timeline-item__title">{title}</h4>
      <p className="timeline-item__organization">{organizationLine}</p>
      {description && <p className="timeline-item__description">{description}</p>}
    </li>
  )
}

export default TimelineItem
