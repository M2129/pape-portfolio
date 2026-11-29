import '../styles/journey.css'

function TimelineItem({ title, organization, duration }) {
  return (
    <li className="timeline-item">
      <span className="timeline-item__marker" aria-hidden="true" />
      <h4 className="timeline-item__title">{title}</h4>
      <p className="timeline-item__organization">{organization}</p>
      {duration && <p className="timeline-item__duration">{duration}</p>}
    </li>
  )
}

export default TimelineItem
