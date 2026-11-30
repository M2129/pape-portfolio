import { useMemo, useState } from 'react'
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
  const [selectedCategory, setSelectedCategory] = useState('all')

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

  const visibleCategories = useMemo(() => {
    if (selectedCategory === 'all') return skillCategories
    return skillCategories.filter((cat) => String(cat.id) === selectedCategory)
  }, [skillCategories, selectedCategory])

  const totalSkills = useMemo(
    () => skillCategories.reduce((sum, cat) => sum + (cat.items?.length ?? 0), 0),
    [skillCategories],
  )

  return (
    <section
      id="competences"
      className="section section--white section-stack skills"
      style={{ '--stack-z': 3 }}
      aria-labelledby="skills-title"
    >
      <div className="container">
        <div className="skills__top">
          <Reveal>
            <SectionHeading
              id="skills-title"
              eyebrow="03 · Compétences"
              title={
                <>
                  Savoir-faire <span className="skills__title-accent">technique.</span>
                </>
              }
              intro="Technologies organisées par domaine, avec indication des outils en cours d'apprentissage et de leur lien avec mes réalisations."
            />
          </Reveal>

          {!loading && !error && skillCategories.length > 1 && (
            <div className="skills__tabs" role="tablist" aria-label="Filtrer par catégorie de compétences">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                className={`skills__tab ${selectedCategory === 'all' ? 'is-active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                <span>Toutes</span>
                <span className="skills__tab-count">{totalSkills}</span>
              </button>
              {skillCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === String(cat.id)}
                  className={`skills__tab ${selectedCategory === String(cat.id) ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(String(cat.id))}
                >
                  <span>{cat.title}</span>
                  <span className="skills__tab-count">{cat.items?.length ?? 0}</span>
                </button>
              ))}
            </div>
          )}
        </div>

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
            {visibleCategories.map((category, index) => (
              <section
                key={category.id}
                className="skill-row"
                aria-labelledby={`skills-${category.id}`}
              >
                <div className="skill-row__head">
                  <span className="skill-row__num">{String(index + 1).padStart(2, '0')}</span>
                  <h3 id={`skills-${category.id}`} className="skill-row__title">
                    {category.title}
                  </h3>
                  <span className="skill-row__count">
                    {(category.items ?? []).length}{' '}
                    {(category.items ?? []).length > 1 ? 'outils' : 'outil'}
                  </span>
                </div>

                <ul
                  key={`${selectedCategory}-${category.id}`}
                  className="skill-row__grid"
                >
                  {(category.items ?? []).map((skill, skillIndex) => (
                    <SkillCard
                      key={skill.id || skill.name}
                      index={skillIndex + 1}
                      name={skill.name}
                      icon={skill.icon}
                      status={skill.status}
                      relatedProjects={projectsByTech.get(normalizeTechName(skill.name)) ?? []}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Skills
