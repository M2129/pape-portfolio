import { useMemo, useState } from 'react'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import Reveal from '../components/Reveal'
import SkillCard from '../components/SkillCard'
import SkillOrbit from '../components/SkillOrbit'
import { normalizeTechName } from '../utils/portfolioLinks'
import { usePublicSectionData } from '../hooks/usePublicSectionData'
import {
  fetchPublicProjects,
  fetchPublicSkillCategories,
} from '../services/publicPortfolio'
import '../styles/skills.css'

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
      className="section section--white skills"
      aria-labelledby="skills-title"
    >
      <div className="container">
        <div className="skills__header">
          <Reveal className="skills__heading-group">
            <p className="eyebrow">05 · Compétences</p>
            <h2 id="skills-title" className="skills__title">
              Stack <span className="editorial-serif skills__serif">technique</span>
            </h2>
            <p className="skills__intro">
              Frontend · Backend · Database · Tools
            </p>
          </Reveal>

          {!loading && !error && skillCategories.length > 1 && (
            <div
              className="skills__tabs"
              role="group"
              aria-label="Filtrer par catégorie de compétences"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === 'all'}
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
                  aria-pressed={selectedCategory === String(cat.id)}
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
          <>
          <SkillOrbit key={selectedCategory} categories={visibleCategories} projects={projects} />
          <div className="skills__groups">
            {visibleCategories.map((category, catIdx) => {
              const items = category.items ?? []
              return (
                <Reveal
                  key={category.id}
                  variant="fade-up"
                  delay={Math.min(catIdx * 60, 180)}
                  className="skills-group"
                >
                  <div className="skills-group__aside">
                    <h3 className="skills-group__title">{category.title}</h3>
                    <span className="skills-group__count">
                      {String(items.length).padStart(2, '0')} outils
                    </span>
                  </div>

                  <ul className="skills-list">
                    {items.map((skill, idx) => {
                      const related =
                        projectsByTech.get(normalizeTechName(skill.name)) ?? []
                      return (
                        <SkillCard
                          key={skill.id ?? skill.name}
                          index={idx + 1}
                          name={skill.name}
                          icon={skill.icon}
                          status={skill.status}
                          relatedProjects={related}
                        />
                      )
                    })}
                  </ul>
                </Reveal>
              )
            })}
          </div>
          </>
        )}
      </div>
    </section>
  )
}

export default Skills
