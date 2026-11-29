import '../styles/journey.css'

function TimelineItem({ title, organization, location, duration, description }) {
  const organizationLine = [organization, location].filter(Boolean).join(' · ')

  return (
    <li className="timeline-item">
      <span className="timeline-item__marker" aria-hidden="true" />
      <h4 className="timeline-item__title">{title}</h4>
      <p className="timeline-item__organization">{organizationLine}</p>
      {duration && <p className="timeline-item__duration">{duration}</p>}
      {description && <p className="timeline-item__description">{description}</p>}
    </li>
  )
}

export default TimelineItem
