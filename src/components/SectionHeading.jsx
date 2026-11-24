import '../styles/section.css'

function SectionHeading({ id, eyebrow, title, intro }) {
  return (
    <header className="section-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="section-heading__title">{title}</h2>
      {intro && <p className="section-heading__intro">{intro}</p>}
    </header>
  )
}

export default SectionHeading
