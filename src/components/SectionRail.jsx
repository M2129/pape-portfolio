import { navigation } from '../data/navigation'
import { useActiveSection } from '../hooks/useActiveSection'
import '../styles/section-rail.css'

const sectionIds = navigation.map((item) => item.id)

function SectionRail() {
  const activeSection = useActiveSection(sectionIds)

  return (
    <nav
      className={`section-rail ${activeSection === 'accueil' ? 'section-rail--on-hero' : ''}`}
      aria-label="Chapitres du portfolio"
    >
      <ol className="section-rail__list">
        {navigation.map((item, index) => {
          const active = activeSection === item.id

          return (
            <li key={item.id} className="section-rail__item">
              <a
                href={`#${item.id}`}
                className={`section-rail__link ${active ? 'is-active' : ''}`}
                aria-current={active ? 'location' : undefined}
              >
                <span className="section-rail__number" aria-hidden="true">
                  {String(index).padStart(2, '0')}
                </span>
                <span className="section-rail__mark" aria-hidden="true" />
                <span className="section-rail__label">{item.label}</span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export default SectionRail
