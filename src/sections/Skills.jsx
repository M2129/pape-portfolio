import { useMemo } from 'react'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import SkillCard from '../components/SkillCard'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import {
  fetchPublicProjects,
  fetchPublicSkillCategories,
} from '../services/publicPortfolio'
import '../styles/skills.css'

function normalizeTechName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

function Skills() {
  const { items: skillCategories, loading, error, retry } = usePublicSectionData(
    fetchPublicSkillCategories,
    [],
  )
  const { items: projects } = usePublicSectionData(fetchPublicProjects, [])

  const projectsByTech = useMemo(() => {
    const map = new Map()
    for (const project of projects) {
      for (const tech of project.technologies ?? []) {
        const key = normalizeTechName(tech)
        if (!key) continue
        const list = map.get(key) ?? []
        list.push(project.name)
        map.set(key, list)
      }
    }
    return map
  }, [projects])

  return (
    <section id="competences" className="section section--dark skills" aria-labelledby="skills-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="skills-title"
            eyebrow="Compétences"
            title="Savoir-faire technique"
            intro="Technologies organisées par domaine, avec indication des outils en cours d'apprentissage et de leur lien avec mes réalisations."
          />
        </Reveal>

        {loading ? (
          <div className="section-status" role="status" aria-live="polite">
            <LoaderCircle className="section-status__spin" size={18} aria-hidden="true" />
            <span>Chargement des compétences…</span>
          </div>
        ) : error ? (
          <div className="section-status section-status--error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
            <button type="button" className="section-status__retry" onClick={retry}>
              Réessayer
            </button>
          </div>
        ) : skillCategories.length === 0 ? (
          <div className="section-status">
            <span>Aucune compétence publiée pour le moment.</span>
          </div>
        ) : (
          <div className="skills__rows">
            {skillCategories.map((category, index) => (
              <Reveal
                as="section"
                key={category.id}
                className="skill-row"
                delay={index * 70}
                aria-labelledby={`skills-${category.id}`}
              >
                <div className="skill-row__head">
                  <span className="skill-row__num">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 id={`skills-${category.id}`} className="skill-row__title">
                    {category.title}
                  </h3>
                  <p className="skill-row__count">
                    {category.items.length}{' '}
                    {category.items.length > 1 ? 'technologies' : 'technologie'}
                  </p>
                </div>

                <ul className="skill-row__list">
                  {category.items.map((item) => (
                    <SkillCard
                      key={item.id ?? item.name}
                      {...item}
                      relatedProjects={
                        projectsByTech.get(normalizeTechName(item.name)) ?? []
                      }
                    />
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Skills
